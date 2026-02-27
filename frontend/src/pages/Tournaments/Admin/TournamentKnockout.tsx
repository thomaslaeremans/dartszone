import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, Edit } from "lucide-react";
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
  legs: number;
  start_score: number;
}

interface TournamentKnockoutProps {
  tournament: {
    id: number;
    knockout_matches?: KnockoutMatch[];
  };
  bracketType: 'main' | 'consolation';
  isOwner?: boolean;
  onUpdate?: () => void;
}

export default function TournamentKnockout({ tournament, bracketType, isOwner = false, onUpdate }: TournamentKnockoutProps) {
  const { toast } = useToast();
  const [selectedMatch, setSelectedMatch] = useState<KnockoutMatch | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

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
    return `Ronde ${round}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled': return <Badge variant="outline" className="bg-gray-100">Gepland</Badge>;
      case 'in_progress': return <Badge className="bg-blue-500">Bezig</Badge>;
      case 'completed': return <Badge className="bg-green-500">Afgelopen</Badge>;
      default: return null;
    }
  };

  const handleOpenScoreDialog = (match: KnockoutMatch) => {
    setSelectedMatch(match);
    setPlayer1Score(match.player1_legs_won || 0);
    setPlayer2Score(match.player2_legs_won || 0);
  };

  const handleCloseScoreDialog = () => {
    setSelectedMatch(null);
    setPlayer1Score(0);
    setPlayer2Score(0);
  };

  const handleSaveScore = async () => {
    if (!selectedMatch) return;

    if (player1Score === player2Score) {
      toast({ title: "Ongeldige score", description: "Er moet een winnaar zijn.", variant: "destructive" });
      return;
    }

    const legsToWin = Math.ceil(selectedMatch.legs / 2);

    if (player1Score > legsToWin || player2Score > legsToWin) {
      toast({ title: "Ongeldige score", description: `Maximum score is ${legsToWin} (Best of ${selectedMatch.legs})`, variant: "destructive" });
      return;
    }

    if (player1Score < legsToWin && player2Score < legsToWin) {
      toast({ title: "Ongeldige score", description: `Eén speler moet ${legsToWin} legs winnen`, variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      await tournamentAPI.updateMatchScore(tournament.id, selectedMatch.id, player1Score, player2Score, 'knockout');
      toast({ title: "Score opgeslagen!", description: "De winnaar gaat door naar de volgende ronde." });
      handleCloseScoreDialog();
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  if (matches.length === 0) {
    return (
      <div className="pt-4">
        <Card className="border-dashed">
          <CardContent className="pt-6 text-center">
            <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nog geen knockout schema</h3>
            <p className="text-muted-foreground">Beëindig eerst de groepsfase om het knockout schema te genereren.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Build bye cards for first round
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

  // Reusable match card renderer
  const renderMatchCard = (match: KnockoutMatch) => (
    <Card
      key={match.id}
      className="border border-border"
    >
      <CardHeader className="pb-2 px-4 py-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">Match {match.position + 1}</Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="space-y-2">
          <div className={`flex items-center justify-between p-2 rounded ${
            match.winner?.id === match.player1?.id
              ? 'bg-green-100 border border-green-300 dark:bg-green-950 dark:border-green-700'
              : 'bg-muted/50'
          }`}>
            <span className="font-medium text-sm truncate">{match.player1?.name || 'TBD'}</span>
            {match.status === 'completed' && match.player1 && (
              <span className="font-bold ml-2">{match.player1_legs_won}</span>
            )}
          </div>
          <div className={`flex items-center justify-between p-2 rounded ${
            match.winner?.id === match.player2?.id
              ? 'bg-green-100 border border-green-300 dark:bg-green-950 dark:border-green-700'
              : 'bg-muted/50'
          }`}>
            <span className="font-medium text-sm truncate">{match.player2?.name || 'TBD'}</span>
            {match.status === 'completed' && match.player2 && (
              <span className="font-bold ml-2">{match.player2_legs_won}</span>
            )}
          </div>
          {isOwner && match.player1 && match.player2 && (
            <Button size="sm" variant="outline" className="w-full mt-2" onClick={() => handleOpenScoreDialog(match)}>
              <Edit className="h-3 w-3 mr-2" />
              Score
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  // Reusable bye card renderer
  const renderByeCard = (bye: { position: number; playerName: string }) => (
    <Card key={`bye-${bye.position}`} className="border border-dashed border-muted-foreground/30 opacity-70">
      <CardHeader className="pb-2 px-4 py-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">Match {bye.position + 1}</Badge>
          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">Bye</Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 rounded bg-blue-50 dark:bg-blue-950 dark:border-blue-500 border border-blue-200">
            <span className="font-medium text-sm text-blue-700 dark:text-white">{bye.playerName}</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded bg-sidebar">
            <span className="font-medium text-sm text-blue-700 dark:text-white">Bye</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="pt-4 space-y-6">
      <h2 className="text-3xl font-bold">
        {bracketType === 'main' ? 'Knockout Schema' : 'Troost Knockout'}
      </h2>

      <div className="overflow-x-scroll pb-4">
        <div className="inline-flex gap-4">
          {rounds.map((round) => {
            const isFirstRound = round === maxRound;
            const roundMatches = matchesByRound[round].sort((a, b) => a.position - b.position);

            // Build interleaved slots for first round (matches + byes)
            let firstRoundSlots: Array<{ type: 'match'; match: KnockoutMatch } | { type: 'bye'; position: number; playerName: string }> = [];

            if (isFirstRound && byeCards.length > 0) {
              const allPositions = Array.from(new Set([
                ...firstRoundMatches.map(m => m.position),
                ...byeCards.map(b => b.position),
              ])).sort((a, b) => a - b);

              allPositions.forEach(pos => {
                const match = firstRoundMatches.find(m => m.position === pos);
                if (match) {
                  firstRoundSlots.push({ type: 'match', match });
                } else {
                  const bye = byeCards.find(b => b.position === pos);
                  if (bye) firstRoundSlots.push({ type: 'bye', ...bye });
                }
              });
            }

            const useSlots = isFirstRound && byeCards.length > 0;

            return (
              <div key={round} className="flex flex-col gap-2 w-[250px] flex-shrink-0">
                <h3 className="font-bold text-m text-center mb-2 bg-red-100 border border-red-700 text-red-700 dark:bg-red-950 dark:text-red-600 p-2 rounded-lg">{getRoundName(round)}</h3>
                <div className="flex flex-col justify-around h-full gap-4">
                  {useSlots
                    ? firstRoundSlots.map(slot =>
                        slot.type === 'bye'
                          ? renderByeCard(slot)
                          : renderMatchCard(slot.match)
                      )
                    : roundMatches.map(match => renderMatchCard(match))
                  }
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Dialog open={!!selectedMatch} onOpenChange={(open) => !open && handleCloseScoreDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Score ingeven</DialogTitle>
            <DialogDescription>
              {selectedMatch?.player1?.name} vs {selectedMatch?.player2?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="player1">{selectedMatch?.player1?.name}</Label>
              <Input id="player1" type="number" min="0" value={player1Score}
                onChange={(e) => setPlayer1Score(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="player2">{selectedMatch?.player2?.name}</Label>
              <Input id="player2" type="number" min="0" value={player2Score}
                onChange={(e) => setPlayer2Score(parseInt(e.target.value) || 0)} />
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
    </div>
  );
}