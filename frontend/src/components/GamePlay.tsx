import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy } from 'lucide-react';
import DartBoardLandscape from '@/components/DartBoardLandscape';
import { useSidebar } from '@/components/ui/sidebar';
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


interface Player {
  name: string;
  score: number;
  throws: Array<{ thrown: number; remaining: number }>;
  average: number;
  legsWon: number;
}

interface LegData {
  legNumber: number;
  winner: string;
  player1: {
    throws: Array<{ thrown: number; remaining: number }>;
    average: number;
    dartsThrown: number;
    checkoutAttempts: number[];
    ton180s: number;
    ton140plus: number;
  };
  player2: {
    throws: Array<{ thrown: number; remaining: number }>;
    average: number;
    dartsThrown: number;
    checkoutAttempts: number[];
    ton180s: number;
    ton140plus: number;
  };
}

interface MatchSummary {
  player1Name: string;
  player2Name: string;
  gameType: string;
  startingScore: number;
  legsToWin: number;
  player1LegsWon: number;
  player2LegsWon: number;
  winner: string;
  legs: LegData[];
  player1Overall: {
    average: number;
    first9Average: number;
    totalDarts: number;
    total180s: number;
    total140plus: number;
    checkoutAttempts: number[];
  };
  player2Overall: {
    average: number;
    first9Average: number;
    totalDarts: number;
    total180s: number;
    total140plus: number;
    checkoutAttempts: number[];
  };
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
  const [completedLegs, setCompletedLegs] = useState<LegData[]>([]);
  const [currentLegNumber, setCurrentLegNumber] = useState(1);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);

  const currentPlayer = players[currentPlayerIndex];

  useEffect(() => {
    setOpen(false);
  }, [setOpen]);

  // Helper functions
  const count180s = (throws: Array<{ thrown: number }>) => {
    return throws.filter(t => t.thrown === 180).length;
  };

  const count140plus = (throws: Array<{ thrown: number }>) => {
    return throws.filter(t => t.thrown >= 140).length;
  };

  const calculateFirst9Average = (throws: Array<{ thrown: number }>) => {
    if (throws.length === 0) return 0;
    const first3 = throws.slice(0, 3);
    const total = first3.reduce((sum, t) => sum + t.thrown, 0);
    return first3.length > 0 ? Math.round(total / first3.length) : 0;
  };

  const findCheckoutAttempts = (throws: Array<{ thrown: number; remaining: number }>) => {
    const attempts: number[] = [];
    throws.forEach((throwData, index) => {
      const scoreBefore = index === 0 ? startingScore : throws[index - 1].remaining;
      if (scoreBefore <= 170 && scoreBefore > 1 && throwData.remaining !== 0) {
        attempts.push(throwData.thrown);
      }
    });
    return attempts;
  };

  const calculateAverage = (throws: Array<{ thrown: number }>) => {
    if (throws.length === 0) return 0;
    const total = throws.reduce((sum, t) => sum + t.thrown, 0);
    return Math.round(total / throws.length);
  };

  // Save completed leg data
  const saveLegData = (winnerName: string, finalPlayers: Player[]) => {
    const legData: LegData = {
      legNumber: currentLegNumber,
      winner: winnerName,
      player1: {
        throws: [...finalPlayers[0].throws],
        average: calculateAverage(finalPlayers[0].throws),
        dartsThrown: finalPlayers[0].throws.length * 3,
        checkoutAttempts: findCheckoutAttempts(finalPlayers[0].throws),
        ton180s: count180s(finalPlayers[0].throws),
        ton140plus: count140plus(finalPlayers[0].throws),
      },
      player2: {
        throws: [...finalPlayers[1].throws],
        average: calculateAverage(finalPlayers[1].throws),
        dartsThrown: finalPlayers[1].throws.length * 3,
        checkoutAttempts: findCheckoutAttempts(finalPlayers[1].throws),
        ton180s: count180s(finalPlayers[1].throws),
        ton140plus: count140plus(finalPlayers[1].throws),
      },
    };

    setCompletedLegs(prev => [...prev, legData]);
    setCurrentLegNumber(prev => prev + 1);
  };

  // Create match summary
  const createMatchSummary = (finalPlayers: Player[], winner: string, allLegs: LegData[]) => {
    // Combine all throws from all legs
    const allPlayer1Throws = allLegs.flatMap(leg => leg.player1.throws);
    const allPlayer2Throws = allLegs.flatMap(leg => leg.player2.throws);

    const summary: MatchSummary = {
      player1Name: playerName,
      player2Name: opponentName,
      gameType: gameType,
      startingScore: startingScore,
      legsToWin: legsToWin,
      player1LegsWon: finalPlayers[0].legsWon,
      player2LegsWon: finalPlayers[1].legsWon,
      winner: winner,
      legs: allLegs,
      player1Overall: {
        average: calculateAverage(allPlayer1Throws),
        first9Average: calculateFirst9Average(allPlayer1Throws),
        totalDarts: allPlayer1Throws.length * 3,
        total180s: allLegs.reduce((sum, leg) => sum + leg.player1.ton180s, 0),
        total140plus: allLegs.reduce((sum, leg) => sum + leg.player1.ton140plus, 0),
        checkoutAttempts: allLegs.flatMap(leg => leg.player1.checkoutAttempts),
      },
      player2Overall: {
        average: calculateAverage(allPlayer2Throws),
        first9Average: calculateFirst9Average(allPlayer2Throws),
        totalDarts: allPlayer2Throws.length * 3,
        total180s: allLegs.reduce((sum, leg) => sum + leg.player2.ton180s, 0),
        total140plus: allLegs.reduce((sum, leg) => sum + leg.player2.ton140plus, 0),
        checkoutAttempts: allLegs.flatMap(leg => leg.player2.checkoutAttempts),
      },
    };

    setMatchSummary(summary);
  };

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
      console.error('🔴 Save game error:', error);
      
      toast({
        title: "Fout bij opslaan",
        description: error.response?.data?.message || error.response?.data?.error || "Game kon niet worden opgeslagen.",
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
        
        // Save current leg data BEFORE resetting
        saveLegData(player.name, newPlayers);
        
        // Check if player won the match
        if (player.legsWon >= legsToWin) {
          setMatchOver(true);
          setMatchWinner(player.name);
          setPlayers(newPlayers);
          
          // Create match summary with all legs
          createMatchSummary(newPlayers, player.name, [...completedLegs, {
            legNumber: currentLegNumber,
            winner: player.name,
            player1: {
              throws: [...newPlayers[0].throws],
              average: calculateAverage(newPlayers[0].throws),
              dartsThrown: newPlayers[0].throws.length * 3,
              checkoutAttempts: findCheckoutAttempts(newPlayers[0].throws),
              ton180s: count180s(newPlayers[0].throws),
              ton140plus: count140plus(newPlayers[0].throws),
            },
            player2: {
              throws: [...newPlayers[1].throws],
              average: calculateAverage(newPlayers[1].throws),
              dartsThrown: newPlayers[1].throws.length * 3,
              checkoutAttempts: findCheckoutAttempts(newPlayers[1].throws),
              ton180s: count180s(newPlayers[1].throws),
              ton140plus: count140plus(newPlayers[1].throws),
            },
          }]);
          
          // Save game to database
          saveGame(newPlayers);
          
          setOpen(true);
          return;
        }
        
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
    setCompletedLegs([]);
    setCurrentLegNumber(1);
    setMatchSummary(null);
    setOpen(false);
  };

  const handleExit = () => {
    setOpen(true);
    onExit();
  };

  if (matchOver && matchWinner && matchSummary) {
  return (
    <div className=" flex items-center justify-center p-4 bg-backgroundMuted">
      <div className="max-w-7xl w-full space-y-4">
         <div className="flex gap-4">
              <Button variant="outline" className="flex-1" onClick={handleExit}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Terug
              </Button>
              <Button className="flex-1" onClick={handleNewMatch}>
                Nieuwe Match
              </Button>
            </div>
        <Card>
          <CardHeader className="border-b">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">
                {matchSummary.player1Name} - {matchSummary.player2Name}
              </h2>
              <div className="flex gap-4 text-sm">
                <span className="px-3 py-1 bg-muted rounded font-bold">
                  BO{matchSummary.legsToWin * 2 - 1}
                </span>
                <span className="px-3 py-1 bg-muted rounded font-bold">
                  {matchSummary.startingScore}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2">
              {matchSummary.player1LegsWon >= matchSummary.legsToWin && (
                <div className="flex items-center gap-2 text-green-600">
                  <Trophy className="h-5 w-5" />
                  <span className="font-bold">{matchSummary.player1Name} (Bull winnaar)</span>
                </div>
              )}
              {matchSummary.player2LegsWon >= matchSummary.legsToWin && (
                <div className="flex items-center gap-2 text-green-600">
                  <Trophy className="h-5 w-5" />
                  <span className="font-bold">{matchSummary.player2Name} (Bull winnaar)</span>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Main Stats Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-left font-bold text-lg">
                    {matchSummary.player1Name}
                  </TableHead>
                  <TableHead className="text-center text-muted-foreground">
                    
                  </TableHead>
                  <TableHead className="text-right font-bold text-lg">
                    {matchSummary.player2Name}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Score */}
                <TableRow>
                  <TableCell className="text-left w-2/5">
                    <span className="text-3xl font-bold font-bebas text-primary">
                      {matchSummary.player1LegsWon}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    Score
                  </TableCell>
                  <TableCell className="text-right w-2/5">
                    <span className="text-3xl font-bold font-bebas">
                      {matchSummary.player2LegsWon}
                    </span>
                  </TableCell>
                </TableRow>

                {/* GEM (Average) */}
                <TableRow>
                  <TableCell className="text-left">
                    <span className="text-3xl font-bold font-bebas text-primary">
                      {matchSummary.player1Overall.average.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    GEM
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-3xl font-bold font-bebas">
                      {matchSummary.player2Overall.average.toFixed(2)}
                    </span>
                  </TableCell>
                </TableRow>

                {/* EERSTE 9 */}
                <TableRow>
                  <TableCell className="text-left">
                    <span className="text-3xl font-bold font-bebas text-primary">
                      {matchSummary.player1Overall.first9Average.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    Eerste 9
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-3xl font-bold font-bebas">
                      {matchSummary.player2Overall.first9Average.toFixed(2)}
                    </span>
                  </TableCell>
                </TableRow>

                {/* 180'S */}
                <TableRow>
                  <TableCell className="text-left">
                    <span className="inline-flex items-center justify-center min-w-12 h-10 bg-yellow-600 text-white font-bold rounded px-3 text-xl">
                      {matchSummary.player1Overall.total180s}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    180's
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex items-center justify-center min-w-12 h-10 bg-yellow-600 text-white font-bold rounded px-3 text-xl">
                      {matchSummary.player2Overall.total180s}
                    </span>
                  </TableCell>
                </TableRow>

                {/* 140'S */}
                <TableRow>
                  <TableCell className="text-left">
                    <span className="text-2xl font-bold font-bebas text-primary">
                      {matchSummary.player1Overall.total140plus}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    140's
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-2xl font-bold font-bebas">
                      {matchSummary.player2Overall.total140plus}
                    </span>
                  </TableCell>
                </TableRow>

                {/* DARTS */}
                <TableRow>
                  <TableCell className="text-left">
                    <span className="text-2xl font-bold font-bebas text-primary">
                      {matchSummary.player1Overall.totalDarts}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    Darts
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-2xl font-bold font-bebas">
                      {matchSummary.player2Overall.totalDarts}
                    </span>
                  </TableCell>
                </TableRow>

                {/* CHECKOUT */}
                <TableRow>
                  <TableCell className="text-left">
                    <div className="flex gap-2 flex-wrap">
                      {matchSummary.player1Overall.checkoutAttempts.map((attempt, i) => (
                        <span key={i} className="inline-flex items-center justify-center min-w-12 h-8 bg-cyan-600 text-white font-bold rounded px-2">
                          {attempt}
                        </span>
                      ))}
                      {matchSummary.player1Overall.checkoutAttempts.length === 0 && <span className="text-muted-foreground">-</span>}
                    </div>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground uppercase text-sm font-semibold">
                    Checkout
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 flex-wrap justify-end">
                      {matchSummary.player2Overall.checkoutAttempts.map((attempt, i) => (
                        <span key={i} className="inline-flex items-center justify-center min-w-12 h-8 bg-cyan-600 text-white font-bold rounded px-2">
                          {attempt}
                        </span>
                      ))}
                      {matchSummary.player2Overall.checkoutAttempts.length === 0 && <span className="text-muted-foreground">-</span>}
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>

            {/* Leg Details Tabs */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold">Leg Details</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {matchSummary.legs.map((leg) => (
                  <Card key={leg.legNumber}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        Leg {leg.legNumber}
                        <span className="text-sm text-muted-foreground ml-2">
                          Winner: {leg.winner}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableBody>
                          <TableRow>
                            <TableCell className="font-semibold">{matchSummary.player1Name}</TableCell>
                            <TableCell className="text-right">{matchSummary.player2Name}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell>Avg: {leg.player1.average}</TableCell>
                            <TableCell className="text-right">Avg: {leg.player2.average}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell>Darts: {leg.player1.dartsThrown}</TableCell>
                            <TableCell className="text-right">Darts: {leg.player2.dartsThrown}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell>180s: {leg.player1.ton180s}</TableCell>
                            <TableCell className="text-right">180s: {leg.player2.ton180s}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                ))}
              </div>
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