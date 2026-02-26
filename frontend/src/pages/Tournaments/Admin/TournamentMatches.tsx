import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Trophy, Edit } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";

interface Match {
  id: number;
  match_number: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1: { id: number; name: string };
  player2: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
}

interface Group {
  id: number;
  name: string;
  legs?: number;
  matches?: Match[];
  group_participants?: Array<{
    participant: {
      id: number;
      name: string;
    };
  }>;
}

interface Standing {
  player_id: number;
  player_name: string;
  played: number;
  won: number;
  lost: number;
  legs_for: number;
  legs_against: number;
  legs_diff: number;
  points: number;
}

interface TournamentMatchesProps {
  tournament: {
    id: number;
    groups?: Group[];
  };
  isOwner?: boolean;
  onUpdate?: () => void;
}

export default function TournamentMatches({ tournament, isOwner = false, onUpdate }: TournamentMatchesProps) {
  const { toast } = useToast();
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showEndGroupStageDialog, setShowEndGroupStageDialog] = useState(false);
  const [isEndingGroupStage, setIsEndingGroupStage] = useState(false);

  // Check of alle matches compleet zijn
  const allMatchesCompleted = tournament.groups?.every(g => 
    g.matches?.every(m => m.status === 'completed')
  ) || false;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Badge variant="outline" className="bg-gray-100">Gepland</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-500">Bezig</Badge>;
      case 'completed':
        return <Badge className="bg-green-500">Afgelopen</Badge>;
      default:
        return null;
    }
  };

  const calculateStandings = (group: Group): Standing[] => {
    if (!group.matches || !group.group_participants) return [];

    const standings: Record<number, Standing> = {};

    group.group_participants.forEach(({ participant }) => {
      standings[participant.id] = {
        player_id: participant.id,
        player_name: participant.name,
        played: 0,
        won: 0,
        lost: 0,
        legs_for: 0,
        legs_against: 0,
        legs_diff: 0,
        points: 0,
      };
    });

    group.matches
      .filter(match => match.status === 'completed' && match.winner && match.winner.id)
      .forEach(match => {
        const p1 = standings[match.player1.id];
        const p2 = standings[match.player2.id];

        if (!p1 || !p2 || !match.winner) return;

        p1.played++;
        p2.played++;

        p1.legs_for += match.player1_legs_won;
        p1.legs_against += match.player2_legs_won;
        p2.legs_for += match.player2_legs_won;
        p2.legs_against += match.player1_legs_won;

        if (match.winner.id === match.player1.id) {
          p1.won++;
          p1.points += 3;
          p2.lost++;
        } else if (match.winner.id === match.player2.id) {
          p2.won++;
          p2.points += 3;
          p1.lost++;
        }
      });

    Object.values(standings).forEach(s => {
      s.legs_diff = s.legs_for - s.legs_against;
    });

    // Sorteer met onderling resultaat bij gelijke punten
    const sorted = Object.values(standings).sort((a, b) => {
      // 1. Eerst op punten
      if (b.points !== a.points) return b.points - a.points;
      
      // 2. Bij gelijke punten: check onderling resultaat EERST
      const headToHead = group.matches?.find(m => 
        m.status === 'completed' && 
        m.winner &&
        ((m.player1.id === a.player_id && m.player2.id === b.player_id) ||
         (m.player1.id === b.player_id && m.player2.id === a.player_id))
      );
      
      if (headToHead && headToHead.winner) {
        if (headToHead.winner.id === a.player_id) return -1;
        if (headToHead.winner.id === b.player_id) return 1;
      }
      
      // 3. Dan pas leg verschil
      if (b.legs_diff !== a.legs_diff) return b.legs_diff - a.legs_diff;
      
      // 4. Dan legs voor
      return b.legs_for - a.legs_for;
    });

    return sorted;
  };

  const handleOpenScoreDialog = (match: Match) => {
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

    // Validatie: scores kunnen niet gelijk zijn
    if (player1Score === player2Score) {
      toast({
        title: "Ongeldige score",
        description: "Er moet een winnaar zijn, scores kunnen niet gelijk zijn.",
        variant: "destructive",
      });
      return;
    }

    // Haal de groep op om best-of setting te krijgen
    const group = tournament.groups?.find(g => 
      g.matches?.some(m => m.id === selectedMatch.id)
    );

    // Best of X betekent: first to (X+1)/2 legs
    // Best of 3 = first to 2, Best of 5 = first to 3, etc.
    const legsToWin = group?.legs ? Math.ceil(group.legs / 2) : 1;
    const maxPossibleScore = legsToWin;

    // Validatie: check of scores niet te hoog zijn
    if (player1Score > maxPossibleScore || player2Score > maxPossibleScore) {
      toast({
        title: "Ongeldige score",
        description: `Maximum score is ${maxPossibleScore} (Best of ${group?.legs || 1})`,
        variant: "destructive",
      });
      return;
    }

    // Validatie: minstens één speler moet legsToWin hebben
    if (player1Score < legsToWin && player2Score < legsToWin) {
      toast({
        title: "Ongeldige score",
        description: `Eén speler moet ${legsToWin} legs winnen (Best of ${group?.legs || 1})`,
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      await tournamentAPI.updateMatchScore(
        tournament.id,
        selectedMatch.id,
        player1Score,
        player2Score
      );

      toast({
        title: "Score opgeslagen!",
        description: "De matchscore is bijgewerkt.",
      });

      handleCloseScoreDialog();
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: "Fout bij opslaan",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const [groupStageEnded, setGroupStageEnded] = useState(false);

  const handleEndGroupStage = async () => {
    setIsEndingGroupStage(true);
    try {
      await tournamentAPI.endGroupStage(tournament.id);
      setGroupStageEnded(true);
      toast({
        title: "Groepsfase beëindigd!",
        description: "Knockout schema wordt nu gegenereerd.",
      });
      setShowEndGroupStageDialog(false);
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: "Fout bij beëindigen",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsEndingGroupStage(false);
    }
  };

  if (!tournament.groups || tournament.groups.length === 0) {
    return (
      <div className="pt-4">
        <p className="text-muted-foreground">Geen groepen aangemaakt.</p>
      </div>
    );
  }

  const hasMatches = tournament.groups.some(g => g.matches && g.matches.length > 0);

  if (!hasMatches) {
    return (
      <div className="pt-4">
        <Card className="border-dashed">
          <CardContent className="pt-6 text-center">
            <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nog geen wedstrijdschema</h3>
            <p className="text-muted-foreground">
              Klik op "Start Groepsfase" om de matches aan te maken.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="pt-4 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Wedstrijdschema</h2>
        {isOwner && allMatchesCompleted && !groupStageEnded &&(
          <Button 
            onClick={() => setShowEndGroupStageDialog(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            Groepsfase beëindigen
          </Button>
        )}
      </div>

      {tournament.groups.map((group) => {
        const standings = calculateStandings(group);

        return (
          <Card key={group.id} className="border border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xl flex items-center gap-2">
                <Users className="h-5 w-5" />
                {group.name}
                {group.matches && (
                  <Badge variant="outline" className="ml-auto">
                    {group.matches.length} wedstrijden
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Klassement */}
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Trophy className="h-4 w-4" />
                    Klassement
                  </h3>
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-8">#</TableHead>
                          <TableHead>Speler</TableHead>
                          <TableHead className="text-center w-12">G</TableHead>
                          <TableHead className="text-center w-12">W</TableHead>
                          <TableHead className="text-center w-12">V</TableHead>
                          <TableHead className="text-center w-16">+/-</TableHead>
                          <TableHead className="text-center w-12">Ptn</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {standings.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center text-muted-foreground">
                              Nog geen afgelopen wedstrijden
                            </TableCell>
                          </TableRow>
                        ) : (
                          standings.map((standing, index) => (
                            <TableRow key={standing.player_id}>
                              <TableCell className="font-medium">{index + 1}</TableCell>
                              <TableCell className="font-medium">{standing.player_name}</TableCell>
                              <TableCell className="text-center">{standing.played}</TableCell>
                              <TableCell className="text-center text-green-600">{standing.won}</TableCell>
                              <TableCell className="text-center text-red-600">{standing.lost}</TableCell>
                              <TableCell className="text-center">
                                <span className={standing.legs_diff > 0 ? 'text-green-600' : standing.legs_diff < 0 ? 'text-red-600' : ''}>
                                  {standing.legs_diff > 0 ? '+' : ''}{standing.legs_diff}
                                </span>
                              </TableCell>
                              <TableCell className="text-center font-bold">{standing.points}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Wedstrijden */}
                <div>
                  <h3 className="font-semibold mb-3">Wedstrijden</h3>
                  {!group.matches || group.matches.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Geen wedstrijden in deze groep</p>
                  ) : (
                    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                      {group.matches.map((match) => (
                        <div
                          key={match.id}
                          className="flex items-center justify-between p-3 rounded-lg border bg-background hover:bg-accent/5 transition-colors"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Badge variant="outline" className="w-12 justify-center text-xs flex-shrink-0">
                              {match.match_number}
                            </Badge>

                            <div className="flex flex-col gap-1 flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-medium truncate ${match.winner?.id === match.player1.id ? 'text-green-600' : ''}`}>
                                  {match.player1.name}
                                </span>
                                {match.status === 'completed' && (
                                  <span className="text-muted-foreground text-sm font-semibold flex-shrink-0">
                                    {match.player1_legs_won}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-medium truncate ${match.winner?.id === match.player2.id ? 'text-green-600' : ''}`}>
                                  {match.player2.name}
                                </span>
                                {match.status === 'completed' && (
                                  <span className="text-muted-foreground text-sm font-semibold flex-shrink-0">
                                    {match.player2_legs_won}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="ml-3 flex items-center gap-2">
                            {getStatusBadge(match.status)}
                            {isOwner && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenScoreDialog(match)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Score Dialog */}
      <Dialog open={!!selectedMatch} onOpenChange={(open) => !open && handleCloseScoreDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Score ingeven</DialogTitle>
            <DialogDescription>
              Match {selectedMatch?.match_number}: {selectedMatch?.player1.name} vs {selectedMatch?.player2.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="player1">{selectedMatch?.player1.name}</Label>
              <Input
                id="player1"
                type="number"
                min="0"
                value={player1Score}
                onChange={(e) => setPlayer1Score(parseInt(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="player2">{selectedMatch?.player2.name}</Label>
              <Input
                id="player2"
                type="number"
                min="0"
                value={player2Score}
                onChange={(e) => setPlayer2Score(parseInt(e.target.value) || 0)}
              />
            </div>

            {player1Score === player2Score && player1Score > 0 && (
              <p className="text-sm text-destructive">Er moet een winnaar zijn</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseScoreDialog}>
              Annuleren
            </Button>
            <Button onClick={handleSaveScore} disabled={isSaving || player1Score === player2Score}>
              {isSaving ? 'Bezig...' : 'Opslaan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* End Group Stage Dialog */}
      <Dialog open={showEndGroupStageDialog} onOpenChange={setShowEndGroupStageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Groepsfase beëindigen?</DialogTitle>
            <DialogDescription>
              Weet je zeker dat je de groepsfase wilt beëindigen? Hierna kunnen scores niet meer worden gewijzigd en wordt het knockout schema gegenereerd.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEndGroupStageDialog(false)}>
              Annuleren
            </Button>
            <Button 
              onClick={handleEndGroupStage} 
              disabled={isEndingGroupStage}
              className="bg-green-600 hover:bg-green-700"
            >
              {isEndingGroupStage ? 'Bezig...' : 'Beëindigen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}