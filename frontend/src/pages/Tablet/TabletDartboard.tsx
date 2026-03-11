import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useOrientation } from '@/hooks/useOrientation';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { GameSettings } from '@/types/GameSettings';
import { Loader2, ArrowLeft } from 'lucide-react';

import PortraitView from '@/pages/QuickGame/PortraitView';
import LandscapeView from '@/pages/QuickGame/LandscapeView';

export default function TabletDartboard() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const orientation = useOrientation();

  const [match, setMatch] = useState<TabletMatch | null>(location.state?.match ?? null);
  const [loading, setLoading] = useState(!location.state?.match);
  const [gameStarted, setGameStarted] = useState(false);

  // Game state
  const [scores, setScores] = useState<number[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [legStarter, setLegStarter] = useState(0);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<{ player: number; score: number }[]>([]);
  const [legsWon, setLegsWon] = useState<number[]>([0, 0]);
  const legsHistoryRef = useRef<any[][]>([]);

  // Vang elke afgesloten leg op vanuit de views
  const handleLegFinished = useCallback((legHistory: { player: number; score: number }[]) => {
    legsHistoryRef.current = [...legsHistoryRef.current, legHistory];
  }, []);

  useEffect(() => {
    if (match) return;
    tabletService.getBlock()
      .then(data => {
        const found = data.matches.find(m => m.id === Number(id));
        if (found) setMatch(found);
        else navigate('/tablet/block');
      })
      .catch(() => navigate('/tablet/block'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!match) return;
    setScores([match.start_score ?? 501, match.start_score ?? 501]);
    setLegsWon([match.player1_legs_won, match.player2_legs_won]);
    setLoading(false);
  }, [match]);

  // Onderschep setLegsWon: als iemand wint → score opslaan + naar endgame navigeren
  const setLegsWonWithSave = useCallback((updater: React.SetStateAction<number[]>) => {
    setLegsWon(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!match) return next;

      const legsToWin = Math.ceil(match.legs / 2);
      if (next[0] >= legsToWin || next[1] >= legsToWin) {
        const winnerName = next[0] >= legsToWin ? match.player1?.name : match.player2?.name;

        // Score opslaan (fire & forget)
        tabletService.updateScore(match.id, next[0], next[1], match.match_type).catch(() => {});

        // Navigeer naar tablet endgame
        const settings: GameSettings = {
          mode: 'x01',
          startScore: String(match.start_score ?? 501),
          bestOf: String(match.legs),
          players: [match.player1?.name ?? 'Speler 1', match.player2?.name ?? 'Speler 2'],
        };

        // Gebruik setTimeout zodat de state update eerst afloopt
        setTimeout(() => {
          navigate('/tablet/endgame', {
            state: {
              winner: winnerName,
              settings,
              legsWon: next,
              history,
              legsHistory: legsHistoryRef.current,
              matchId: match.id,
            }
          });
        }, 0);
      }

      return next;
    });
  }, [match, navigate, history]);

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

  // Bull winner selectie
  if (!gameStarted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 relative">
        <button
          onClick={() => navigate('/tablet/block')}
          className="absolute top-4 left-4 p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center space-y-8 max-w-md w-full">
          <div>
            <h1 className="text-4xl font-bold mb-2">{settings.players[0]}</h1>
            <p className="text-2xl text-muted-foreground">vs</p>
            <h1 className="text-4xl font-bold mt-2">{settings.players[1]}</h1>
          </div>

          <div className="space-y-2 text-muted-foreground">
            <p className="text-lg">Best of {settings.bestOf}</p>
            <p className="text-lg">{settings.startScore} punten</p>
          </div>

          <div className="space-y-4">
            <p className="text-xl font-semibold">Bull winner:</p>
            <div className="flex flex-col gap-3">
              {settings.players.map((player, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentPlayer(i);
                    setLegStarter(i);
                    setGameStarted(true);
                    // Zet status op in_progress
                    tabletService.startMatch(match.id, match.match_type).catch(() => {});
                  }}
                  className={`w-full text-lg py-5 rounded-xl font-bold transition-colors ${
                    i === 0 ? 'bg-primary text-primary-foreground hover:opacity-90' : 'bg-muted hover:bg-muted/70 text-foreground'
                  }`}
                >
                  {player}
                </button>
              ))}
            </div>
          </div>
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
    setLegsWon: setLegsWonWithSave,
    fullscreen: true,
    onLegFinished: handleLegFinished,
  };

  return (
    <div className="w-full h-full">
      {orientation === 'portrait' ? (
        <PortraitView {...sharedProps} />
      ) : (
        <LandscapeView {...sharedProps} />
      )}
    </div>
  );
}