import { useParams, useNavigate } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "@/pages/QuickGame/PortraitView";
import LandscapeView from "@/pages/QuickGame/LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState, useEffect } from "react";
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

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [input, setInput] = useState("");

  const fetchChallenge = async () => {
    try {
      const data = await challengeAPI.getById(Number(id));
      setChallenge(data.challenge);
      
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
    const interval = setInterval(fetchChallenge, 3000);
    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    if (!challenge || challenge.status !== 'completed') return;
    
    const formattedLegsHistory = (challenge.completed_legs || []).map((leg: any) => {
      const allThrows = [];
      const maxThrows = Math.max(
        leg[0]?.throws?.length || 0, 
        leg[1]?.throws?.length || 0
      );
      
      for (let i = 0; i < maxThrows; i++) {
        if (leg[0]?.throws?.[i] !== undefined) {
          allThrows.push({ 
            player: 0, 
            score: leg[0].throws[i] 
          });
        }
        if (leg[1]?.throws?.[i] !== undefined) {
          allThrows.push({ 
            player: 1, 
            score: leg[1].throws[i] 
          });
        }
      }
      return allThrows;
    });
    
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

  // Called by PortraitView/LandscapeView when a score is submitted
  // dartsUsed is provided when it's a checkout throw
  const handleThrow = async (score: number, dartsUsed?: number) => {
    if (!challenge) return;

    try {
      await challengeAPI.throw(challenge.id, score);
      await fetchChallenge();
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Kan worp niet verwerken",
        variant: "destructive",
      });
    }
  };

  if (loading || !challenge) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Laden...</p>
      </div>
    );
  }

  const settings: GameSettings = {
    mode: 'classic',
    startScore: String(challenge.start_score),
    bestOf: String(challenge.best_of),
    players: [challenge.challenger.name, challenge.opponent.name],
    botAverage: null,
  };

  const currentPlayerIndex = challenge.current_turn === 'challenger' ? 0 : 1;
  
  const isMyTurn = (
    (challenge.current_turn === 'challenger' && user?.id === challenge.challenger_id) ||
    (challenge.current_turn === 'opponent' && user?.id === challenge.opponent_id)
  );

  if (!gameStarted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-8 p-8">
          <p className="text-muted-foreground">Wachten op beide spelers...</p>
        </div>
      </div>
    );
  }

  const scores = challenge.match_history.map(p => p.score);
  const legsWon = challenge.match_history.map(p => p.legs_won);

  const history: { player: number; score: number }[] = [];
  const maxThrows = Math.max(
    challenge.leg_history[0]?.throws?.length || 0,
    challenge.leg_history[1]?.throws?.length || 0
  );

  for (let i = 0; i < maxThrows; i++) {
    if (challenge.leg_history[0]?.throws?.[i] !== undefined) {
      history.push({
        player: 0,
        score: challenge.leg_history[0].throws[i]
      });
    }
    if (challenge.leg_history[1]?.throws?.[i] !== undefined) {
      history.push({
        player: 1,
        score: challenge.leg_history[1].throws[i]
      });
    }
  }

  return (
    <div className="w-full h-full">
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
          disabled={!isMyTurn}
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
          disabled={!isMyTurn}
        />
      )}
    </div>
  );
}