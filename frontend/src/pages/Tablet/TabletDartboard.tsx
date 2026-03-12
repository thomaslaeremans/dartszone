import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useOrientation } from '@/hooks/useOrientation';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { GameSettings } from '@/types/GameSettings';
import { Loader2, ArrowLeft, Sun, Moon, Maximize, Minimize } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';

import PortraitView from '@/pages/QuickGame/PortraitView';
import LandscapeView from '@/pages/QuickGame/LandscapeView';

function calcMatchAverage(history: { player: number; score: number }[], playerIndex: number, checkoutDarts = 3): number {
  const throws = history.filter(h => h.player === playerIndex);
  if (throws.length === 0) return 0;
  const totalScored = throws.reduce((sum, h) => sum + h.score, 0);
  const lastThrow = history[history.length - 1];
  const playerWon = lastThrow?.player === playerIndex;
  const regularThrows = playerWon ? throws.length - 1 : throws.length;
  const darts = regularThrows * 3 + (playerWon ? checkoutDarts : 0);
  if (darts === 0) return 0;
  return parseFloat(((totalScored / darts) * 3).toFixed(2));
}

function storageKey(matchId: string | number) {
  return `tablet_match_state_${matchId}`;
}

interface PersistedState {
  gameStarted: boolean;
  scores: number[];
  currentPlayer: number;
  legStarter: number;
  history: { player: number; score: number }[];
  legsWon: number[];
  legsHistory: { player: number; score: number }[][];
  matchHistory: { player: number; score: number }[];
}

