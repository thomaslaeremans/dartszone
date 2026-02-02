import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Target, Users, Play, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import GamePlay from '@/components/GamePlay';

type GameMode = 'classic' | 'cricket';
type ClassicScore = '170' | '301' | '501' | '701';
type LegsMode = 'best-of' | 'first-to';

export default function QuickGame() {
  const { user } = useAuth();
  const [step, setStep] = useState<'mode' | 'setup' | 'playing'>('mode');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [classicScore, setClassicScore] = useState<ClassicScore>('501');
  const [legsNumber, setLegsNumber] = useState<number>(3);
  const [legsMode, setLegsMode] = useState<LegsMode>('best-of');
  const [playerName, setPlayerName] = useState('');
  const [opponentName, setOpponentName] = useState('Computer');

  // Update playerName when user loads
  useEffect(() => {
    if (user?.name) {
      setPlayerName(user.name);
    }
  }, [user]);

  const handleStartGame = () => {
    if (!playerName.trim()) {
      alert('Vul je naam in!');
      return;
    }
    setStep('playing');
  };

  const handleExitGame = () => {
    setStep('mode');
    setPlayerName(user?.name || '');
    setOpponentName('Computer');
  };

  const handleSelectMode = (mode: GameMode) => {
    setGameMode(mode);
    setStep('setup');
  };

  // Calculate legs needed to win
  const legsToWin = legsMode === 'best-of' ? Math.ceil(legsNumber / 2) : legsNumber;

  // Step 1: Mode Selection
  if (step === 'mode') {
    return (
      <div className="max-w-full mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Target className="h-8 w-8" />
            Quick Game
          </h1>
          <p className="text-muted-foreground mt-1">
            Kies je game mode
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Klassiek Mode */}
          <Card
            className="cursor-pointer bg-backgroundMuted hover:border-primary transition-colors"
            onClick={() => handleSelectMode('classic')}
          >
            <CardHeader>
              <CardTitle className="text-2xl">Klassiek</CardTitle>
              <CardDescription>
                501, 301, 701, of 170
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Start met een score en werk af naar 0. De klassieke darts modus.
              </p>
            </CardContent>
          </Card>

          {/* Cricket Mode */}
          <Card
            className="cursor-pointer bg-backgroundMuted hover:border-primary transition-colors"
            onClick={() => handleSelectMode('cricket')}
          >
            <CardHeader>
              <CardTitle className="text-2xl">Cricket</CardTitle>
              <CardDescription>
                15-20 + Bull
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Sluit nummers 15-20 en de bull om te winnen.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Step 2: Setup (Score + Players)
  if (step === 'setup') {
    return (
      <div className="max-w-full mx-auto p-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => setStep('mode')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Terug naar mode selectie
          </Button>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Target className="h-8 w-8" />
            {gameMode === 'classic' ? 'Klassiek' : 'Cricket'}
          </h1>
          <p className="text-muted-foreground mt-1">
            Stel je game in
          </p>
        </div>

        <Card className='bg-backgroundMuted'>
          <CardHeader>
            <CardTitle>Game Instellen</CardTitle>
            <CardDescription>
              Kies je instellingen en spelers
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Start Score (alleen voor klassiek) */}
            {gameMode === 'classic' && (
              <>
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Start Score</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['170', '301', '501', '701'] as ClassicScore[]).map((score) => (
                      <Button
                        key={score}
                        variant={classicScore === score ? 'default' : 'outline'}
                        onClick={() => setClassicScore(score)}
                        className="h-16 text-2xl font-bold font-bebas"
                      >
                        {score}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Legs Configuration */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Legs</Label>

                  {/* Best of / First to buttons */}
                  <div className='flex w-full gap-4 h-[104px]'>
                    <div className="flex flex-col gap-2 w-full">
                      <Button
                        variant={legsMode === 'best-of' ? 'default' : 'outline'}
                        onClick={() => setLegsMode('best-of')}
                        className="h-12 flex-1"
                      >
                        Best of
                      </Button>
                      <Button
                        variant={legsMode === 'first-to' ? 'default' : 'outline'}
                        onClick={() => setLegsMode('first-to')}
                        className="h-12 flex-1"
                      >
                        First to
                      </Button>
                    </div>

                    {/* Number input */}
                    <div className="w-full flex items-center justify-center bg-background border rounded-md">
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={legsNumber}
                        onChange={(e) => setLegsNumber(Math.max(1, parseInt(e.target.value) || 1))}
                        className="text-center font-bold font-bebas w-full h-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        style={{ fontSize: '3rem', lineHeight: '104px' }}
                      />
                    </div>
                  </div>

                  {/* Uitleg */}
                  <p className="text-sm text-muted-foreground text-center">
                    {legsMode === 'best-of'
                      ? `Best of ${legsNumber} - Eerste naar ${legsToWin} leg${legsToWin > 1 ? 's' : ''} wint`
                      : `First to ${legsNumber} - Eerste naar ${legsNumber} leg${legsNumber > 1 ? 's' : ''} wint`
                    }
                  </p>
                </div>
              </>
            )}

            {/* Player Names */}
            <div className="space-y-4">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Users className="h-4 w-4" />
                Spelers
              </Label>

              <div className="space-y-2">
                <Label htmlFor="player-name">Jouw Naam</Label>
                <Input
                  id="player-name"
                  placeholder="Voer je naam in"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="opponent-name">Tegenstander</Label>
                <Input
                  id="opponent-name"
                  placeholder="Computer"
                  value={opponentName}
                  onChange={(e) => setOpponentName(e.target.value)}
                />
              </div>
            </div>

            {/* Start Button */}
            <Button
              className="w-full"
              size="lg"
              onClick={handleStartGame}
            >
              <Play className="mr-2 h-5 w-5" />
              Start Game
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step 3: Playing
  if (step === 'playing') {
    return (
      <GamePlay
        gameType={gameMode === 'cricket' ? 'cricket' : classicScore}
        playerName={playerName}
        opponentName={opponentName}
        legsToWin={legsToWin}
        onExit={handleExitGame}
      />
    );
  }

  return null;
}