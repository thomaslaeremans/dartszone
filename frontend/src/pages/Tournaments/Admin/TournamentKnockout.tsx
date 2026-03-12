import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, Edit, Check, Settings } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";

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

interface TournamentKnockoutProps {
  tournament: { id: number; knockout_matches?: KnockoutMatch[] };
  bracketType: 'main' | 'consolation';
  isOwner?: boolean;
  onUpdate?: () => void;
}

const CARD_HEIGHT = 68;
const CARD_GAP = 16;
const HEADER_HEIGHT = 56;
const COL_WIDTH = 220;
const COL_GAP = 32;

export default function TournamentKnockout({ tournament, bracketType, isOwner = false, onUpdate }: TournamentKnockoutProps) {
  const { toast } = useToast();

  // Score dialog
  const [selectedMatch, setSelectedMatch] = useState<KnockoutMatch | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // Round settings dialog
  const [selectedRound, setSelectedRound] = useState<{ round: number; legs: number } | null>(null);
  const [roundLegs, setRoundLegs] = useState(3);
  const [customLegs, setCustomLegs] = useState("");
  const [isSavingRound, setIsSavingRound] = useState(false);

  const matches = tournament.knockout_matches?.filter(m => m.bracket_type === bracketType) || [];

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

  // Score dialog handlers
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

  // Round settings handlers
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
    const slotHeight = (totalSlots / slotsInRound) * (CARD_HEIGHT + CARD_GAP);
    return position * slotHeight + slotHeight / 2;
  };

  const totalHeight = totalSlots * (CARD_HEIGHT + CARD_GAP) - CARD_GAP;

  const renderMatchCard = (match: KnockoutMatch, top: number) => (
    <div
      key={match.id}
      className="absolute border rounded-lg overflow-hidden bg-background"
      style={{ top, left: 0, width: COL_WIDTH, height: CARD_HEIGHT }}
    >
      <div className={`flex items-center justify-between border-b ${
        match.winner?.id === match.player1?.id
          ? 'bg-green-100 border-green-300 dark:bg-green-950 dark:border-green-700'
          : ''
      }`} style={{ height: CARD_HEIGHT / 2 }}>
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
      <div className={`flex items-center justify-between ${
        match.winner?.id === match.player2?.id ? 'bg-green-100 dark:bg-green-950' : ''
      }`} style={{ height: CARD_HEIGHT / 2 }}>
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
      {isOwner && match.player1 && match.player2 && (
        <button
          onClick={() => handleOpenScoreDialog(match)}
          className="absolute flex items-center justify-center gap-1 text-[11px] font-medium bg-muted hover:bg-red-600 hover:text-white text-muted-foreground transition-colors border border-border rounded-full shadow-sm z-10"
          style={{ width: 52, height: 20, top: CARD_HEIGHT / 2 - 10, right: 6 }}
        >
          <Edit className="h-2.5 w-2.5" /> Score
        </button>
      )}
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

  const renderConnectors = (round: number) => {
    if (round === minRound) return null;
    const slotsInRound = getSlotsForRound(round);
    const nextRound = round - 1;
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
          <line x1={0} y1={topCardCenter} x2={midX} y2={topCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          <line x1={0} y1={bottomCardCenter} x2={midX} y2={bottomCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          <line x1={midX} y1={topCardCenter} x2={midX} y2={bottomCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
          <line x1={midX} y1={midY} x2={COL_GAP} y2={nextCardCenter} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.3} />
        </g>
      );
    }

    return (
      <svg
        style={{ position: 'absolute', left: COL_WIDTH, top: HEADER_HEIGHT, width: COL_GAP, height: totalHeight, overflow: 'visible' }}
        className="text-foreground"
      >
        {lines}
      </svg>
    );
  };

  return (
    <div className="pt-4">
      <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="relative pb-4" style={{ width: rounds.length * (COL_WIDTH + COL_GAP) - COL_GAP, minWidth: 'max-content' }}>
          {rounds.map((round, colIndex) => {
            const roundMatches = matchesByRound[round] ?? [];
            const total = roundMatches.length;
            const completed = roundMatches.filter(m => m.status === 'completed').length;
            const allDone = total > 0 && completed === total;
            const sampleMatch = roundMatches[0];
            const legs = sampleMatch?.legs ?? 3;
            const startScore = sampleMatch?.start_score ?? 501;
            const slotsInRound = getSlotsForRound(round);
            const left = colIndex * (COL_WIDTH + COL_GAP);

            return (
              <div key={round} style={{ position: 'absolute', left, top: 0, width: COL_WIDTH }}>
                <div
                  className={`flex items-center justify-between px-3 py-2 border-b-2 border-red-600 rounded-t-lg ${allDone ? 'bg-green-600 text-white' : 'bg-muted/50'}`}
                  style={{ height: HEADER_HEIGHT }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{getRoundName(round)}</span>
                      <span className={`text-xs ${allDone ? 'text-white/70' : 'text-muted-foreground'}`}>{completed}/{total}</span>
                    </div>
                    <span className={`text-xs ${allDone ? 'text-white/70' : 'text-muted-foreground'}`}>Best of {legs} legs ({startScore})</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isOwner && !allDone && (
                      <button
                        onClick={() => handleOpenRoundDialog(round, legs)}
                        className="w-6 h-6 rounded flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
                        title="Ronde instellingen aanpassen"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {allDone && <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center"><Check className="w-4 h-4 text-white" /></div>}
                  </div>
                </div>

                <div className="relative" style={{ height: totalHeight }}>
                  {Array.from({ length: slotsInRound }).map((_, position) => {
                    const centerY = getSlotCenterY(round, position);
                    const top = centerY - CARD_HEIGHT / 2;

                    if (round === maxRound) {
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

                {renderConnectors(round)}
              </div>
            );
          })}
          <div style={{ height: totalHeight + HEADER_HEIGHT, width: rounds.length * (COL_WIDTH + COL_GAP) - COL_GAP }} />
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
            {player1Score === player2Score && player1Score > 0 && <p className="text-sm text-destructive">Er moet een winnaar zijn</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseScoreDialog}>Annuleren</Button>
            <Button onClick={handleSaveScore} disabled={isSaving || player1Score === player2Score}>{isSaving ? 'Bezig...' : 'Opslaan'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                        ? 'bg-red-700 text-white border-transparent'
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
                      ? 'bg-red-700 text-white border-transparent'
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