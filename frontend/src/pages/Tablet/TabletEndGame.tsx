import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { Trophy, ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';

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
  } = location.state || {};

  const [nextMatch, setNextMatch] = useState<TabletMatch | null>(null);
  const [loadingNext, setLoadingNext] = useState(true);

  // Zoek de volgende geplande match op dit blok
  useEffect(() => {
    tabletService.getBlock()
      .then(data => {
        const next = data.matches.find(
          m => m.status === 'scheduled' && m.player1 && m.player2 && m.id !== matchId
        ) ?? null;
        setNextMatch(next);
      })
      .catch(() => {})
      .finally(() => setLoadingNext(false));
  }, [matchId]);

  if (!winner) {
    navigate('/tablet/block');
    return null;
  }

  const safeHistory = Array.isArray(history) ? history : [];
  const safeLegsHistory = Array.isArray(legsHistory) ? legsHistory : [];

  // ── Statistiek functies (identiek aan EndGame.tsx) ─────────────
  function getDartsThrown(playerIndex: number) {
    const throws = safeHistory.filter((h: any) => h.player === playerIndex);
    if (throws.length === 0) return 0;
    const lastThrow = safeHistory[safeHistory.length - 1];
    const playerWon = lastThrow?.player === playerIndex;
    const regularThrows = playerWon ? throws.length - 1 : throws.length;
    const checkoutDartsCount = playerWon ? (checkoutDarts ?? 3) : 0;
    return regularThrows * 3 + checkoutDartsCount;
  }

  function getMatchAverage(playerIndex: number) {
    const totalScored = safeHistory
      .filter((h: any) => h.player === playerIndex)
      .reduce((sum: number, h: any) => sum + h.score, 0);
    const darts = getDartsThrown(playerIndex);
    if (darts === 0) return '0.00';
    return ((totalScored / darts) * 3).toFixed(2);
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

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-4 flex items-center gap-3 sticky top-0 z-10">
        <button
          onClick={() => navigate('/tablet/block')}
          className="p-2 -ml-1 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-lg leading-tight">Wedstrijd afgerond</h1>
          <p className="text-gray-400 text-sm">{p1} vs {p2}</p>
        </div>
        <div className="bg-yellow-500/20 border border-yellow-500/40 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-yellow-400" />
          <span className="text-yellow-300 font-bold text-sm">{winner}</span>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-2xl mx-auto pb-8">

        {/* Score + instellingen banner */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm font-bold">
            {settings?.startScore}
          </span>
          <span className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm font-bold">
            BO{settings?.bestOf}
          </span>
        </div>

        {/* Statistieken overzicht */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          {/* Spelersnamen */}
          <div className="grid grid-cols-3 text-center px-4 py-3 border-b border-gray-800">
            <p className={`font-bold text-sm truncate ${winner === p1 ? 'text-green-400' : 'text-gray-300'}`}>{p1}</p>
            <p className="text-gray-600 text-xs self-center">vs</p>
            <p className={`font-bold text-sm truncate ${winner === p2 ? 'text-green-400' : 'text-gray-300'}`}>{p2}</p>
          </div>

          {/* Stat rijen */}
          {[
            { label: 'Legs', p1: legsWon?.[0], p2: legsWon?.[1] },
            { label: 'Gemiddelde', p1: getMatchAverage(0), p2: getMatchAverage(1) },
            { label: 'Eerste 9', p1: getFirst9(0), p2: getFirst9(1) },
            { label: "180's", p1: get180s(0), p2: get180s(1) },
            { label: "140's", p1: get140s(0), p2: get140s(1) },
            { label: 'Darts', p1: getDartsThrown(0), p2: getDartsThrown(1) },
            { label: 'Checkout', p1: getHighestCheckout(0), p2: getHighestCheckout(1) },
          ].map(({ label, p1: v1, p2: v2 }) => (
            <div key={label} className="grid grid-cols-3 text-center px-4 py-2.5 border-b border-gray-800/50 last:border-0">
              <span className="font-semibold text-white">{v1}</span>
              <span className="text-gray-500 text-xs self-center">{label}</span>
              <span className="font-semibold text-white">{v2}</span>
            </div>
          ))}
        </div>

        {/* Legs detail */}
        {safeLegsHistory.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Legs</h2>
            {safeLegsHistory.map((leg: any[], legIndex: number) => {
              const isLastLeg = legIndex === safeLegsHistory.length - 1;
              const legWinnerEntry = leg[leg.length - 1];
              const legWinnerName = settings?.players?.[legWinnerEntry?.player] ?? '?';
              const p1Avg = getLegAverage(leg, 0, isLastLeg);
              const p2Avg = getLegAverage(leg, 1, isLastLeg);

              return (
                <div key={legIndex} className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                  {/* Leg header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-800/50">
                    <span className="font-bold text-sm">Leg {legIndex + 1}</span>
                    <span className="text-xs bg-green-900/50 text-green-300 px-2 py-1 rounded-full">
                      {legWinnerName} wint
                    </span>
                  </div>

                  {/* Gemiddelden */}
                  <div className="grid grid-cols-3 text-center px-4 py-2 border-b border-gray-800/50 bg-gray-800/20">
                    <span className="text-blue-400 font-semibold text-sm">{p1Avg}</span>
                    <span className="text-gray-600 text-xs self-center">Gem.</span>
                    <span className="text-blue-400 font-semibold text-sm">{p2Avg}</span>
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
                        <div key={roundIndex} className="grid grid-cols-5 text-sm items-center px-4 py-1.5 border-b border-gray-800/30 last:border-0">
                          <span className="text-center font-semibold">{p1Entry?.score ?? '–'}</span>
                          <span className="text-center text-gray-500 text-xs">{p1Entry ? p1Score : ''}</span>
                          <span className="text-center text-gray-600 text-xs">{(roundIndex + 1) * 3}</span>
                          <span className="text-center text-gray-500 text-xs">{p2Entry ? p2Score : ''}</span>
                          <span className="text-center font-semibold">{p2Entry?.score ?? ''}</span>
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </div>
        )}

        {/* Volgende wedstrijd / terug knop */}
        <div className="pt-2">
          {loadingNext ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
            </div>
          ) : (
            <button
              onClick={handleNextGame}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg rounded-2xl py-5 transition-colors flex items-center justify-center gap-2"
            >
              {nextMatch ? (
                <>
                  <span>Volgende wedstrijd</span>
                  <div className="flex items-center gap-1 text-blue-200 text-sm font-normal ml-1">
                    {nextMatch.player1?.name} vs {nextMatch.player2?.name}
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </>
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