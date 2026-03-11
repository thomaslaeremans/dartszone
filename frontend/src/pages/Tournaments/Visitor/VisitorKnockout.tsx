import { useNavigate } from 'react-router-dom';
import { Badge } from "@/components/ui/badge";
import { Check, Trophy } from "lucide-react";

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

const CARD_HEIGHT = 68;   // px — height of one match card (2 rows + border)
const CARD_GAP = 16;      // px — gap between cards in the same round
const HEADER_HEIGHT = 56; // px — round header height
const COL_WIDTH = 220;    // px — column width
const COL_GAP = 32;       // px — gap between columns (for connector lines)

export default function VisitorKnockout({ tournament, bracketType }: VisitorKnockoutProps) {
  const matches = tournament.knockout_matches?.filter(m => m.bracket_type === bracketType) || [];
  const navigate = useNavigate();

  const matchesByRound: Record<number, KnockoutMatch[]> = {};
  matches.forEach(match => {
    if (!matchesByRound[match.round]) matchesByRound[match.round] = [];
    matchesByRound[match.round].push(match);
  });

  const rounds = Object.keys(matchesByRound).map(Number).sort((a, b) => b - a);
  const maxRound = rounds[0] ?? 1;
  const minRound = rounds[rounds.length - 1] ?? 1;
  const firstRoundSlotCount = Math.pow(2, maxRound - 1);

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

  // Build bye cards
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

  // For each round, calculate how many slots it has
  // Round maxRound has firstRoundSlotCount slots
  // Each subsequent round has half as many
  const getSlotsForRound = (round: number) => Math.pow(2, round - 1);

  // Get the total number of slots in the first (widest) round
  const totalSlots = firstRoundSlotCount;

  // Calculate vertical center of a slot in a given round
  // Slots in round r are spaced: totalSlots / slotsInRound slots apart
  const getSlotCenterY = (round: number, position: number) => {
    const slotsInRound = getSlotsForRound(round);
    const slotHeight = (totalSlots / slotsInRound) * (CARD_HEIGHT + CARD_GAP);
    return position * slotHeight + slotHeight / 2;
  };

  // Total content height
  const totalHeight = totalSlots * (CARD_HEIGHT + CARD_GAP) - CARD_GAP;

  const renderMatchCard = (match: KnockoutMatch, top: number) => (
    <div
      key={match.id}
      onClick={() => match.status === 'completed' && navigate(`/tournaments/${tournament.id}/matches/${match.id}`)}
      className={`absolute border rounded-lg overflow-hidden bg-background ${match.status === 'completed' ? 'cursor-pointer hover:border-primary transition-colors' : ''}`}
      style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
    >
      <div className={`flex items-center justify-between h-[50%] ${
        match.winner?.id === match.player1?.id
          ? 'bg-green-100 border-b border-green-300 dark:bg-green-950 dark:border-green-700'
          : 'border-b'
      }`}>
        <div className="flex items-center gap-1.5 min-w-0 px-3 flex-1">
          <span className="font-medium text-sm truncate min-w-0">{match.player1?.name || 'TBD'}</span>
          {match.status === 'completed' && match.player1_average != null && (
            <span className="text-xs text-muted-foreground shrink-0">{Number(match.player1_average).toFixed(2)}</span>
          )}
        </div>
        {match.status === 'completed' && match.player1 && (
          <span className="font-bold bg-sidebar text-foreground py-1 px-3 shrink-0 h-full flex items-center">{match.player1_legs_won}</span>
        )}
      </div>
      <div className={`flex items-center justify-between h-[50%] ${
        match.winner?.id === match.player2?.id
          ? 'bg-green-100 dark:bg-green-950'
          : ''
      }`}>
        <div className="flex items-center gap-1.5 min-w-0 px-3 flex-1">
          <span className="font-medium text-sm truncate min-w-0">{match.player2?.name || 'TBD'}</span>
          {match.status === 'completed' && match.player2_average != null && (
            <span className="text-xs text-muted-foreground shrink-0">{Number(match.player2_average).toFixed(2)}</span>
          )}
        </div>
        {match.status === 'completed' && match.player2 && (
          <span className="font-bold bg-sidebar text-foreground py-1 px-3 shrink-0 h-full flex items-center">{match.player2_legs_won}</span>
        )}
      </div>
    </div>
  );

  const renderByeCard = (bye: { position: number; playerName: string }, top: number) => (
    <div
      key={`bye-${bye.position}`}
      className="absolute border border-dashed rounded-lg overflow-hidden opacity-70 bg-background"
      style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
    >
      <div className="flex items-center justify-between h-[50%] px-3 bg-blue-50 dark:bg-blue-950 border-b border-blue-200 dark:border-blue-700">
        <span className="font-medium text-sm text-blue-700 dark:text-white truncate min-w-0">{bye.playerName}</span>
        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200 ml-2 shrink-0">Bye</Badge>
      </div>
      <div className="flex items-center h-[50%] px-3">
        <span className="text-sm text-muted-foreground">Bye</span>
      </div>
    </div>
  );

  // SVG connector lines between rounds
  const renderConnectors = (round: number, colIndex: number) => {
    if (round === minRound) return null; // last round has no next
    const nextRound = round - 1;
    const slotsInRound = getSlotsForRound(round);
    const lines: JSX.Element[] = [];

    for (let pos = 0; pos < slotsInRound; pos += 2) {
      const topCardCenter = getSlotCenterY(round, pos);
      const bottomCardCenter = getSlotCenterY(round, pos + 1);
      const nextPos = Math.floor(pos / 2);
      const nextCardCenter = getSlotCenterY(nextRound, nextPos);

      const midX = COL_GAP / 2;
      const midY = (topCardCenter + bottomCardCenter) / 2;

      lines.push(
        <g key={`connector-${round}-${pos}`}>
          {/* Line from top card to mid */}
          <line x1={0} y1={topCardCenter} x2={midX} y2={topCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          {/* Line from bottom card to mid */}
          <line x1={0} y1={bottomCardCenter} x2={midX} y2={bottomCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          {/* Vertical connector */}
          <line x1={midX} y1={topCardCenter} x2={midX} y2={bottomCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          {/* Line from mid to next card */}
          <line x1={midX} y1={midY} x2={COL_GAP} y2={nextCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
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
        className="text-foreground"
      >
        {lines}
      </svg>
    );
  };

  return (
    <div className="pt-4">
      <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div
          className="relative pb-4"
          style={{
            width: rounds.length * (COL_WIDTH + COL_GAP) - COL_GAP,
            minWidth: 'max-content',
          }}
        >
          {rounds.map((round, colIndex) => {
            const roundMatches = matchesByRound[round] ?? [];
            const total = roundMatches.length;
            const completed = roundMatches.filter(m => m.status === 'completed').length;
            const allDone = total > 0 && completed === total;
            const sampleMatch = roundMatches[0];
            const legs = sampleMatch?.legs ?? '?';
            const startScore = sampleMatch?.start_score ?? '?';
            const slotsInRound = getSlotsForRound(round);
            const left = colIndex * (COL_WIDTH + COL_GAP);

            return (
              <div
                key={round}
                style={{ position: 'absolute', left, top: 0, width: COL_WIDTH }}
              >
                {/* Round header */}
                <div
                  className={`flex items-center justify-between px-3 py-2 border-b-2 border-red-600 rounded-t-lg ${
                    allDone ? 'bg-green-600 text-white' : 'bg-muted/50'
                  }`}
                  style={{ height: HEADER_HEIGHT }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{getRoundName(round)}</span>
                      <span className={`text-xs ${allDone ? 'text-white/70' : 'text-muted-foreground'}`}>{completed}/{total}</span>
                    </div>
                    <span className={`text-xs ${allDone ? 'text-white/70' : 'text-muted-foreground'}`}>
                      Best of {legs} legs ({startScore})
                    </span>
                  </div>
                  {allDone && (
                    <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>

                {/* Cards area */}
                <div className="relative" style={{ height: totalHeight }}>
                  {Array.from({ length: slotsInRound }).map((_, position) => {
                    const centerY = getSlotCenterY(round, position);
                    const top = centerY - CARD_HEIGHT / 2;

                    if (round === maxRound) {
                      // First round: check for matches and byes
                      const match = firstRoundMatches.find(m => m.position === position);
                      if (match) return renderMatchCard(match, top);
                      const bye = byeCards.find(b => b.position === position);
                      if (bye) return renderByeCard(bye, top);
                      return null;
                    } else {
                      const match = roundMatches.find(m => m.position === position);
                      if (match) return renderMatchCard(match, top);
                      return null;
                    }
                  })}
                </div>

                {/* Connector lines to next round */}
                {renderConnectors(round, colIndex)}
              </div>
            );
          })}

          {/* Spacer div to give the container the right total dimensions */}
          <div style={{ height: totalHeight + HEADER_HEIGHT, width: rounds.length * (COL_WIDTH + COL_GAP) - COL_GAP }} />
        </div>
      </div>
    </div>
  );
}