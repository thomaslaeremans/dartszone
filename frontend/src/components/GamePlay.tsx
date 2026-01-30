import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy } from 'lucide-react';
import DartBoardLandscape from '@/components/DartBoardLandscape';
import { useSidebar } from '@/components/ui/sidebar';

interface Player {
  name: string;
  score: number;
  throws: Array<{ thrown: number; remaining: number }>;
  average: number;
}

interface GamePlayProps {
  gameType: '170' | '301' | '501' | '701' | 'cricket';
  playerName: string;
  opponentName: string;
  legsToWin: number;
  onExit: () => void;
}

export default function GamePlay({ gameType, playerName, opponentName, legsToWin, onExit }: GamePlayProps) {
  // Fix: Get starting score based on gameType
  const getStartingScore = () => {
    if (gameType === 'cricket') return 0; // Cricket doesn't use countdown
    return parseInt(gameType); // '170', '301', '501', '701' -> number
  };
  
  const startingScore = getStartingScore();
  const { setOpen } = useSidebar();
  
  const [players, setPlayers] = useState<Player[]>([
    { name: playerName, score: startingScore, throws: [], average: 0 },
    { name: opponentName, score: startingScore, throws: [], average: 0 },
  ]);
  
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const currentPlayer = players[currentPlayerIndex];

  // Close sidebar when game starts
  useEffect(() => {
    setOpen(false);
  }, [setOpen]);

  const handleThrowComplete = (throwScore: number) => {
    const newPlayers = [...players];
    const player = newPlayers[currentPlayerIndex];
    
    // Update score
    const newScore = player.score - throwScore;
    
    // Check for bust (can't go below 0 or exactly 1)
    if (newScore < 0 || newScore === 1) {
      // Bust! Score remains the same
      alert(`Bust! ${throwScore} is te veel. Score blijft ${player.score}`);
      // Still add to history as a bust
      player.throws.push({ thrown: throwScore, remaining: player.score });
    } else {
      player.score = newScore;
      
      // Add throw to history
      player.throws.push({ thrown: throwScore, remaining: newScore });
      
      // Check for win
      if (newScore === 0) {
        setGameOver(true);
        setWinner(player.name);
        setPlayers(newPlayers);
        setOpen(true); // Open sidebar when game ends
        return;
      }
    }
    
    // Calculate average
    const totalThrown = player.throws.reduce((sum, t) => sum + t.thrown, 0);
    player.average = player.throws.length > 0 
      ? Math.round(totalThrown / player.throws.length) 
      : 0;
    
    setPlayers(newPlayers);
    
    // Switch to next player
    setCurrentPlayerIndex((currentPlayerIndex + 1) % players.length);
  };

  const handleNewGame = () => {
    setPlayers([
      { name: playerName, score: startingScore, throws: [], average: 0 },
      { name: opponentName, score: startingScore, throws: [], average: 0 },
    ]);
    setCurrentPlayerIndex(0);
    setGameOver(false);
    setWinner(null);
    setOpen(false); // Close sidebar for new game
  };

  const handleExit = () => {
    setOpen(true); // Open sidebar when exiting
    onExit();
  };

  if (gameOver && winner) {
    return (
      <div className="h-screen flex items-center justify-center p-4">
        <div className="max-w-2xl w-full">
        <Card>
          <CardHeader>
            <CardTitle className="text-center">
              <Trophy className="inline-block h-12 w-12 text-yellow-500 mb-2" />
              <div className="text-3xl mt-2">🎉 {winner} Wint! 🎉</div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {players.map((player, index) => (
                <div key={index} className="text-center p-4 border rounded-lg">
                  <div className="font-semibold text-lg">{player.name}</div>
                  <div className="text-3xl font-bold my-2">{player.score}</div>
                  <div className="text-sm text-muted-foreground">
                    Avg: {player.average}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Pijlen: {player.throws.length * 3}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Beurten: {player.throws.length}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleExit}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Terug
              </Button>
              <Button className="flex-1" onClick={handleNewGame}>
                Nieuwe Game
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
      players={players.map(p => ({ name: p.name, score: p.score }))}
      currentPlayerIndex={currentPlayerIndex}
      allPlayersLastThrows={players.map(p => p.throws)}
    />
  );
}