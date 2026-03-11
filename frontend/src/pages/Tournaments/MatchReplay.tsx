import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import { ArrowLeft, Trophy, Loader2 } from 'lucide-react';

interface MatchDetail {
  id: number;
  match_type: 'group' | 'knockout';
  status: string;
  player1: { id: number; name: string } | null;
  player2: { id: number; name: string } | null;
  winner: { id: number; name: string } | null;
  player1_legs_won: number;
  player2_legs_won: number;
  player1_average: number | null;
  player2_average: number | null;
  legs: number;
  start_score: number;
  match_data: {
    history: { player: number; score: number }[];
    legs_history: { player: number; score: number }[][];
    checkout_darts: number;
  } | null;
}

export default function MatchReplay() {
  const { tournamentId, matchId } = useParams<{ tournamentId: string; matchId: string }>();
  const navigate = useNavigate();
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!tournamentId || !matchId) return;
    tournamentAPI.getMatchDetail(Number(tournamentId), Number(matchId))
      .then(setMatch)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [tournamentId, matchId]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
    </div>
  );

  if (error || !match || !match.match_data) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center">
      <Trophy className="w-12 h-12 text-muted-foreground" />
      <p className="text-muted-foreground">Geen wedstrijddata beschikbaar voor deze match.</p>
      <button onClick={() => navigate(-1)} className="text-sm text-primary underline">Terug</button>
    </div>
  );

  const { history, legs_history, checkout_darts } = match.match_data;
  const p1 = match.player1?.name ?? 'Speler 1';
  const p2 = match.player2?.name ?? 'Speler 2';
  const winner = match.winner?.name ?? '—';
  const checkoutDarts = checkout_darts ?? 3;
  const startScore = match.start_score ?? 501;

  function getLegAverage(leg: { player: number; score: number }[], playerIndex: number, isLastLeg: boolean) {
    const throws = leg.filter(t => t.player === playerIndex);
    if (throws.length === 0) return '0.00';
    const totalScored = throws.reduce((sum, t) => sum + t.score, 0);
    const lastThrow = leg[leg.length - 1];
    const playerWon = lastThrow?.player === playerIndex;
    const darts = isLastLeg && playerWon
      ? (throws.length - 1) * 3 + checkoutDarts
      : throws.length * 3;
    if (darts === 0) return '0.00';
    return ((totalScored / darts) * 3).toFixed(2);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-lg leading-tight truncate">{p1} vs {p2}</h1>
          <p className="text-sm text-muted-foreground">{startScore} · Best of {match.legs}</p>
        </div>
        <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-1.5">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span className="text-amber-700 dark:text-amber-400 font-bold text-sm">{winner}</span>
        </div>
      </div>

      {/* Stats overzicht */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="grid grid-cols-3 text-center px-4 py-3 border-b border-border bg-muted/40">
          <p className={`font-bold text-sm truncate ${match.winner?.id === match.player1?.id ? 'text-green-600 dark:text-green-400' : 'text-foreground'}`}>{p1}</p>
          <p className="text-muted-foreground text-xs self-center">vs</p>
          <p className={`font-bold text-sm truncate ${match.winner?.id === match.player2?.id ? 'text-green-600 dark:text-green-400' : 'text-foreground'}`}>{p2}</p>
        </div>

        {[
          { label: 'Legs', v1: match.player1_legs_won, v2: match.player2_legs_won },
          { label: 'Gemiddelde', v1: match.player1_average != null ? Number(match.player1_average).toFixed(2) : '—', v2: match.player2_average != null ? Number(match.player2_average).toFixed(2) : '—' },
          { label: 'Darts', v1: calcDarts(history, legs_history, 0, checkoutDarts), v2: calcDarts(history, legs_history, 1, checkoutDarts) },
          { label: "180's", v1: history.filter(h => h.player === 0 && h.score === 180).length, v2: history.filter(h => h.player === 1 && h.score === 180).length },
          { label: "140+'s", v1: history.filter(h => h.player === 0 && h.score >= 140 && h.score < 180).length, v2: history.filter(h => h.player === 1 && h.score >= 140 && h.score < 180).length },
          { label: 'Checkout', v1: getHighestCheckout(legs_history, 0), v2: getHighestCheckout(legs_history, 1) },
        ].map(({ label, v1, v2 }) => (
          <div key={label} className="grid grid-cols-3 text-center px-4 py-2.5 border-b border-border/50 last:border-0">
            <span className="font-semibold text-sm">{v1}</span>
            <span className="text-muted-foreground text-xs self-center">{label}</span>
            <span className="font-semibold text-sm">{v2}</span>
          </div>
        ))}
      </div>

      {/* Legs detail */}
      {legs_history.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Legs</h2>
          {legs_history.map((leg, legIndex) => {
            const isLastLeg = legIndex === legs_history.length - 1;
            const legWinnerEntry = leg[leg.length - 1];
            const legWinnerName = legWinnerEntry?.player === 0 ? p1 : p2;
            const p1Avg = getLegAverage(leg, 0, isLastLeg);
            const p2Avg = getLegAverage(leg, 1, isLastLeg);

            return (
              <div key={legIndex} className="rounded-xl border border-border overflow-hidden">
                {/* Leg header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
                  <span className="font-bold text-sm">Leg {legIndex + 1}</span>
                  <span className="text-xs bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 font-semibold px-2 py-1 rounded-full">
                    {legWinnerName} wint
                  </span>
                </div>

                {/* Gemiddelden */}
                <div className="grid grid-cols-3 text-center px-4 py-2 border-b border-border/50 bg-muted/20">
                  <span className="text-primary font-semibold text-sm">{p1Avg}</span>
                  <span className="text-muted-foreground text-xs self-center">Gem.</span>
                  <span className="text-primary font-semibold text-sm">{p2Avg}</span>
                </div>

                {/* Worpen */}
                {(() => {
                  // Groepeer worpen per beurt: elke speler gooit één keer per ronde
                  // Maar de startvolgorde wisselt per leg, dus we groeperen op basis van player changes
                  const visits: { player: number; score: number }[][] = [];
                  let currentVisit: { player: number; score: number }[] = [];
                  let currentPlayer = leg[0]?.player ?? 0;
                  for (const entry of leg) {
                    if (entry.player !== currentPlayer && currentVisit.length > 0) {
                      visits.push(currentVisit);
                      currentVisit = [];
                      currentPlayer = entry.player;
                    }
                    currentVisit.push(entry);
                  }
                  if (currentVisit.length > 0) visits.push(currentVisit);

                  // Bereken resterende scores per speler
                  const remaining = [startScore, startScore];
                  const visitedScores: { player: number; score: number; remaining: number }[] = [];
                  for (const entry of leg) {
                    remaining[entry.player] -= entry.score;
                    visitedScores.push({ player: entry.player, score: entry.score, remaining: remaining[entry.player] });
                  }

                  // Combineer per ronde: p1 visit + p2 visit
                  const p1Visits: typeof visitedScores = [];
                  const p2Visits: typeof visitedScores = [];
                  for (const vs of visitedScores) {
                    if (vs.player === 0) p1Visits.push(vs);
                    else p2Visits.push(vs);
                  }

                  const maxRounds = Math.max(p1Visits.length, p2Visits.length);
                  return Array.from({ length: maxRounds }).map((_, i) => {
                    const p1v = p1Visits[i];
                    const p2v = p2Visits[i];
                    const p1Dart = p1v ? `${(i + 1) * 3}` : '';
                    const p2Dart = p2v ? `${(i + 1) * 3}` : '';
                    const dartLabel = p1Dart || p2Dart;
                    return (
                      <div key={i} className="grid grid-cols-5 text-sm items-center px-4 py-1.5 border-b border-border/30 last:border-0">
                        <span className="text-center font-semibold">{p1v?.score ?? ''}</span>
                        <span className="text-center text-muted-foreground text-xs">{p1v ? p1v.remaining : ''}</span>
                        <span className="text-center text-muted-foreground text-xs">{dartLabel}</span>
                        <span className="text-center text-muted-foreground text-xs">{p2v ? p2v.remaining : ''}</span>
                        <span className="text-center font-semibold">{p2v?.score ?? ''}</span>
                      </div>
                    );
                  });
                })()}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function calcDarts(
  history: { player: number; score: number }[],
  legsHistory: { player: number; score: number }[][],
  playerIndex: number,
  checkoutDarts: number
): number {
  let total = 0;
  legsHistory.forEach((leg, legIndex) => {
    const isLast = legIndex === legsHistory.length - 1;
    const throws = leg.filter(t => t.player === playerIndex);
    if (throws.length === 0) return;
    const lastThrow = leg[leg.length - 1];
    const won = lastThrow?.player === playerIndex;
    total += isLast && won ? (throws.length - 1) * 3 + checkoutDarts : throws.length * 3;
  });
  return total;
}

function getHighestCheckout(
  legsHistory: { player: number; score: number }[][],
  playerIndex: number
): number | string {
  let highest = 0;
  for (const leg of legsHistory) {
    if (leg.length === 0) continue;
    const last = leg[leg.length - 1];
    if (last?.player === playerIndex && last.score > highest) highest = last.score;
  }
  return highest || '–';
}