import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Trophy } from "lucide-react";

interface Match {
  id: number;
  match_number: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1?: { id: number; name: string };
  player2?: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
}

interface Group {
  id: number;
  name: string;
  legs?: number;
  qualifiers_per_group?: number;
  matches?: Match[];
  group_participants?: Array<{ participant: { id: number; name: string } }>;
}

interface Standing {
  player_id: number;
  player_name: string;
  won: number;
  lost: number;
  legs_for: number;
  legs_against: number;
  legs_diff: number;
  points: number;
}

function calculateStandings(group: Group): Standing[] {
  const standings: Record<number, Standing> = {};

  (group.group_participants || []).forEach(gp => {
    standings[gp.participant.id] = {
      player_id: gp.participant.id,
      player_name: gp.participant.name,
      won: 0, lost: 0,
      legs_for: 0, legs_against: 0, legs_diff: 0,
      points: 0,
    };
  });

  (group.matches || []).forEach(match => {
    if (match.status === 'completed' && match.winner && match.player1 && match.player2) {
      const p1 = standings[match.player1.id];
      const p2 = standings[match.player2.id];
      if (!p1 || !p2) return;

      p1.legs_for += match.player1_legs_won;
      p1.legs_against += match.player2_legs_won;
      p2.legs_for += match.player2_legs_won;
      p2.legs_against += match.player1_legs_won;

      if (match.winner.id === match.player1.id) {
        p1.won++; p1.points += 3; p2.lost++;
      } else {
        p2.won++; p2.points += 3; p1.lost++;
      }
    }
  });

  Object.values(standings).forEach(s => {
    s.legs_diff = s.legs_for - s.legs_against;
  });

  return Object.values(standings).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.legs_diff !== a.legs_diff) return b.legs_diff - a.legs_diff;
    return b.legs_for - a.legs_for;
  });
}

interface VisitorGroupsProps {
  tournament: {
    groups?: Group[];
  };
}

export default function VisitorGroups({ tournament }: VisitorGroupsProps) {
  const groups = tournament.groups || [];

  if (groups.length === 0) {
    return (
      <div className="pt-4">
        <Card className="border-dashed">
          <CardContent className="pt-6 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Geen groepen</h3>
            <p className="text-muted-foreground">Er zijn nog geen groepen aangemaakt.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled': return <Badge variant="outline" className="text-xs">Gepland</Badge>;
      case 'in_progress': return <Badge className="bg-blue-500 text-xs">Bezig</Badge>;
      case 'completed': return <Badge className="bg-green-500 text-xs">Afgelopen</Badge>;
      default: return null;
    }
  };

  return (
    <div className="pt-4 space-y-8">
      {groups.map(group => {
        const standings = calculateStandings(group);
        const realMatches = (group.matches || []).filter(m => m.player1 && m.player2);
        const qualifiers = group.qualifiers_per_group ?? 2;

        return (
          <div key={group.id} className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Users className="h-5 w-5" />
              {group.name}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Standings */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Trophy className="h-4 w-4" />
                    Stand
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8 text-center">#</TableHead>
                        <TableHead>Speler</TableHead>
                        <TableHead className="text-center w-10">W</TableHead>
                        <TableHead className="text-center w-10">V</TableHead>
                        <TableHead className="text-center w-16">Legs</TableHead>
                        <TableHead className="text-center w-12">Pts</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {standings.map((s, index) => (
                        <TableRow
                          key={s.player_id}
                          className={index < qualifiers ? 'bg-green-50 dark:bg-green-950/40' : ''}
                        >
                          <TableCell className="text-center font-medium text-muted-foreground">
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{s.player_name}</span>
                              {index < qualifiers && (
                                <Badge className="text-xs bg-green-100 text-green-700 border border-green-700 dark:bg-green-900 dark:text-green-100 px-1">
                                  Q
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{s.won}</TableCell>
                          <TableCell className="text-center">{s.lost}</TableCell>
                          <TableCell className="text-center text-sm text-muted-foreground">
                             <span className={s.legs_diff > 0 ? 'text-green-600' : s.legs_diff < 0 ? 'text-red-600' : ''}>
                                    {s.legs_diff > 0 ? '+' : ''}{s.legs_diff}
                                  </span>
                          </TableCell>
                          <TableCell className="text-center font-bold">{s.points}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Matches — geen card, gewoon een lijst */}
              <div className="space-y-1">
                <p className="text-base font-semibold mb-3">Wedstrijden</p>
                {realMatches.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Nog geen wedstrijden</p>
                ) : (
                  <div className="divide-y divide-border">
                    {realMatches.map(match => (
                      <div key={match.id} className="flex items-center justify-between gap-2 py-2">
                        <span className={`text-sm font-medium flex-1 text-right ${
                          match.winner?.id === match.player1?.id ? 'text-green-600 dark:text-green-400 font-bold' : ''
                        }`}>
                          {match.player1?.name}
                        </span>

                        <div className="shrink-0 text-center w-16">
                          {match.status === 'completed' ? (
                            <span className="font-mono font-bold text-sm">
                              {match.player1_legs_won} - {match.player2_legs_won}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">vs</span>
                          )}
                        </div>

                        <span className={`text-sm font-medium flex-1 text-left ${
                          match.winner?.id === match.player2?.id ? 'text-green-600 dark:text-green-400 font-bold' : ''
                        }`}>
                          {match.player2?.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}