import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Trophy } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
}

export default function TournamentMatches({ tournament, isOwner = false }: TournamentMatchesProps) {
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

    // Initialiseer standings voor alle spelers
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

    // Bereken stats uit afgelopen matches met geldige winner
    group.matches
      .filter(match => match.status === 'completed' && match.winner && match.winner.id)
      .forEach(match => {
        const p1 = standings[match.player1.id];
        const p2 = standings[match.player2.id];

        if (!p1 || !p2 || !match.winner) return;

        // Update gespeelde matches
        p1.played++;
        p2.played++;

        // Update legs
        p1.legs_for += match.player1_legs_won;
        p1.legs_against += match.player2_legs_won;
        p2.legs_for += match.player2_legs_won;
        p2.legs_against += match.player1_legs_won;

        // Update wins/losses en punten (3 punten per winst)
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

    // Bereken leg verschil
    Object.values(standings).forEach(s => {
      s.legs_diff = s.legs_for - s.legs_against;
    });

    // Sorteer: eerst op punten, dan leg verschil, dan legs voor
    return Object.values(standings).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.legs_diff !== a.legs_diff) return b.legs_diff - a.legs_diff;
      return b.legs_for - a.legs_for;
    });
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
      <h2 className="text-3xl font-bold">Wedstrijdschema</h2>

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

                          <div className="ml-3 flex-shrink-0">
                            {getStatusBadge(match.status)}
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
    </div>
  );
}