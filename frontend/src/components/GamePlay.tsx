import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy } from 'lucide-react';
import DartBoardLandscape from '@/components/DartBoardLandscape';
import { useSidebar } from '@/components/ui/sidebar';
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';

interface Player {
  name: string;
  score: number;
  throws: Array<{ thrown: number; remaining: number }>;
  average: number;
  legsWon: number;
}

interface GamePlayProps {
  gameType: '170' | '301' | '501' | '701' | 'cricket';
  playerName: string;
  opponentName: string;
  legsToWin: number;
  onExit: () => void;
}

export default function GamePlay({ gameType, playerName, opponentName, legsToWin, onExit }: GamePlayProps) {
  const getStartingScore = () => {
    if (gameType === 'cricket') return 0;
    return parseInt(gameType);
  };
  
  const startingScore = getStartingScore();
  const { setOpen } = useSidebar();
  const { toast } = useToast();
  
  const [players, setPlayers] = useState<Player[]>([
    { name: playerName, score: startingScore, throws: [], average: 0, legsWon: 0 },
    { name: opponentName, score: startingScore, throws: [], average: 0, legsWon: 0 },
  ]);
  
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [matchOver, setMatchOver] = useState(false);
  const [matchWinner, setMatchWinner] = useState<string | null>(null);

  const currentPlayer = players[currentPlayerIndex];

  useEffect(() => {
    setOpen(false);
  }, [setOpen]);

  // Save game functie
  const saveGame = async (finalPlayers: Player[]) => {
    try {
      await api.post('/games', {
        game_type: gameType,
        starting_score: startingScore,
        legs_to_win: legsToWin,
        player_name: playerName,
        opponent_name: opponentName,
        player_throws: finalPlayers[0].throws,
        opponent_throws: finalPlayers[1].throws,
        player_legs_won: finalPlayers[0].legsWon,
        opponent_legs_won: finalPlayers[1].legsWon,
        winner: finalPlayers[0].legsWon >= legsToWin ? 'player' : 'opponent',
        player_average: finalPlayers[0].average,
        opponent_average: finalPlayers[1].average,
      });

      toast({
        title: "Game opgeslagen!",
        description: "Je game is opgeslagen in je statistieken.",
      });
    } catch (error: any) {
      console.error('Save game error:', error);
      toast({
        title: "Fout bij opslaan",
        description: error.response?.data?.message || "Game kon niet worden opgeslagen.",
        variant: "destructive",
      });
    }
  };

  const handleThrowComplete = (throwScore: number) => {
    const newPlayers = [...players];
    const player = newPlayers[currentPlayerIndex];
    
    const newScore = player.score - throwScore;
    
    if (newScore < 0 || newScore === 1) {
      alert(`Bust! ${throwScore} is te veel. Score blijft ${player.score}`);
      player.throws.push({ thrown: throwScore, remaining: player.score });
      
      // Bereken average
      const totalThrown = player.throws.reduce((sum, t) => sum + t.thrown, 0);
      player.average = player.throws.length > 0 
        ? Math.round(totalThrown / player.throws.length) 
        : 0;
        
    } else {
      player.score = newScore;
      player.throws.push({ thrown: throwScore, remaining: newScore });
      
      // Bereken average NA toevoegen throw
      const totalThrown = player.throws.reduce((sum, t) => sum + t.thrown, 0);
      player.average = player.throws.length > 0 
        ? Math.round(totalThrown / player.throws.length) 
        : 0;
      
      // Check for leg win
      if (newScore === 0) {
        player.legsWon += 1;
        
        // Check if player won the match
        if (player.legsWon >= legsToWin) {
          setMatchOver(true);
          setMatchWinner(player.name);
          setPlayers(newPlayers);
          
          // Save game to database
          saveGame(newPlayers);
          
          setOpen(true);
          return;
        }
        
        // Leg gewonnen maar match gaat door
        alert(`🎉 ${player.name} wint deze leg! Score: ${player.legsWon} - ${newPlayers[(currentPlayerIndex + 1) % 2].legsWon}`);
        
        // Reset scores voor nieuwe leg
        newPlayers.forEach(p => {
          p.score = startingScore;
          p.throws = [];
        });
        
        setPlayers(newPlayers);
        setCurrentPlayerIndex(0);
        return;
      }
    }
    
    setPlayers(newPlayers);
    setCurrentPlayerIndex((currentPlayerIndex + 1) % players.length);
  };

  const handleNewMatch = () => {
    setPlayers([
      { name: playerName, score: startingScore, throws: [], average: 0, legsWon: 0 },
      { name: opponentName, score: startingScore, throws: [], average: 0, legsWon: 0 },
    ]);
    setCurrentPlayerIndex(0);
    setMatchOver(false);
    setMatchWinner(null);
    setOpen(false);
  };

  const handleExit = () => {
    setOpen(true);
    onExit();
  };

  if (matchOver && matchWinner) {
    return (
      <div className="h-screen flex items-center justify-center p-4">
        <div className="max-w-2xl w-full">
          <Card>
            <CardHeader>
              <CardTitle className="text-center">
                <Trophy className="inline-block h-12 w-12 text-yellow-500 mb-2" />
                <div className="text-3xl mt-2">🎉 {matchWinner} wint de match! 🎉</div>
                <div className="text-lg mt-2 text-muted-foreground">
                  Eindstand: {players[0].legsWon} - {players[1].legsWon}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {players.map((player, index) => (
                  <div key={index} className="text-center p-4 border rounded-lg">
                    <div className="font-semibold text-lg">{player.name}</div>
                    <div className="text-3xl font-bold my-2">
                      {player.legsWon} Legs
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Avg: {player.average}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={handleExit}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Terug
                </Button>
                <Button className="flex-1" onClick={handleNewMatch}>
                  Nieuwe Match
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <DartBoardLandscape
      onThrowComplete={handleThrowComplete}
      currentPlayer={currentPlayer.name}
      players={players.map(p => ({ name: p.name, score: p.score, legsWon: p.legsWon }))}
      currentPlayerIndex={currentPlayerIndex}
      allPlayersLastThrows={players.map(p => p.throws)}
      allPlayersAverages={players.map(p => p.average)}
      legsToWin={legsToWin}
    />
  );
}