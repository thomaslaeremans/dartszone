import { useParams, useNavigate } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "@/pages/QuickGame/PortraitView";
import LandscapeView from "@/pages/QuickGame/LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { challengeAPI } from "@/services/challengeService";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

function TurnBlocker() {
  return (
    <div className="absolute inset-0 bg-background/70 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="text-center space-y-2">
        <p className="text-xl font-bold">Niet jouw beurt</p>
        <p className="text-muted-foreground text-sm">Wachten op tegenstander...</p>
      </div>
    </div>
  );
}

interface Challenge {
  id: number;
  challenger_id: number;
  opponent_id: number;
  challenger: { id: number; name: string };
  opponent: { id: number; name: string };
  start_score: number;
  best_of: number;
  match_history: Array<{
    player: string;
    score: number;
    legs_won: number;
  }>;
  leg_history: Array<{
    player: string;
    throws: number[];
  }>;
  stats: any[];
  current_leg: number;
  current_turn: 'challenger' | 'opponent';
  status: string;
}

export default function ChallengeDartboard() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const orientation = useOrientation();

  // ✅ ALL STATE AT THE TOP (before any conditionals)
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [input, setInput] = useState(""); // ← MOVED UP

  // Fetch challenge data
  const fetchChallenge = async () => {
    try {
      const data = await challengeAPI.getById(Number(id));
      setChallenge(data.challenge);
      
      // If match_history exists, game has started
      if (data.challenge.match_history) {
        setGameStarted(true);
      }
    } catch (error) {
      console.error('Error fetching challenge:', error);
      toast({
        title: "Fout",
        description: "Kan challenge niet laden",
        variant: "destructive",
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenge();
    
    // Poll every 3 seconds for updates
    const interval = setInterval(fetchChallenge, 3000);
    return () => clearInterval(interval);
  }, [id]);

  // Handle throw
  const handleThrow = async (score: number) => {
    if (!challenge) return;

    try {
      await challengeAPI.throw(challenge.id, score);
      await fetchChallenge(); // Refresh data
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Kan worp niet verwerken",
        variant: "destructive",
      });
    }
  };

  // ✅ ALL CONDITIONALS AFTER ALL HOOKS
  if (loading || !challenge) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Laden...</p>
      </div>
    );
  }

  // Convert challenge to GameSettings format
  const settings: GameSettings = {
    mode: 'classic',
    startScore: String(challenge.start_score),
    bestOf: String(challenge.best_of),
    players: [challenge.challenger.name, challenge.opponent.name],
    botAverage: null,
  };

  // Determine current player index (0 or 1)
  const currentPlayerIndex = challenge.current_turn === 'challenger' ? 0 : 1;
  
  // Check if it's this user's turn
  const isMyTurn = (
    (challenge.current_turn === 'challenger' && user?.id === challenge.challenger_id) ||
    (challenge.current_turn === 'opponent' && user?.id === challenge.opponent_id)
  );

  // Starting player selection
  if (!gameStarted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-8 p-8">
          <p className="text-muted-foreground">Wachten op beide spelers...</p>
        </div>
      </div>
    );
  }

  // Check if game is completed
  if (challenge.status === 'completed') {
    const winner = challenge.match_history[0].legs_won > challenge.match_history[1].legs_won
      ? challenge.challenger.name
      : challenge.opponent.name;

    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-8 p-8">
          <h1 className="text-4xl font-bold">Game Over!</h1>
          <p className="text-2xl">{winner} heeft gewonnen! 🎉</p>
          <Button onClick={() => navigate('/')}>Terug naar Dashboard</Button>
        </div>
      </div>
    );
  }

  // Current scores from match_history
  const scores = challenge.match_history.map(p => p.score);
  const legsWon = challenge.match_history.map(p => p.legs_won);

  // Nieuwe versie: interleaved per beurt
const history = (() => {
  const result: { player: number; score: number }[] = [];
  const maxThrows = Math.max(
    ...challenge.leg_history.map(playerHistory => playerHistory.throws.length)
  );

  for (let throwIndex = 0; throwIndex < maxThrows; throwIndex++) {
    challenge.leg_history.forEach((playerHistory, playerIndex) => {
      const score = playerHistory.throws[throwIndex];
      if (score !== undefined && score !== null) {
        result.push({
          player: playerIndex,
          score,
        });
      }
    });
  }

  return result;
})();

  return (
    <div className="w-full h-full">
      {/* Show "Not your turn" overlay if needed */}
      {!isMyTurn && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center space-y-4">
            <p className="text-2xl font-bold">Wachten op {settings.players[currentPlayerIndex]}...</p>
            <p className="text-muted-foreground">Het is niet jouw beurt</p>
          </div>
        </div>
      )}

      {orientation === "portrait" ? (
        <PortraitView
          settings={settings}
          scores={scores}
          currentPlayer={currentPlayerIndex}
          input={input}
          setInput={setInput}
          setScores={() => {}} // Dummy
          setCurrentPlayer={() => {}} // Dummy
          history={history}
          setHistory={() => {}} // Dummy
          legsWon={legsWon}
          setLegsWon={() => {}} // Dummy
          onThrow={handleThrow}
        />
      ) : (
        <LandscapeView
          settings={settings}
          scores={scores}
          currentPlayer={currentPlayerIndex}
          input={input}
          setInput={setInput}
          setScores={() => {}} // Dummy
          setCurrentPlayer={() => {}} // Dummy
          history={history}
          setHistory={() => {}} // Dummy
          legsWon={legsWon}
          setLegsWon={() => {}} // Dummy
          onThrow={handleThrow}
        />
      )}
    </div>
  );
}