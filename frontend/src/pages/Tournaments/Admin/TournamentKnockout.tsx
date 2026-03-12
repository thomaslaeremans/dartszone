import { useState, useRef, useEffect } from "react";
import { Trophy, Settings, Edit, Tablet, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";
import { tabletAdminService } from "@/services/tabletService";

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
  block_id?: number | null;
}

interface Block {
  id: number;
  name: string;
  has_active_session: boolean;
}

interface TournamentKnockoutProps {
  tournament: { id: number; knockout_matches?: KnockoutMatch[]; tablet_scoring?: boolean };
  bracketType: 'main' | 'consolation';
  isOwner?: boolean;
  onUpdate?: () => void;
}

const ROW_HEIGHT = 44;
const CARD_HEIGHT = ROW_HEIGHT * 2 + 1;
const SLOT_GAP = 24;
const COL_WIDTH = 240;
const COL_GAP = 56;
const HEADER_HEIGHT = 58;
const BLOCK_BADGE_HEIGHT = 28; // ruimte boven de kaart voor het blok-badge

function PlayerAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
      {initials}
    </div>
  );
}

export default function TournamentKnockout({ tournament, bracketType, isOwner = false, onUpdate }: TournamentKnockoutProps) {
  const { toast } = useToast();

  const [selectedMatch, setSelectedMatch] = useState<KnockoutMatch | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedRound, setSelectedRound] = useState<{ round: number; legs: number } | null>(null);
  const [roundLegs, setRoundLegs] = useState(3);
  const [customLegs, setCustomLegs] = useState("");
  const [isSavingRound, setIsSavingRound] = useState(false);

  const [blocks, setBlocks] = useState<Block[]>([]);
  const [blockDropdownMatchId, setBlockDropdownMatchId] = useState<number | null>(null);
  const [localBlockIds, setLocalBlockIds] = useState<Record<number, number | null>>({});

  const showTabletAssign = isOwner && tournament.tablet_scoring;

  useEffect(() => {
    if (!showTabletAssign) return;
    tabletAdminService.getBlocks(tournament.id)
      .then(data => setBlocks(data.blocks))
      .catch(() => {});
  }, [tournament.id, showTabletAssign]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!blockDropdownMatchId) return;
    const close = () => setBlockDropdownMatchId(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [blockDropdownMatchId]);

  const matches = tournament.knockout_matches?.filter(m => m.bracket_type === bracketType) || [];

  const matchesByRound: Record<number, KnockoutMatch[]> = {};
  matches.forEach(match => {
    if (!matchesByRound[match.round]) matchesByRound[match.round] = [];
    matchesByRound[match.round].push(match);
  });

  const rounds = Object.keys(matchesByRound).map(Number).sort((a, b) => b - a);
  const maxRound = rounds[0] ?? 1;
  const minRound = 1;
  const firstRoundSlotCount = Math.pow(2, maxRound - 1);
  const allRounds = Array.from({ length: maxRound }, (_, i) => maxRound - i);

  const getRoundName = (round: number) => {
    if (round === 1) return 'Finale';
    if (round === 2) return 'Halve Finale';
    if (round === 3) return 'Kwart Finale';
    if (round === 4) return 'Achtste Finale';
    if (round === 5) return 'Last 32';
    return `Ronde ${round}`;
  };

  const handleOpenScoreDialog = (match: KnockoutMatch) => {
    setSelectedMatch(match);
    setPlayer1Score(match.player1_legs_won || 0);
    setPlayer2Score(match.player2_legs_won || 0);
  };
  const handleCloseScoreDialog = () => { setSelectedMatch(null); setPlayer1Score(0); setPlayer2Score(0); };

  const handleSaveScore = async () => {
    if (!selectedMatch) return;
    if (player1Score === player2Score) { toast({ title: "Ongeldige score", description: "Er moet een winnaar zijn.", variant: "destructive" }); return; }
    const legsToWin = Math.ceil(selectedMatch.legs / 2);
    if (player1Score > legsToWin || player2Score > legsToWin) { toast({ title: "Ongeldige score", description: `Maximum score is ${legsToWin}`, variant: "destructive" }); return; }
    if (player1Score < legsToWin && player2Score < legsToWin) { toast({ title: "Ongeldige score", description: `Eén speler moet ${legsToWin} legs winnen`, variant: "destructive" }); return; }
    setIsSaving(true);
    try {
      await tournamentAPI.updateMatchScore(tournament.id, selectedMatch.id, player1Score, player2Score, 'knockout');
      toast({ title: "Score opgeslagen!" });
      handleCloseScoreDialog();
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally { setIsSaving(false); }
  };

  const handleOpenRoundDialog = (round: number, legs: number) => {
    setSelectedRound({ round, legs });
    const presets = [1, 3, 5, 7];
    setRoundLegs(presets.includes(legs) ? legs : -1);
    setCustomLegs(presets.includes(legs) ? "" : String(legs));
  };
  const handleCloseRoundDialog = () => { setSelectedRound(null); };

  const handleSaveRound = async () => {
    if (!selectedRound) return;
    const finalLegs = roundLegs === -1 ? parseInt(customLegs) : roundLegs;
    if (!finalLegs || finalLegs < 1) { toast({ title: "Ongeldige waarde", description: "Vul een geldig aantal legs in.", variant: "destructive" }); return; }
    setIsSavingRound(true);
    try {
      await tournamentAPI.updateKnockoutRound(tournament.id, selectedRound.round, finalLegs, bracketType);
      toast({ title: "Ronde instellingen opgeslagen!" });
      handleCloseRoundDialog();
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally { setIsSavingRound(false); }
  };

  const handleAssignBlock = async (match: KnockoutMatch, blockId: number | null) => {
    // Optimistic update
    setLocalBlockIds(prev => ({ ...prev, [match.id]: blockId }));
    setBlockDropdownMatchId(null);
    try {
      await tournamentAPI.assignMatchBlock(tournament.id, match.id, blockId);
      toast({ title: blockId ? "Blok toegewezen!" : "Blok verwijderd" });
      onUpdate?.();
    } catch (error: any) {
      // Rollback
      setLocalBlockIds(prev => ({ ...prev, [match.id]: match.block_id ?? null }));
      toast({ title: "Fout", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    }
  };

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

  if (matches.length === 0) {
    return (
      <div className="pt-4 px-4">
        <div className="border border-dashed rounded-lg p-8 text-center">
          <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Nog geen knockout schema</h3>
          <p className="text-muted-foreground">Beëindig eerst de groepsfase om het knockout schema te genereren.</p>
        </div>
      </div>
    );
  }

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
    const badgeOffset = showTabletAssign ? BLOCK_BADGE_HEIGHT : 0;
    const slotHeight = (totalSlots / slotsInRound) * (CARD_HEIGHT + SLOT_GAP + badgeOffset);
    return position * slotHeight + slotHeight / 2;
  };

  const totalHeight = totalSlots * (CARD_HEIGHT + SLOT_GAP + (showTabletAssign ? BLOCK_BADGE_HEIGHT : 0)) - SLOT_GAP;
  const canvasHeight = totalHeight;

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
    const canScore = isOwner && match.player1 && match.player2;

    // Use local optimistic state if present, otherwise fall back to match data
    const effectiveBlockId = match.id in localBlockIds ? localBlockIds[match.id] : (match.block_id ?? null);
    const assignedBlock = blocks.find(b => b.id === effectiveBlockId);
    const isDropdownOpen = blockDropdownMatchId === match.id;

    const badgeOffset = showTabletAssign ? BLOCK_BADGE_HEIGHT : 0;
    const isInProgress = match.status === 'in_progress';
    const blockDisabled = isInProgress;

    return (
      <div
        key={match.id}
        className="absolute"
        style={{ top, left: 0, width: COL_WIDTH }}
      >
        {/* Rij boven de kaart: blok badge links, status rechts */}
        {showTabletAssign && (
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: 5, height: 22 }}
            onMouseDown={e => e.stopPropagation()}
          >
            {/* Blok badge links */}
            <div className="relative">
              <button
                onClick={() => !blockDisabled && setBlockDropdownMatchId(isDropdownOpen ? null : match.id)}
                disabled={blockDisabled}
                className={`flex items-center gap-1.5 h-[22px] px-2 rounded-lg text-[11px] font-medium transition-colors border max-w-full ${
                  blockDisabled
                    ? 'opacity-40 cursor-not-allowed bg-transparent border-dashed border-muted-foreground/30 text-muted-foreground'
                    : assignedBlock
                    ? 'bg-background border-border text-foreground hover:border-red-500'
                    : 'bg-transparent border-dashed border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/60'
                }`}
              >
                <Tablet className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate" style={{ maxWidth: COL_WIDTH - 80 }}>
                  {assignedBlock ? assignedBlock.name : 'Geen blok'}
                </span>
                {!blockDisabled && <ChevronDown className="w-2.5 h-2.5 shrink-0 opacity-60 ml-auto" />}
              </button>

              {isDropdownOpen && !blockDisabled && (
                <div
                  className="absolute top-[26px] left-0 z-50 bg-background border border-border rounded-xl shadow-xl py-1 overflow-hidden"
                  style={{ minWidth: 160 }}
                  onMouseDown={e => e.stopPropagation()}
                >
                  <button
                    onClick={() => handleAssignBlock(match, null)}
                    className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors hover:bg-muted ${
                      !effectiveBlockId ? 'text-foreground font-semibold' : 'text-muted-foreground'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/20 shrink-0" />
                    Geen blok
                  </button>
                  {blocks.length > 0 && <div className="h-px bg-border mx-2 my-1" />}
                  {blocks.map(block => (
                    <button
                      key={block.id}
                      onClick={() => handleAssignBlock(match, block.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors hover:bg-muted ${
                        effectiveBlockId === block.id ? 'text-foreground font-semibold' : 'text-foreground/80'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${
                        block.has_active_session ? 'bg-green-500' : 'bg-muted-foreground/25'
                      }`} />
                      {block.name}
                      {effectiveBlockId === block.id && (
                        <span className="ml-auto text-red-500">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Status badge rechts */}
            {isInProgress && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Bezig
              </span>
            )}
            {isCompleted && (
              <span className="text-[10px] font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide">
                Klaar
              </span>
            )}
          </div>
        )}

        {/* Status badge rechts als tablet assign UIT staat */}
        {!showTabletAssign && (isInProgress || isCompleted) && (
          <div className="absolute" style={{ top: -20, right: 0 }}>
            {isInProgress && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Bezig
              </span>
            )}
            {isCompleted && (
              <span className="text-[10px] font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide">
                Klaar
              </span>
            )}
          </div>
        )}

        {/* Match card */}
        <div
          className="w-full rounded-2xl overflow-hidden bg-border dark:bg-zinc-700"
          style={{
            height: CARD_HEIGHT,
            boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {renderPlayerRow(match.player1?.name, match.player1_legs_won, match.player1_average, p1Won, isCompleted && !p1Won, isCompleted, true)}
          {renderPlayerRow(match.player2?.name, match.player2_legs_won, match.player2_average, p2Won, isCompleted && !p2Won, isCompleted, false)}
        </div>

        {/* Score knop */}
        {canScore && (
          <button
            onClick={() => handleOpenScoreDialog(match)}
            className="absolute flex items-center justify-center gap-1 text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors rounded-full shadow-md z-10"
            style={{ width: 54, height: 22, top: badgeOffset + CARD_HEIGHT / 2 - 11, right: -6 }}
            title="Score ingeven"
          >
            <Edit className="h-2.5 w-2.5" /> Score
          </button>
        )}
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
        style={{ display: 'flex', flexDirection: 'column', gap: 1 }}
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

  const renderConnectors = (round: number) => {
    if (round === minRound) return null;
    const nextRound = round - 1;
    const slotsInRound = getSlotsForRound(round);
    const lines: JSX.Element[] = [];
    const r = 10;

    for (let pos = 0; pos < slotsInRound; pos += 2) {
      const topY = getSlotCenterY(round, pos);
      const bottomY = getSlotCenterY(round, pos + 1);
      const nextY = getSlotCenterY(nextRound, Math.floor(pos / 2));
      const midX = COL_GAP * 0.5;
      const midY = (topY + bottomY) / 2;

      const topPath = `M 0 ${topY} H ${midX - r} Q ${midX} ${topY} ${midX} ${topY + r} V ${midY}`;
      const bottomPath = `M 0 ${bottomY} H ${midX - r} Q ${midX} ${bottomY} ${midX} ${bottomY - r} V ${midY}`;
      const rightPath = `M ${midX} ${midY} V ${nextY > midY ? nextY - r : nextY + r} Q ${midX} ${nextY} ${midX + r} ${nextY} H ${COL_GAP}`;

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
        style={{ position: 'absolute', left: COL_WIDTH, top: HEADER_HEIGHT, width: COL_GAP, height: totalHeight, overflow: 'visible' }}
        className="text-muted-foreground"
      >
        {lines}
      </svg>
    );
  };

  return (
    <div className="pt-4">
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
          className="relative pt-2 px-4"
          style={{
            width: allRounds.length * (COL_WIDTH + COL_GAP) - COL_GAP + 32,
            minWidth: 'max-content',
            paddingBottom: showTabletAssign ? 48 : 32,
          }}
        >
          {allRounds.map((round, colIndex) => {
            const roundMatches = matchesByRound[round] ?? [];
            const slotsInRound = getSlotsForRound(round);
            const left = colIndex * (COL_WIDTH + COL_GAP);
            const sampleMatch = roundMatches[0];
            const legs = sampleMatch?.legs ?? 3;
            const startScore = sampleMatch?.start_score ?? 501;

            return (
              <div key={round} style={{ position: 'absolute', left: left + 16, top: 0, width: COL_WIDTH }}>

                {/* Round header */}
                <div className="mb-3" style={{ minHeight: HEADER_HEIGHT }}>
                  {/* Rij 1: naam · BO · status */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground truncate">
                      {getRoundName(round)}
                    </span>
                    {roundMatches.length > 0 && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        BO{legs} · {startScore} ·{' '}
                        <span className={`font-medium ${
                          roundMatches.every(m => m.status === 'completed')
                            ? 'text-green-600 dark:text-green-400'
                            : roundMatches.some(m => m.status === 'in_progress' || m.status === 'completed')
                            ? 'text-amber-500 dark:text-amber-400'
                            : ''
                        }`}>
                          {roundMatches.every(m => m.status === 'completed')
                            ? 'Klaar'
                            : roundMatches.some(m => m.status === 'in_progress' || m.status === 'completed')
                            ? 'Bezig'
                            : 'Aankomend'}
                        </span>
                      </span>
                    )}
                  </div>
                  {/* Rij 2: instellingen knop */}
                  {isOwner && (
                    <button
                      onClick={() => handleOpenRoundDialog(round, legs)}
                      className="mt-1.5 flex items-center gap-1 px-2 h-6 rounded-lg text-xs font-medium bg-muted hover:bg-red-600 hover:text-white text-muted-foreground transition-colors border border-border"
                      title="Ronde instellingen aanpassen"
                    >
                      <Settings className="w-3 h-3" /> Instellingen
                    </button>
                  )}
                </div>

                {/* Cards */}
                <div className="relative" style={{ height: canvasHeight }}>
                  {Array.from({ length: slotsInRound }).map((_, position) => {
                    const centerY = getSlotCenterY(round, position);
                    const badgeOffset = showTabletAssign ? BLOCK_BADGE_HEIGHT : 0;
                    const top = centerY - CARD_HEIGHT / 2 - badgeOffset / 2;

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

          <div style={{ height: canvasHeight + HEADER_HEIGHT + 16, width: allRounds.length * (COL_WIDTH + COL_GAP) }} />
        </div>
      </div>

      {/* Score dialog */}
      <Dialog open={!!selectedMatch} onOpenChange={(open) => !open && handleCloseScoreDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Score ingeven</DialogTitle>
            <DialogDescription>{selectedMatch?.player1?.name} vs {selectedMatch?.player2?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="player1">{selectedMatch?.player1?.name}</Label>
              <Input id="player1" type="number" min="0" value={player1Score} onChange={(e) => setPlayer1Score(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="player2">{selectedMatch?.player2?.name}</Label>
              <Input id="player2" type="number" min="0" value={player2Score} onChange={(e) => setPlayer2Score(parseInt(e.target.value) || 0)} />
            </div>
            {player1Score === player2Score && player1Score > 0 && (
              <p className="text-sm text-destructive">Er moet een winnaar zijn</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseScoreDialog}>Annuleren</Button>
            <Button onClick={handleSaveScore} disabled={isSaving || player1Score === player2Score}>
              {isSaving ? 'Bezig...' : 'Opslaan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Round settings dialog */}
      <Dialog open={!!selectedRound} onOpenChange={(open) => !open && handleCloseRoundDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ronde instellingen — {selectedRound ? getRoundName(selectedRound.round) : ''}</DialogTitle>
            <DialogDescription>Pas het aantal legs aan voor de niet-gespeelde wedstrijden in deze ronde.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Best of (legs)</Label>
              <div className="flex gap-2">
                {[1, 3, 5, 7].map((n) => (
                  <button
                    key={n}
                    onClick={() => { setRoundLegs(n); setCustomLegs(""); }}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${
                      roundLegs === n
                        ? 'bg-red-600 text-white border-transparent'
                        : 'bg-secondary border-transparent hover:border-primary/50'
                    }`}
                  >
                    BO{n}
                  </button>
                ))}
                <button
                  onClick={() => setRoundLegs(-1)}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${
                    roundLegs === -1
                      ? 'bg-red-600 text-white border-transparent'
                      : 'bg-secondary border-transparent hover:border-primary/50'
                  }`}
                >
                  Custom
                </button>
              </div>
              {roundLegs === -1 && (
                <Input
                  type="number"
                  placeholder="Bijv. 9"
                  value={customLegs}
                  min={1}
                  onChange={(e) => setCustomLegs(e.target.value)}
                  autoFocus
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseRoundDialog}>Annuleren</Button>
            <Button onClick={handleSaveRound} disabled={isSavingRound || (roundLegs === -1 && !customLegs)}>
              {isSavingRound ? 'Bezig...' : 'Opslaan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}