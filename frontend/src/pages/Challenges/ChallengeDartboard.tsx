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
  completed_legs?: Array<Array<{
    player: number;
    throws: number[];
  }>>;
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
  const [input, setInput] = useState("");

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

  // ✅ Check if game is completed - navigate BOTH players to endgame
  useEffect(() => {
    if (!challenge || challenge.status !== 'completed') return;
    
    console.log('🏁 Game completed! Navigating to endgame...');
    console.log('Completed legs:', challenge.completed_legs);
    
    // Convert completed_legs to the right format
    // In ChallengeDartboard.tsx - useEffect voor completed game
const formattedLegsHistory = (challenge.completed_legs || []).map((leg: any) => {
  // leg is an array with 2 elements: [player0_data, player1_data]
  // We need to merge them into a single chronological array
  const allThrows = [];
  const maxThrows = Math.max(
    leg[0]?.throws?.length || 0, 
    leg[1]?.throws?.length || 0
  );
  
  for (let i = 0; i < maxThrows; i++) {
    // Add player 0's throw
    if (leg[0]?.throws?.[i] !== undefined) {
      allThrows.push({ 
        player: 0, 
        score: leg[0].throws[i] 
      });
    }
    // Add player 1's throw
    if (leg[1]?.throws?.[i] !== undefined) {
      allThrows.push({ 
        player: 1, 
        score: leg[1].throws[i] 
      });
    }
  }
  
  return allThrows;
});

console.log('✅ Formatted legs for endgame:', formattedLegsHistory);
    
    
    navigate('/challenge-endgame', {
      state: {
        winner: challenge.match_history[0].legs_won > challenge.match_history[1].legs_won
          ? challenge.challenger.name
          : challenge.opponent.name,
        settings: {
          mode: 'classic',
          startScore: String(challenge.start_score),
          bestOf: String(challenge.best_of),
          players: [challenge.challenger.name, challenge.opponent.name],
          botAverage: null,
        },
        legsWon: challenge.match_history.map((p: any) => p.legs_won),
        scores: challenge.match_history.map((p: any) => p.score),
        history: challenge.leg_history.flatMap((p: any, i: number) => 
          p.throws.map((score: number) => ({ player: i, score }))
        ),
        legsHistory: formattedLegsHistory,
      }
    });
  }, [challenge?.status, challenge?.completed_legs]);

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

  // Current scores from match_history
  const scores = challenge.match_history.map(p => p.score);
  const legsWon = challenge.match_history.map(p => p.legs_won);

  // History from leg_history
  // History from leg_history - INTERLEAVED
const history: { player: number; score: number }[] = [];
const maxThrows = Math.max(
  challenge.leg_history[0]?.throws?.length || 0,
  challenge.leg_history[1]?.throws?.length || 0
);

for (let i = 0; i < maxThrows; i++) {
  // Player 0's throw
  if (challenge.leg_history[0]?.throws?.[i] !== undefined) {
    history.push({
      player: 0,
      score: challenge.leg_history[0].throws[i]
    });
  }
  // Player 1's throw
  if (challenge.leg_history[1]?.throws?.[i] !== undefined) {
    history.push({
      player: 1,
      score: challenge.leg_history[1].throws[i]
    });
  }
}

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
          setScores={() => {}}
          setCurrentPlayer={() => {}}
          history={history}
          setHistory={() => {}}
          legsWon={legsWon}
          setLegsWon={() => {}}
          onThrow={handleThrow}
        />
      ) : (
        <LandscapeView
          settings={settings}
          scores={scores}
          currentPlayer={currentPlayerIndex}
          input={input}
          setInput={setInput}
          setScores={() => {}}
          setCurrentPlayer={() => {}}
          history={history}
          setHistory={() => {}}
          legsWon={legsWon}
          setLegsWon={() => {}}
          onThrow={handleThrow}
        />
      )}
    </div>
  );
}