import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { Trophy, ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';
import logo from '@/assets/Logo.png';

export default function TabletEndGame() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    winner,
    settings,
    legsWon,
    history,
    legsHistory,
    checkoutDarts,
    matchId,
    player1Id,
    player2Id,
  } = location.state || {};

  const [nextMatch, setNextMatch] = useState<TabletMatch | null>(null);
  const [loadingNext, setLoadingNext] = useState(true);
  const [tournamentAverages, setTournamentAverages] = useState<Record<number, number>>({});

  // Zoek de volgende geplande match op dit blok + haal toernooi-gemiddelden op
  useEffect(() => {
    Promise.all([
      tabletService.getBlock(),
      tabletService.getTournamentAverages().catch(() => ({})),
    ]).then(([data, avgs]) => {
      const next = data.matches.find(
        m => m.status === 'scheduled' && m.player1 && m.player2 && m.id !== matchId
      ) ?? null;
      setNextMatch(next);
      setTournamentAverages(avgs);
    }).catch(() => { }).finally(() => setLoadingNext(false));
  }, [matchId]);

  if (!winner) {
    navigate('/tablet/block');
    return null;
  }

  const safeHistory = Array.isArray(history) ? history : [];
  const safeLegsHistory = Array.isArray(legsHistory) ? legsHistory : [];

  // ── Statistiek functies (identiek aan EndGame.tsx) ─────────────
  function getDartsThrown(playerIndex: number) {
    if (safeLegsHistory.length === 0) return 0;

    let totalDarts = 0;

    safeLegsHistory.forEach((leg: any[], legIndex: number) => {
      const isLastLeg = legIndex === safeLegsHistory.length - 1;
      const throws = leg.filter((t: any) => t.player === playerIndex);
      if (throws.length === 0) return;

      const lastThrow = leg[leg.length - 1];
      const playerWon = lastThrow?.player === playerIndex;
      const legDarts = isLastLeg && playerWon
        ? (throws.length - 1) * 3 + (checkoutDarts ?? 3)
        : throws.length * 3;

      totalDarts += legDarts;
    });

    return totalDarts;
  }

  function getMatchAverage(playerIndex: number) {
    if (safeLegsHistory.length === 0) return '0.00';

    let totalScored = 0;
    let totalDarts = 0;

    safeLegsHistory.forEach((leg: any[], legIndex: number) => {
      const isLastLeg = legIndex === safeLegsHistory.length - 1;
      const throws = leg.filter((t: any) => t.player === playerIndex);
      if (throws.length === 0) return;

      const legScored = throws.reduce((sum: number, t: any) => sum + t.score, 0);
      const lastThrow = leg[leg.length - 1];
      const playerWon = lastThrow?.player === playerIndex;
      const legDarts = isLastLeg && playerWon
        ? (throws.length - 1) * 3 + (checkoutDarts ?? 3)
        : throws.length * 3;

      totalScored += legScored;
      totalDarts += legDarts;
    });

    if (totalDarts === 0) return '0.00';
    return ((totalScored / totalDarts) * 3).toFixed(2);
  }

  function getFirst9(playerIndex: number) {
    const playerThrows = safeHistory
      .filter((h: any) => h.player === playerIndex)
      .slice(0, 3);
    const firstThree = playerThrows.reduce((sum: number, h: any) => sum + h.score, 0);
    const darts = playerThrows.length * 3;
    if (darts === 0) return '0.00';
    return ((firstThree / darts) * 3).toFixed(2);
  }

  function get180s(playerIndex: number) {
    return safeHistory.filter((h: any) => h.player === playerIndex && h.score === 180).length;
  }

  function get140s(playerIndex: number) {
    return safeHistory.filter((h: any) => h.player === playerIndex && h.score >= 140 && h.score < 180).length;
  }

  function getHighestCheckout(playerIndex: number) {
    let highest = 0;
    for (const leg of safeLegsHistory) {
      if (!Array.isArray(leg) || leg.length === 0) continue;
      const last = leg[leg.length - 1];
      if (last?.player === playerIndex && last?.score > highest) highest = last.score;
    }
    return highest || '–';
  }

  function getLegAverage(leg: any[], playerIndex: number, isLastLeg: boolean) {
    const throws = leg.filter((t: any) => t.player === playerIndex);
    if (throws.length === 0) return '0.00';
    const totalScored = throws.reduce((sum: number, t: any) => sum + t.score, 0);
    const lastThrow = leg[leg.length - 1];
    const playerWon = lastThrow?.player === playerIndex;
    const darts = isLastLeg && playerWon
      ? (throws.length - 1) * 3 + (checkoutDarts ?? 3)
      : throws.length * 3;
    if (darts === 0) return '0.00';
    return ((totalScored / darts) * 3).toFixed(2);
  }

  const handleNextGame = () => {
    if (nextMatch) {
      navigate(`/tablet/dartboard/${nextMatch.id}`, { state: { match: nextMatch } });
    } else {
      navigate('/tablet/block');
    }
  };

  const p1 = settings?.players?.[0] ?? 'Speler 1';
  const p2 = settings?.players?.[1] ?? 'Speler 2';

  const p1TournAvg = player1Id && tournamentAverages[player1Id] != null
    ? tournamentAverages[player1Id].toFixed(2)
    : null;
  const p2TournAvg = player2Id && tournamentAverages[player2Id] != null
    ? tournamentAverages[player2Id].toFixed(2)
    : null;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'radial-gradient(ellipse at 60% 40%, #f0f0f0 0%, #e2e2e2 100%)' }}>

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4">
        <img src={logo} alt="DartsZone Logo" className="h-12" />
        <button
          onClick={() => navigate('/tablet/block')}
          className="p-2 rounded-xl hover:bg-black/10 text-gray-500 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Winnaar banner */}
      <div className="px-6 pb-5 text-center">
        <div className="inline-flex items-center gap-2 bg-white rounded-2xl px-5 py-3 mb-2" style={{ boxShadow: '0 4px 20px rgba(220,38,38,0.12)' }}>
          <Trophy className="w-5 h-5 text-red-500" />
          <span className="text-red-600 font-black text-lg">{winner} wint!</span>
        </div>
        <div className="flex items-center justify-center gap-3 mt-1">
          <span className="bg-white/70 text-gray-600 text-sm font-semibold rounded-full px-3 py-1">{settings?.startScore}</span>
          <span className="bg-white/70 text-gray-600 text-sm font-semibold rounded-full px-3 py-1">Best of {settings?.bestOf}</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-4 pb-6 space-y-4 max-w-2xl mx-auto w-full">

        {/* Statistieken overzicht */}
        <div className="bg-white rounded-3xl overflow-hidden" style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
          {/* Spelersnamen header */}
          <div className="grid grid-cols-3 text-center px-4 py-4 border-b border-gray-100">
            <p className={`font-black text-base truncate ${winner === p1 ? 'text-red-600' : 'text-gray-700'}`}>{p1}</p>
            <p className="text-gray-300 text-sm self-center font-medium">vs</p>
            <p className={`font-black text-base truncate ${winner === p2 ? 'text-red-600' : 'text-gray-700'}`}>{p2}</p>
          </div>

          {/* Stat rijen */}
          {[
            { label: 'Legs', p1: legsWon?.[0], p2: legsWon?.[1], highlight: true },
            { label: 'Gemiddelde', p1: getMatchAverage(0), p2: getMatchAverage(1) },
            ...(p1TournAvg || p2TournAvg ? [{ label: 'Tornooi gem.', p1: p1TournAvg ?? '—', p2: p2TournAvg ?? '—' }] : []),
            { label: 'Eerste 9', p1: getFirst9(0), p2: getFirst9(1) },
            { label: "180's", p1: get180s(0), p2: get180s(1) },
            { label: "140's", p1: get140s(0), p2: get140s(1) },
            { label: 'Darts', p1: getDartsThrown(0), p2: getDartsThrown(1) },
            { label: 'Checkout', p1: getHighestCheckout(0), p2: getHighestCheckout(1) },
          ].map(({ label, p1: v1, p2: v2, highlight }) => (
            <div key={label} className={`grid grid-cols-3 text-center px-4 py-3 border-b border-gray-50 last:border-0 ${highlight ? 'bg-gray-50/80' : ''}`}>
              <span className={`font-black text-lg ${highlight ? 'text-gray-900' : 'font-semibold text-gray-800 text-base'}`}>{v1}</span>
              <span className="text-gray-400 text-xs self-center font-medium">{label}</span>
              <span className={`font-black text-lg ${highlight ? 'text-gray-900' : 'font-semibold text-gray-800 text-base'}`}>{v2}</span>
            </div>
          ))}
        </div>

        {/* Legs detail */}
        {safeLegsHistory.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-gray-400 text-xs font-bold uppercase tracking-wider px-1">Legs</h2>
            {safeLegsHistory.map((leg: any[], legIndex: number) => {
              const isLastLeg = legIndex === safeLegsHistory.length - 1;
              const legWinnerEntry = leg[leg.length - 1];
              const legWinnerName = settings?.players?.[legWinnerEntry?.player] ?? '?';
              const p1Avg = getLegAverage(leg, 0, isLastLeg);
              const p2Avg = getLegAverage(leg, 1, isLastLeg);

              return (
                <div key={legIndex} className="bg-white rounded-2xl overflow-hidden" style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                  {/* Leg header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <span className="font-black text-gray-900 text-sm">Leg {legIndex + 1}</span>
                    <span className="text-xs bg-red-50 text-red-600 font-bold px-3 py-1 rounded-full">
                      {legWinnerName} wint
                    </span>
                  </div>

                  {/* Gemiddelden */}
                  <div className="grid grid-cols-3 text-center px-4 py-2.5 border-b border-gray-50 bg-gray-50/60">
                    <span className="text-red-500 font-bold text-sm">{p1Avg}</span>
                    <span className="text-gray-300 text-xs self-center">Gem.</span>
                    <span className="text-red-500 font-bold text-sm">{p2Avg}</span>
                  </div>

                  {/* Worpen */}
                  {Array.from({ length: Math.ceil(leg.length / 2) })
                    .map((_, roundIndex) => {
                      const p1Entry = leg[roundIndex * 2];
                      const p2Entry = leg[roundIndex * 2 + 1];

                      let p1Score = Number(settings?.startScore ?? 501);
                      let p2Score = Number(settings?.startScore ?? 501);

                      for (let i = 0; i <= roundIndex * 2 + 1; i++) {
                        const h = leg[i];
                        if (!h) break;
                        if (h.player === 0) p1Score -= h.score;
                        if (h.player === 1) p2Score -= h.score;
                      }

                      return (
                        <div key={roundIndex} className="grid grid-cols-5 text-sm items-center px-4 py-2 border-b border-gray-50 last:border-0">
                          <span className="text-center font-bold text-gray-800">{p1Entry?.score ?? '–'}</span>
                          <span className="text-center text-gray-400 text-xs">{p1Entry ? p1Score : ''}</span>
                          <span className="text-center text-gray-300 text-xs">{(roundIndex + 1) * 3}</span>
                          <span className="text-center text-gray-400 text-xs">{p2Entry ? p2Score : ''}</span>
                          <span className="text-center font-bold text-gray-800">{p2Entry?.score ?? ''}</span>
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </div>
        )}

        {/* Volgende wedstrijd / terug knop */}
        <div className="pt-1 pb-2">
          {loadingNext ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <button
              onClick={handleNextGame}
              className="w-full text-white font-bold text-lg rounded-3xl py-5 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', boxShadow: '0 6px 24px rgba(220,38,38,0.35)' }}
            >
              {nextMatch ? (
                <div className="flex flex-col items-center gap-1 w-full">
                  <span className="text-lg font-black">Volgende wedstrijd</span>
                  <div className="flex items-center gap-3 text-red-100 text-sm font-normal">
                    <span className="flex items-center gap-1.5">
                      {nextMatch.player1?.name}

                    </span>
                    <span className="text-red-200">vs</span>
                    <span className="flex items-center gap-1.5">
                      {nextMatch.player2?.name}


                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              ) : (
                <>
                  <ArrowLeft className="w-5 h-5" />
                  Terug naar overzicht
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}