export default function TabletDartboard() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const orientation = useOrientation();
  const { theme, setTheme } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const [match, setMatch] = useState<TabletMatch | null>(location.state?.match ?? null);
  const [loading, setLoading] = useState(!location.state?.match);
  const [isSaving, setIsSaving] = useState(false);

  // Laad opgeslagen state
  const savedState: PersistedState | null = (() => {
    if (!id) return null;
    try {
      const raw = localStorage.getItem(storageKey(id));
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  })();

  const [gameStarted, setGameStarted] = useState<boolean>(() => {
    if (savedState) return savedState.gameStarted;
    return location.state?.match?.status === 'in_progress' || location.state?.match?.status === 'completed';
  });

  const [scores, setScores] = useState<number[]>(savedState?.scores ?? []);
  const [currentPlayer, setCurrentPlayer] = useState<number>(savedState?.currentPlayer ?? 0);
  const [legStarter, setLegStarter] = useState<number>(savedState?.legStarter ?? 0);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<{ player: number; score: number }[]>(savedState?.history ?? []);
  const [legsWon, setLegsWon] = useState<number[]>(savedState?.legsWon ?? [0, 0]);
  const [legsHistory, setLegsHistory] = useState<{ player: number; score: number }[][]>(savedState?.legsHistory ?? []);
  const [matchHistory, setMatchHistory] = useState<{ player: number; score: number }[]>(savedState?.matchHistory ?? []);

  // Automatisch persisteren zodra één van de state-waarden verandert
  useEffect(() => {
    if (!id || !gameStarted) return;
    try {
      const state: PersistedState = {
        gameStarted,
        scores,
        currentPlayer,
        legStarter,
        history,
        legsWon,
        legsHistory,
        matchHistory,
      };
      localStorage.setItem(storageKey(id), JSON.stringify(state));
    } catch {}
  }, [id, gameStarted, scores, currentPlayer, legStarter, history, legsWon, legsHistory, matchHistory]);

  useEffect(() => {
    if (match) return;
    tabletService.getBlock()
      .then(data => {
        const found = data.matches.find(m => m.id === Number(id));
        if (found) {
          setMatch(found);
          if (found.status === 'in_progress' || found.status === 'completed') {
            setGameStarted(true);
          }
        } else navigate('/tablet/block');
      })
      .catch(() => navigate('/tablet/block'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!match) return;
    // Enkel initialiseren als er geen opgeslagen state is
    if (!savedState) {
      setLegsWon([match.player1_legs_won ?? 0, match.player2_legs_won ?? 0]);
      setScores([match.start_score ?? 501, match.start_score ?? 501]);
    }
    setLoading(false);
  }, [match]);

  const handleMatchFinished = useCallback(async ({ winner, legsWon: finalLegsWon, matchHistory: finalMatchHistory, legsHistory: finalLegsHistory, checkoutDarts }: {
    winner: string;
    legsWon: number[];
    matchHistory: { player: number; score: number }[];
    legsHistory: { player: number; score: number }[][];
    checkoutDarts: number;
  }) => {
    if (!match) return;
    setIsSaving(true);

    const p1Avg = calcMatchAverage(finalMatchHistory, 0, checkoutDarts);
    const p2Avg = calcMatchAverage(finalMatchHistory, 1, checkoutDarts);

    try {
      await tabletService.updateScore(
        match.id,
        finalLegsWon[0],
        finalLegsWon[1],
        match.match_type,
        p1Avg,
        p2Avg,
        { history: finalMatchHistory, legs_history: finalLegsHistory, checkout_darts: checkoutDarts },
      );
    } catch (e: any) {
      const msg = e?.response?.data?.message ?? e?.message ?? 'Onbekende fout';
      const detail = e?.response?.data?.error ?? '';
      const status = e?.response?.status ?? '?';
      alert(`❌ updateScore mislukt (${status}): ${msg}\n\n${detail}\n\nmatch.id=${match.id}, match_type=${match.match_type}, legs=${finalLegsWon}`);
      setIsSaving(false);
      return;
    }

    // Match afgelopen — opgeslagen state verwijderen
    if (id) localStorage.removeItem(storageKey(id));

    const settings: GameSettings = {
      mode: 'x01',
      startScore: String(match.start_score ?? 501),
      bestOf: String(match.legs),
      players: [match.player1?.name ?? 'Speler 1', match.player2?.name ?? 'Speler 2'],
    };

    navigate('/tablet/endgame', {
      state: {
        winner,
        settings,
        legsWon: finalLegsWon,
        history: finalMatchHistory,
        legsHistory: finalLegsHistory,
        checkoutDarts,
        matchId: match.id,
        player1Id: match.player1?.id ?? null,
        player2Id: match.player2?.id ?? null,
      }
    });
  }, [match, navigate, id]);

  if (loading || !match) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  const settings: GameSettings = {
    mode: 'x01',
    startScore: String(match.start_score ?? 501),
    bestOf: String(match.legs),
    players: [
      match.player1?.name ?? 'Speler 1',
      match.player2?.name ?? 'Speler 2',
    ],
  };

  if (!gameStarted) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: 'radial-gradient(ellipse at 60% 40%, #f0f0f0 0%, #e2e2e2 100%)' }}>
        <div className="relative flex items-center px-6 py-4">
          <button
            onClick={() => navigate('/tablet/block')}
            className="p-2 rounded-lg hover:bg-black/10 text-gray-500 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-sm p-8" style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10)' }}>
            <div className="flex items-center justify-center gap-4 mb-6">
              <span className="text-2xl font-black text-gray-900 flex-1 text-right truncate">{settings.players[0]}</span>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest shrink-0">vs</span>
              <span className="text-2xl font-black text-gray-900 flex-1 text-left truncate">{settings.players[1]}</span>
            </div>

            <div className="flex justify-center gap-4 mb-8">
              <span className="text-xs text-gray-400 font-medium bg-gray-100 rounded-full px-3 py-1">Best of {settings.bestOf}</span>
              <span className="text-xs text-gray-400 font-medium bg-gray-100 rounded-full px-3 py-1">{settings.startScore} punten</span>
            </div>

            <div className="border-t border-gray-100 mb-6" />

            <p className="text-center text-sm font-semibold text-gray-600 mb-4">Bull winner:</p>
            <div className="flex flex-col gap-3">
              {settings.players.map((player, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentPlayer(i);
                    setLegStarter(i);
                    setGameStarted(true);
                    tabletService.startMatch(match.id, match.match_type).catch(() => {});
                  }}
                  className="w-full py-4 rounded-2xl font-bold text-base transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg, #e53e3e, #c53030)', color: 'white', boxShadow: '0 4px 14px rgba(197,48,48,0.35)' }}
                >
                  {player}
                </button>
              ))}
            </div>

            <p className="text-center text-xs text-gray-400 mt-6">
              Kies wie het bull-gooien heeft gewonnen om de match te starten.
            </p>
          </div>
        </div>

        <div className="py-4 text-center">
          <p className="text-xs text-gray-400">© 2024 DartsZone. Precision and sportsmanship.</p>
        </div>
      </div>
    );
  }

  const sharedProps = {
    settings,
    scores,
    currentPlayer,
    legStarter,
    setLegStarter,
    input,
    setInput,
    setScores,
    setCurrentPlayer,
    history,
    setHistory,
    legsWon,
    setLegsWon,
    fullscreen: false,
    initialLegsHistory: legsHistory,
    initialMatchHistory: matchHistory,
    onStateChange: (newLegsHistory: any[][], newMatchHistory: any[]) => {
      setLegsHistory(newLegsHistory);
      setMatchHistory(newMatchHistory);
    },
    onMatchFinished: handleMatchFinished,
  };

  return (
    <div className="flex flex-col w-full" style={{ height: '100dvh' }}>
      {/* HEADER */}
      <header className="shrink-0 h-12 px-4 flex items-center justify-end gap-2 border-b border-border bg-background/80 backdrop-blur">
        <Button variant="outline" size="icon" onClick={toggleTheme}>
          {theme === 'dark'
            ? <Sun className="h-[1.2rem] w-[1.2rem]" />
            : <Moon className="h-[1.2rem] w-[1.2rem]" />
          }
        </Button>
        <Button variant="outline" size="icon" onClick={toggleFullscreen}>
          {isFullscreen
            ? <Minimize className="h-[1.2rem] w-[1.2rem]" />
            : <Maximize className="h-[1.2rem] w-[1.2rem]" />
          }
        </Button>
      </header>

      {/* GAME */}
      <div className="flex-1 relative overflow-hidden">
        {orientation === 'portrait' ? (
          <PortraitView {...sharedProps} />
        ) : (
          <LandscapeView {...sharedProps} />
        )}
        {isSaving && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center z-50 gap-3">
            <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
            <span className="text-white font-bold text-lg">Opslaan...</span>
          </div>
        )}
      </div>
    </div>
  );
}