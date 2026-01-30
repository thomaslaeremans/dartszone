import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { X, Check, Delete } from 'lucide-react';

interface DartBoardProps {
  onThrowComplete: (score: number) => void;
  currentPlayer: string;
}

export default function DartBoard({ onThrowComplete, currentPlayer }: DartBoardProps) {
  const [darts, setDarts] = useState<number[]>([]);
  const [currentInput, setCurrentInput] = useState<string>('');

  // Keyboard input handler
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (darts.length >= 3) return;

      // Number keys 0-9
      if (e.key >= '0' && e.key <= '9') {
        handleNumberInput(e.key);
      }
      // Backspace
      else if (e.key === 'Backspace') {
        handleBackspace();
      }
      // Enter to confirm dart
      else if (e.key === 'Enter') {
        handleConfirmDart();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentInput, darts]);

  const handleNumberInput = (num: string) => {
    if (darts.length >= 3) return;
    
    const newInput = currentInput + num;
    const value = parseInt(newInput);
    
    // Maximum score validation (180 for triple 20 × 3)
    if (value <= 180) {
      setCurrentInput(newInput);
    }
  };

  const handleBackspace = () => {
    setCurrentInput(currentInput.slice(0, -1));
  };

  const handleConfirmDart = () => {
    if (!currentInput || darts.length >= 3) return;

    const score = parseInt(currentInput);
    if (isNaN(score) || score < 0 || score > 180) return;

    const newDarts = [...darts, score];
    setDarts(newDarts);
    setCurrentInput('');

    // Auto-submit after 3 darts
    if (newDarts.length === 3) {
      setTimeout(() => {
        const totalScore = newDarts.reduce((sum, dart) => sum + dart, 0);
        onThrowComplete(totalScore);
        setDarts([]);
      }, 500);
    }
  };

  const handleNumberClick = (num: string) => {
    handleNumberInput(num);
  };

  const handleMiss = () => {
    if (darts.length >= 3) return;

    const newDarts = [...darts, 0];
    setDarts(newDarts);
    setCurrentInput('');

    if (newDarts.length === 3) {
      setTimeout(() => {
        const totalScore = newDarts.reduce((sum, dart) => sum + dart, 0);
        onThrowComplete(totalScore);
        setDarts([]);
      }, 500);
    }
  };

  const handleUndo = () => {
    if (currentInput) {
      // Clear current input first
      setCurrentInput('');
    } else if (darts.length > 0) {
      // Remove last dart
      setDarts(darts.slice(0, -1));
    }
  };

  const handleSubmit = () => {
    // If there's a current input, confirm it first
    if (currentInput) {
      handleConfirmDart();
      return;
    }

    // Submit all darts
    if (darts.length > 0) {
      const totalScore = darts.reduce((sum, dart) => sum + dart, 0);
      onThrowComplete(totalScore);
      setDarts([]);
    }
  };

  const totalScore = darts.reduce((sum, dart) => sum + dart, 0);

  return (
    <div className="space-y-4">
      {/* Current Player & Darts Display */}
      <Card>
        <CardContent className="pt-6">
          <div className="text-center space-y-3">
            <div className="text-sm text-muted-foreground">Aan de beurt:</div>
            <div className="text-2xl font-bold">{currentPlayer}</div>
            
            {/* Current Input Display */}
            {currentInput && (
              <div className="text-5xl font-bold text-primary animate-pulse">
                {currentInput}
              </div>
            )}
            
            <div className="flex items-center justify-center gap-2 min-h-[60px]">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className={`w-16 h-16 rounded-full border-2 flex items-center justify-center text-xl font-bold transition-all ${
                    darts[index] !== undefined
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-dashed border-muted-foreground/30'
                  }`}
                >
                  {darts[index] !== undefined ? darts[index] : ''}
                </div>
              ))}
            </div>

            {darts.length > 0 && !currentInput && (
              <div className="text-3xl font-bold text-primary">
                Total: {totalScore}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Numeric Keypad */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-3">
            {/* Numbers 1-9 */}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <Button
                key={num}
                variant="outline"
                className="h-16 text-2xl font-bold"
                onClick={() => handleNumberClick(num.toString())}
                disabled={darts.length >= 3}
              >
                {num}
              </Button>
            ))}
            
            {/* Bottom row: Backspace, 0, Enter */}
            <Button
              variant="outline"
              className="h-16"
              onClick={handleBackspace}
              disabled={!currentInput}
            >
              <Delete className="h-6 w-6" />
            </Button>
            <Button
              variant="outline"
              className="h-16 text-2xl font-bold"
              onClick={() => handleNumberClick('0')}
              disabled={darts.length >= 3}
            >
              0
            </Button>
            <Button
              variant="default"
              className="h-16"
              onClick={handleConfirmDart}
              disabled={!currentInput || darts.length >= 3}
            >
              <Check className="h-6 w-6" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={handleUndo}
          disabled={darts.length === 0 && !currentInput}
        >
          <X className="mr-2 h-4 w-4" />
          {currentInput ? 'Wissen' : 'Ongedaan maken'}
        </Button>
        <Button
          className="flex-1"
          onClick={handleSubmit}
          disabled={darts.length === 0 && !currentInput}
        >
          <Check className="mr-2 h-4 w-4" />
          {currentInput ? 'Bevestig Dart' : `Bevestig Throw (${darts.length}/3)`}
        </Button>
      </div>
    </div>
  );
}