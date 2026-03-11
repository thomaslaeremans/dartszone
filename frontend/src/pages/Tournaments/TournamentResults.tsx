import { useEffect, useState } from 'react';
import { tournamentAPI } from '@/services/tournamentService';
import { Trophy, Loader2, Target, Medal } from 'lucide-react';

interface PlayerStat {
  id: number;
  name: string;
  matches_played: number;
  matches_won: number;
  legs_won: number;
  legs_lost: number;
  average: number | null;
  highest_checkout: number;
  count_180: number;
  count_140plus: number;
}

interface TournamentResultsData {
  tournament_winner: { id: number; name: string } | null;
  total_matches: number;
  count_180: number;
  count_140plus: number;
  stats: PlayerStat[];
}

interface TournamentResultsProps {
  tournamentId: number;
}

export default function TournamentResults({ tournamentId }: TournamentResultsProps) {
  const [data, setData] = useState<TournamentResultsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tournamentAPI.getTournamentResults(tournamentId)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [tournamentId]);

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
    </div>
  );

  if (!data) return (
    <div className="py-12 text-center text-muted-foreground">Geen resultaten beschikbaar.</div>
  );

  const columns: { key: keyof PlayerStat; label: string; hint?: string }[] = [
    { key: 'matches_played', label: 'Gespeeld' },
    { key: 'matches_won',    label: 'Gewonnen' },
    { key: 'legs_won',       label: 'Legs W' },
    { key: 'legs_lost',      label: 'Legs V' },
    { key: 'average',        label: 'Gem.' },
    { key: 'count_180',      label: "180's" },
    { key: 'count_140plus',  label: "140+'s" },
    { key: 'highest_checkout', label: 'Best CO' },
  ];

  return (
    <div className="pt-4 space-y-5">

      {/* Overzichtskaarten */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border p-4 space-y-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-xs text-muted-foreground font-medium">Winnaar</span>
          </div>
          <p className="font-bold text-base truncate">{data.tournament_winner?.name ?? '—'}</p>
          <p className="text-xs text-muted-foreground">Tornooi winnaar</p>
        </div>
        <div className="rounded-xl border border-border p-4 space-y-1">
          <div className="flex items-center gap-2">
            <Medal className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-muted-foreground font-medium">Wedstrijden</span>
          </div>
          <p className="font-bold text-base">{data.total_matches}</p>
          <p className="text-xs text-muted-foreground">Gespeeld</p>
        </div>
        <div className="rounded-xl border border-border p-4 space-y-1">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-red-500" />
            <span className="text-xs text-muted-foreground font-medium">180's</span>
          </div>
          <p className="font-bold text-base">{data.count_180}</p>
          <p className="text-xs text-muted-foreground">Totaal bijgehouden</p>
        </div>
        <div className="rounded-xl border border-border p-4 space-y-1">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-orange-500" />
            <span className="text-xs text-muted-foreground font-medium">140+'s</span>
          </div>
          <p className="font-bold text-base">{data.count_140plus}</p>
          <p className="text-xs text-muted-foreground">Totaal bijgehouden</p>
        </div>
      </div>

      {/* Rangschikking tabel */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/40">
          <Medal className="w-4 h-4 text-amber-500" />
          <span className="font-semibold text-sm">Eindrangschikking</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                <th className="text-left px-4 py-2 text-xs text-muted-foreground font-medium w-8">#</th>
                <th className="text-left px-4 py-2 text-xs text-muted-foreground font-medium">Naam</th>
                {columns.map(c => (
                  <th key={c.key} className="text-center px-3 py-2 text-xs text-muted-foreground font-medium whitespace-nowrap">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.stats.map((player, index) => {
                const isWinner = data.tournament_winner?.id === player.id;
                return (
                  <tr
                    key={player.id}
                    className={`border-b border-border/50 last:border-0 ${
                      isWinner ? 'bg-amber-50 dark:bg-amber-950/20' : index % 2 === 0 ? '' : 'bg-muted/20'
                    }`}
                  >
                    <td className="px-4 py-3 text-center">
                      {isWinner ? (
                        <Trophy className="w-4 h-4 text-amber-500 mx-auto" />
                      ) : (
                        <span className="font-bold text-muted-foreground text-xs">{index + 1}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${isWinner ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                        {player.name}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">{player.matches_played}</td>
                    <td className="px-3 py-3 text-center font-semibold">{player.matches_won}</td>
                    <td className="px-3 py-3 text-center text-green-600 dark:text-green-400 font-medium">{player.legs_won}</td>
                    <td className="px-3 py-3 text-center text-muted-foreground">{player.legs_lost}</td>
                    <td className="px-3 py-3 text-center font-semibold">
                      {player.average != null ? Number(player.average).toFixed(2) : '—'}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {player.count_180 > 0 ? (
                        <span className="font-bold text-red-600 dark:text-red-400">{player.count_180}</span>
                      ) : <span className="text-muted-foreground">0</span>}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {player.count_140plus > 0 ? (
                        <span className="font-semibold text-orange-500">{player.count_140plus}</span>
                      ) : <span className="text-muted-foreground">0</span>}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {player.highest_checkout > 0 ? (
                        <span className="font-semibold text-primary">{player.highest_checkout}</span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}