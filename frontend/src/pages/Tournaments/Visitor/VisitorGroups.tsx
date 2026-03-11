import { useNavigate } from 'react-router-dom';
import { Badge } from "@/components/ui/badge";
import { Users, Trophy, Swords, TrendingUp } from "lucide-react";

interface Match {
  id: number;
  match_number: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1?: { id: number; name: string };
  player2?: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
  player1_average?: number | null;
  player2_average?: number | null;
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
    id: number;
    groups?: Group[];
  };
}

export default function VisitorGroups({ tournament }: VisitorGroupsProps) {
  const groups = tournament.groups || [];
  const navigate = useNavigate();

  if (groups.length === 0) {
    return (
      <div className="pt-4">
        <div className="border border-dashed rounded-lg p-8 text-center">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Geen groepen</h3>
          <p className="text-muted-foreground">Er zijn nog geen groepen aangemaakt.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4 space-y-6">
      {groups.map(group => {
        const standings = calculateStandings(group);
        const realMatches = (group.matches || []).filter(m => m.player1 && m.player2);
        const qualifiers = group.qualifiers_per_group ?? 2;
        const completedMatches = realMatches.filter(m => m.status === 'completed').length;
        const totalMatches = realMatches.length;

        return (
          <div key={group.id} className="rounded-xl border border-border overflow-hidden">

            {/* Group header */}
            <div className="flex items-center justify-between px-5 py-4 bg-muted/60 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-base">{group.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {completedMatches}/{totalMatches} wedstrijden gespeeld
                  </p>
                </div>
              </div>
              <Badge
                className={`text-xs font-semibold ${
                  completedMatches === totalMatches && totalMatches > 0
                    ? 'bg-green-100 text-green-700 border border-green-600 dark:bg-green-950 dark:text-green-400'
                    : completedMatches > 0
                    ? 'bg-blue-100 text-blue-700 border border-blue-600 dark:bg-blue-950 dark:text-blue-400'
                    : 'bg-muted text-muted-foreground border'
                }`}
              >
                {completedMatches === totalMatches && totalMatches > 0
                  ? 'Afgelopen'
                  : completedMatches > 0
                  ? 'Bezig'
                  : 'Gepland'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">

              {/* Standings */}
              <div>
                <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span className="font-semibold text-sm">Stand</span>
                </div>
                {/* Header row */}
                <div className="flex items-center px-4 py-2 text-xs text-muted-foreground">
                  <span className="w-7 text-center">#</span>
                  <span className="flex-1 min-w-0">Speler</span>
                  <span className="w-8 text-center">W</span>
                  <span className="w-8 text-center">V</span>
                  <span className="w-10 text-center flex items-center justify-center">
                    <TrendingUp className="w-3 h-3" />
                  </span>
                  <span className="w-10 text-center">Pts</span>
                </div>
                {/* Standing rows */}
                <div className="space-y-1 px-3 pb-3">
                  {standings.map((s, index) => {
                    const isQualifier = index < qualifiers;
                    return (
                      <div
                        key={s.player_id}
                        className={`flex items-center px-2 py-2 rounded-lg text-sm ${
                          isQualifier
                            ? 'bg-green-50 dark:bg-green-950/40'
                            : 'hover:bg-muted/50'
                        }`}
                      >
                        <span className="w-7 text-center font-bold text-muted-foreground text-xs">{index + 1}</span>
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <span className={`font-medium truncate ${isQualifier ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {s.player_name}
                          </span>
                          {isQualifier && (
                            <span className="text-[10px] font-bold bg-green-600 text-white rounded px-1 py-0.5 leading-none shrink-0">
                              Q
                            </span>
                          )}
                        </div>
                        <span className="w-8 text-center font-medium">{s.won}</span>
                        <span className="w-8 text-center text-muted-foreground">{s.lost}</span>
                        <span className={`w-10 text-center font-medium ${
                          s.legs_diff > 0
                            ? 'text-green-600 dark:text-green-400'
                            : s.legs_diff < 0
                            ? 'text-red-500'
                            : 'text-muted-foreground'
                        }`}>
                          {s.legs_diff > 0 ? '+' : ''}{s.legs_diff}
                        </span>
                        <span className={`w-10 text-center font-bold ${isQualifier ? 'text-green-600 dark:text-green-400' : ''}`}>
                          {s.points}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {qualifiers < standings.length && (
                  <p className="text-xs text-muted-foreground px-5 py-2 border-t border-border">
                    Top {qualifiers} kwalificeren voor de knockout
                  </p>
                )}
              </div>

              {/* Matches */}
              <div>
                <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
                  <Swords className="w-4 h-4 text-red-500" />
                  <span className="font-semibold text-sm">Wedstrijden</span>
                </div>
                {realMatches.length === 0 ? (
                  <div className="px-5 py-8 text-center text-muted-foreground text-sm">
                    Nog geen wedstrijden
                  </div>
                ) : (
                  <div className="space-y-1 px-3 pb-3">
                    {realMatches.map(match => {
                      const isCompleted = match.status === 'completed';
                      const p1Won = match.winner?.id === match.player1?.id;
                      const p2Won = match.winner?.id === match.player2?.id;

                      return (
                        <div
                          key={match.id}
                          onClick={() => isCompleted && navigate(`/tournaments/${tournament.id}/matches/${match.id}`)}
                          className={`flex items-center gap-3 px-2 py-2 rounded-lg ${
                            isCompleted
                              ? 'cursor-pointer hover:bg-muted/70 active:bg-muted'
                              : realMatches.indexOf(match) % 2 !== 0 ? 'bg-muted/30' : 'hover:bg-muted/50'
                          } ${realMatches.indexOf(match) % 2 !== 0 && !isCompleted ? 'bg-muted/30' : ''}`}
                        >
                          {/* Match number */}
                          <span className="w-6 h-6 rounded bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">{match.match_number}</span>

                          {/* Players vertical */}
                          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className={`text-sm truncate ${isCompleted ? p1Won ? 'font-bold text-foreground' : 'text-muted-foreground' : 'text-foreground'}`}>
                                  {match.player1?.name}
                                </span>
                                {isCompleted && match.player1_average != null && (
                                  <span className="text-xs text-muted-foreground shrink-0">{Number(match.player1_average).toFixed(2)}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className={`text-sm truncate ${isCompleted ? p2Won ? 'font-bold text-foreground' : 'text-muted-foreground' : 'text-foreground'}`}>
                                  {match.player2?.name}
                                </span>
                                {isCompleted && match.player2_average != null && (
                                  <span className="text-xs text-muted-foreground shrink-0">{Number(match.player2_average).toFixed(2)}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Score box */}
                          {isCompleted ? (
                            <div className="shrink-0 bg-muted rounded-lg px-3 py-1 flex flex-col items-center gap-0.5 min-w-[2.5rem]">
                              <span className={`text-sm font-black leading-tight ${p1Won ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                                {match.player1_legs_won}
                              </span>
                              <span className={`text-sm font-black leading-tight ${p2Won ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                                {match.player2_legs_won}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground shrink-0">vs</span>
                          )}

                          {/* Status badge */}
                          {!isCompleted && (
                            <Badge className={`text-xs shrink-0 ${
                              match.status === 'in_progress' ? 'bg-blue-100 text-blue-700 border border-blue-600 dark:bg-blue-950 dark:text-blue-400'
                              : 'bg-muted text-muted-foreground border'
                            }`}>
                              {match.status === 'in_progress' ? 'Bezig' : 'Gepland'}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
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