import { useParams, useNavigate } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "@/pages/QuickGame/PortraitView";
import LandscapeView from "@/pages/QuickGame/LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState, useEffect } from "react";
import { lobbyAPI } from "@/services/lobbyService";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Lobby {
  id: number;
  host_id: number;
  guest_id: number;
  host: { id: number; name: string };
  guest: { id: number; name: string };
  start_score: number;
  best_of: number;
  match_history: Array<{ player: string; score: number; legs_won: number }>;
  leg_history: Array<{ player: string; throws: number[] }>;
  completed_legs?: Array<Array<{ player: number; throws: number[] }>>;
  stats: any[];
  current_leg: number;
  current_turn: 'host' | 'guest';
  status: string;
}

export default function LobbyDartboard() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const orientation = useOrientation();

  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");

  const fetchLobby = async () => {
    try {
      const data = await lobbyAPI.getById(Number(id));
      setLobby(data.lobby);
    } catch (error) {
      console.error('Error fetching lobby:', error);
      toast({ title: "Fout", description: "Kan lobby niet laden", variant: "destructive" });
      navigate('/online');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLobby();
    const interval = setInterval(fetchLobby, 3000);
    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    if (!lobby || lobby.status !== 'completed') return;

    const formattedLegsHistory = (lobby.completed_legs || []).map((leg: any) => {
      const allThrows = [];
      const maxThrows = Math.max(leg[0]?.throws?.length || 0, leg[1]?.throws?.length || 0);
      for (let i = 0; i < maxThrows; i++) {
        if (leg[0]?.throws?.[i] !== undefined) allThrows.push({ player: 0, score: leg[0].throws[i] });
        if (leg[1]?.throws?.[i] !== undefined) allThrows.push({ player: 1, score: leg[1].throws[i] });
      }
      return allThrows;
    });

    navigate('/online-endgame', {
      state: {
        winner: lobby.match_history[0].legs_won > lobby.match_history[1].legs_won
          ? lobby.host.name
          : lobby.guest.name,
        settings: {
          mode: 'classic',
          startScore: String(lobby.start_score),
          bestOf: String(lobby.best_of),
          players: [lobby.host.name, lobby.guest.name],
          botAverage: null,
        },
        legsWon: lobby.match_history.map((p: any) => p.legs_won),
        scores: lobby.match_history.map((p: any) => p.score),
        history: lobby.leg_history.flatMap((p: any, i: number) =>
          p.throws.map((score: number) => ({ player: i, score }))
        ),
        legsHistory: formattedLegsHistory,
      }
    });
  }, [lobby?.status]);

  const handleThrow = async (score: number) => {
    if (!lobby) return;
    try {
      await lobbyAPI.throw(lobby.id, score);
      await fetchLobby();
    } catch (error: any) {
      toast({ title: "Fout", description: error.response?.data?.message || "Kan worp niet verwerken", variant: "destructive" });
    }
  };

  if (loading || !lobby) return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Laden...</p>
    </div>
  );

  const settings: GameSettings = {
    mode: 'classic',
    startScore: String(lobby.start_score),
    bestOf: String(lobby.best_of),
    players: [lobby.host.name, lobby.guest.name],
    botAverage: null,
  };

  const currentPlayerIndex = lobby.current_turn === 'host' ? 0 : 1;
  const isMyTurn = (
    (lobby.current_turn === 'host' && user?.id === lobby.host_id) ||
    (lobby.current_turn === 'guest' && user?.id === lobby.guest_id)
  );

  const scores = lobby.match_history.map(p => p.score);
  const legsWon = lobby.match_history.map(p => p.legs_won);

  const history: { player: number; score: number }[] = [];
  const maxThrows = Math.max(
    lobby.leg_history[0]?.throws?.length || 0,
    lobby.leg_history[1]?.throws?.length || 0
  );
  for (let i = 0; i < maxThrows; i++) {
    if (lobby.leg_history[0]?.throws?.[i] !== undefined) history.push({ player: 0, score: lobby.leg_history[0].throws[i] });
    if (lobby.leg_history[1]?.throws?.[i] !== undefined) history.push({ player: 1, score: lobby.leg_history[1].throws[i] });
  }

  return (
    <div className="w-full h-full">
      {orientation === "portrait" ? (
        <PortraitView
          settings={settings}
          scores={scores}
          currentPlayer={currentPlayerIndex}
          legStarter={0}
          setLegStarter={() => {}}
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
          legStarter={0}
          setLegStarter={() => {}}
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
