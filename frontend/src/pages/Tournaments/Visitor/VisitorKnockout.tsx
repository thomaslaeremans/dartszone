import { useNavigate } from 'react-router-dom';
import { useRef } from 'react';
import { Trophy } from "lucide-react";

interface KnockoutMatch {
  id: number;
  bracket_type: 'main' | 'consolation';
  round: number;
  position: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1?: { id: number; name: string };
  player2?: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
  player1_average?: number | null;
  player2_average?: number | null;
  legs: number;
  start_score: number;
}

interface VisitorKnockoutProps {
  tournament: { id: number; knockout_matches?: KnockoutMatch[] };
  bracketType: 'main' | 'consolation';
}

const ROW_HEIGHT = 44;    // height of one player row
const CARD_HEIGHT = ROW_HEIGHT * 2 + 1; // +1 for the 1px gap between rows
const SLOT_GAP = 24;      // gap between cards in same round
const COL_WIDTH = 240;
const COL_GAP = 56;

function PlayerAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
      {initials}
    </div>
  );
}

export default function VisitorKnockout({ tournament, bracketType }: VisitorKnockoutProps) {
  const matches = tournament.knockout_matches?.filter(m => m.bracket_type === bracketType) || [];
  const navigate = useNavigate();

  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  const onMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    startX.current = e.pageX - (scrollRef.current?.offsetLeft ?? 0);
    scrollLeft.current = scrollRef.current?.scrollLeft ?? 0;
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    scrollRef.current.scrollLeft = scrollLeft.current - (x - startX.current);
  };
  const onMouseUp = () => { isDragging.current = false; };

  const matchesByRound: Record<number, KnockoutMatch[]> = {};
  matches.forEach(match => {
    if (!matchesByRound[match.round]) matchesByRound[match.round] = [];
    matchesByRound[match.round].push(match);
  });

  const rounds = Object.keys(matchesByRound).map(Number).sort((a, b) => b - a);
  const maxRound = rounds[0] ?? 1;
  const minRound = 1; // always show down to the finale
  const firstRoundSlotCount = Math.pow(2, maxRound - 1);
  // All rounds from maxRound down to 1
  const allRounds = Array.from({ length: maxRound }, (_, i) => maxRound - i);

  const getRoundName = (round: number) => {
    if (round === 1) return 'Finale';
    if (round === 2) return 'Halve Finale';
    if (round === 3) return 'Kwart Finale';
    if (round === 4) return 'Achtste Finale';
    if (round === 5) return 'Last 32';
    return `Ronde ${round}`;
  };

  if (matches.length === 0) {
    return (
      <div className="pt-4 px-4">
        <div className="border border-dashed rounded-lg p-6 text-center">
          <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">
            {bracketType === 'main' ? 'Nog geen knockout schema' : 'Nog geen troost knockout'}
          </h3>
          <p className="text-muted-foreground">
            {bracketType === 'main'
              ? 'Het knockout schema wordt aangemaakt na de groepsfase.'
              : 'De troost knockout wordt aangemaakt nadat de eerste ronde is gespeeld.'}
          </p>
        </div>
      </div>
    );
  }

  // Bye cards
  const firstRoundMatches = matchesByRound[maxRound] ?? [];
  const firstRoundPositions = new Set(firstRoundMatches.map(m => m.position));
  const secondRoundMatches = matchesByRound[maxRound - 1] ?? [];
  const byeCards: { position: number; playerName: string }[] = [];

  if (maxRound > minRound) {
    for (let slot = 0; slot < firstRoundSlotCount; slot++) {
      if (!firstRoundPositions.has(slot)) {
        const nextRoundPosition = Math.floor(slot / 2);
        const nextMatch = secondRoundMatches.find(m => m.position === nextRoundPosition);
        if (nextMatch) {
          const playerName = slot % 2 === 0 ? nextMatch.player1?.name : nextMatch.player2?.name;
          if (playerName) byeCards.push({ position: slot, playerName });
        }
      }
    }
  }

  const getSlotsForRound = (round: number) => Math.pow(2, round - 1);
  const totalSlots = firstRoundSlotCount;

  const getSlotCenterY = (round: number, position: number) => {
    const slotsInRound = getSlotsForRound(round);
    const slotHeight = (totalSlots / slotsInRound) * (CARD_HEIGHT + SLOT_GAP);
    return position * slotHeight + slotHeight / 2;
  };

  const totalHeight = totalSlots * (CARD_HEIGHT + SLOT_GAP) - SLOT_GAP;
  const HEADER_HEIGHT = 40;

  // Player row — rounded pill style
  const renderPlayerRow = (
    name: string | undefined,
    legsWon: number | undefined,
    average: number | null | undefined,
    isWinner: boolean,
    isLoser: boolean,
    isCompleted: boolean,
    isTop: boolean,
  ) => {
    const isEmpty = !name;
    return (
      <div
        className={`flex items-center gap-2.5 px-3 transition-all
          ${isEmpty
            ? 'bg-red-50 dark:bg-red-950/40'
            : isWinner
            ? 'bg-green-50 dark:bg-green-950/40'
            : isLoser
            ? 'bg-red-50 dark:bg-red-950/30'
            : 'bg-white dark:bg-zinc-800'
          }
          ${isTop ? 'rounded-t-2xl' : 'rounded-b-2xl'}
        `}
        style={{ height: ROW_HEIGHT }}
      >
        {isEmpty ? (
          <div className="w-full h-4 rounded-full bg-red-100 dark:bg-red-900/40" />
        ) : (
          <>
            <PlayerAvatar name={name} />
            <span className={`flex-1 text-sm truncate font-medium ${
              isWinner ? 'text-green-700 dark:text-green-400 font-semibold' :
              isLoser ? 'text-red-600 dark:text-red-400' :
              'text-foreground'
            }`}>
              {name}
            </span>
            {isCompleted && average != null && (
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">{Number(average).toFixed(1)}</span>
            )}
            {isCompleted && legsWon !== undefined && (
              <span className={`text-sm font-black tabular-nums w-5 text-right shrink-0 ${
                isWinner ? 'text-green-600 dark:text-green-400' :
                isLoser ? 'text-red-500 dark:text-red-400' :
                'text-muted-foreground'
              }`}>
                {legsWon}
              </span>
            )}
            {isWinner && <div className="w-2 h-2 rounded-full bg-green-500 dark:bg-green-400 shrink-0" />}
            {isLoser && <div className="w-2 h-2 rounded-full bg-red-500 dark:bg-red-400 shrink-0" />}
          </>
        )}
      </div>
    );
  };

  const renderMatchCard = (match: KnockoutMatch, top: number) => {
    const p1Won = match.winner?.id === match.player1?.id;
    const p2Won = match.winner?.id === match.player2?.id;
    const isCompleted = match.status === 'completed';

    return (
      <div
        key={match.id}
        onClick={() => isCompleted && navigate(`/tournaments/${tournament.id}/matches/${match.id}`)}
        className={`absolute ${isCompleted ? 'cursor-pointer' : ''}`}
        style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
      >
        <div
          className="w-full h-full rounded-2xl overflow-hidden bg-border dark:bg-zinc-700"
          style={{
            boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {renderPlayerRow(match.player1?.name, match.player1_legs_won, match.player1_average, p1Won, isCompleted && !p1Won, isCompleted, true)}
          {renderPlayerRow(match.player2?.name, match.player2_legs_won, match.player2_average, p2Won, isCompleted && !p2Won, isCompleted, false)}
        </div>
      </div>
    );
  };

  const renderByeCard = (bye: { position: number; playerName: string }, top: number) => (
    <div
      key={`bye-${bye.position}`}
      className="absolute"
      style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
    >
      <div
        className="w-full h-full rounded-2xl overflow-hidden bg-border dark:bg-zinc-700"
        style={{
          boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <div className="flex items-center gap-2.5 px-3 bg-white dark:bg-zinc-800 rounded-t-2xl" style={{ height: ROW_HEIGHT }}>
          <PlayerAvatar name={bye.playerName} />
          <span className="flex-1 text-sm font-medium truncate">{bye.playerName}</span>
          <span className="text-xs text-blue-500 dark:text-blue-400 font-semibold shrink-0">Bye</span>
        </div>
        <div className="flex items-center px-3 bg-blue-50 dark:bg-blue-950/40 rounded-b-2xl" style={{ height: ROW_HEIGHT }}>
          <div className="w-full h-4 rounded-full bg-blue-100 dark:bg-blue-900/60" />
        </div>
      </div>
    </div>
  );

  const renderEmptyCard = (key: string, top: number) => (
    <div
      key={key}
      className="absolute"
      style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
    >
      <div
        className="w-full h-full rounded-2xl overflow-hidden bg-border dark:bg-zinc-700"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <div className="flex items-center px-4 bg-red-50 dark:bg-red-950/30 rounded-t-2xl" style={{ height: ROW_HEIGHT }}>
          <div className="w-3/4 h-4 rounded-full bg-red-100 dark:bg-red-900/40" />
        </div>
        <div className="flex items-center px-4 bg-red-50 dark:bg-red-950/30 rounded-b-2xl" style={{ height: ROW_HEIGHT }}>
          <div className="w-2/3 h-4 rounded-full bg-red-100 dark:bg-red-900/40" />
        </div>
      </div>
    </div>
  );

  // Rounded bracket connectors
  const renderConnectors = (round: number) => {
    if (round === minRound) return null;
    const nextRound = round - 1;
    const slotsInRound = getSlotsForRound(round);
    const lines: JSX.Element[] = [];
    const r = 10; // corner radius

    for (let pos = 0; pos < slotsInRound; pos += 2) {
      const topY = getSlotCenterY(round, pos);
      const bottomY = getSlotCenterY(round, pos + 1);
      const nextY = getSlotCenterY(nextRound, Math.floor(pos / 2));
      const midX = COL_GAP * 0.5;
      const midY = (topY + bottomY) / 2;

      // Top arm: horizontal right → rounded corner down → vertical to midY
      // M 0,topY → H midX-r → arc → V midY
      const topArcSweep = topY < midY ? 1 : 0;
      const topPath = `
        M 0 ${topY}
        H ${midX - r}
        Q ${midX} ${topY} ${midX} ${topY + r}
        V ${midY}
      `;

      // Bottom arm: horizontal right → rounded corner up → vertical to midY
      const bottomPath = `
        M 0 ${bottomY}
        H ${midX - r}
        Q ${midX} ${bottomY} ${midX} ${bottomY - r}
        V ${midY}
      `;

      // Right arm: from midY/midX → rounded corner → horizontal to end
      const rightPath = `
        M ${midX} ${midY}
        V ${nextY > midY ? nextY - r : nextY + r}
        Q ${midX} ${nextY} ${midX + r} ${nextY}
        H ${COL_GAP}
      `;

      lines.push(
        <g key={`c-${round}-${pos}`}>
          <path d={topPath} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} strokeLinecap="round" />
          <path d={bottomPath} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} strokeLinecap="round" />
          <path d={rightPath} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} strokeLinecap="round" />
        </g>
      );
    }

    return (
      <svg
        key={`svg-${round}`}
        style={{
          position: 'absolute',
          left: COL_WIDTH,
          top: HEADER_HEIGHT,
          width: COL_GAP,
          height: totalHeight,
          overflow: 'visible',
        }}
        className="text-muted-foreground"
      >
        {lines}
      </svg>
    );
  };

  return (
    <div
      ref={scrollRef}
      className="overflow-x-auto cursor-grab active:cursor-grabbing select-none"
      style={{ WebkitOverflowScrolling: 'touch' }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <div
        className="relative pb-8 pt-2 px-4"
        style={{
          width: allRounds.length * (COL_WIDTH + COL_GAP) - COL_GAP + 32,
          minWidth: 'max-content',
        }}
      >
        {allRounds.map((round, colIndex) => {
          const roundMatches = matchesByRound[round] ?? [];
          const slotsInRound = getSlotsForRound(round);
          const left = colIndex * (COL_WIDTH + COL_GAP);

          return (
            <div key={round} style={{ position: 'absolute', left: left + 16, top: 0, width: COL_WIDTH }}>

              {/* Round label */}
              <div
                className="flex items-center gap-2 mb-3"
                style={{ height: HEADER_HEIGHT }}
              >
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  {getRoundName(round)}
                </span>
              </div>

              {/* Cards */}
              <div className="relative" style={{ height: totalHeight }}>
                {Array.from({ length: slotsInRound }).map((_, position) => {
                  const centerY = getSlotCenterY(round, position);
                  const top = centerY - CARD_HEIGHT / 2;

                  if (round === maxRound) {
                    const match = firstRoundMatches.find(m => m.position === position);
                    if (match) return renderMatchCard(match, top);
                    const bye = byeCards.find(b => b.position === position);
                    if (bye) return renderByeCard(bye, top);
                    return renderEmptyCard(`empty-${round}-${position}`, top);
                  } else {
                    const match = roundMatches.find(m => m.position === position);
                    if (match) return renderMatchCard(match, top);
                    return renderEmptyCard(`empty-${round}-${position}`, top);
                  }
                })}
              </div>

              {renderConnectors(round)}
            </div>
          );
        })}

        {/* Spacer */}
        <div style={{ height: totalHeight + HEADER_HEIGHT + 16, width: allRounds.length * (COL_WIDTH + COL_GAP) }} />
      </div>
    </div>
  );
}