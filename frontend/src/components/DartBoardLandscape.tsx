import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, History, Target } from 'lucide-react';

interface DartBoardProps {
  onThrowComplete: (score: number) => void;
  currentPlayer: string;
  players: Array<{ name: string; score: number; legsWon: number }>;
  currentPlayerIndex: number;
  allPlayersLastThrows: Array<Array<{ thrown: number; remaining: number }>>;
  allPlayersAverages: number[];
  legsToWin: number;
}

export default function DartBoardLandscape({
  onThrowComplete,
  currentPlayer,
  players,
  currentPlayerIndex,
  allPlayersAverages,
  allPlayersLastThrows,
  legsToWin
}: DartBoardProps) {
  const [currentInput, setCurrentInput] = useState<string>('');
  const [showHistory, setShowHistory] = useState(true);

  const player1 = players[0];
  const player2 = players[1];

  return (
    <div className="flex bg-backgroundMuted h-[calc(100vh-4rem)]  gap-8 overflow-hidden p-6">
      {/* Linker kolom - Player Cards */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Player Cards with Input Overlay */}
        <div className="h-auto flex relative">
          {/* Player Cards */}
          <div className="flex-1 bg-[#ff5736] p-8 rounded-bl-xl rounded-tl-xl">
            {/* Legs indicators */}
            <div className='flex gap-2 items-center mb-4'>
              {currentPlayerIndex === 0 && (
                <Target className="h-4 w-4 text-white animate-pulse" fill="white" />
              )}
            <p className="text-white font-bold text-lg">{player1.name}</p>
            </div>
            <div className='flex justify-between w-full items-center'>
            <h1 className="text-white font-bold text-8xl mb-8 font-bebas">{player1.score}</h1>
            <p className='w-10 h-10 bg-black text-[#ff5736] text-center rounded-sm flex items-center justify-center text-xl'>{player1.legsWon}</p>
            </div>
            <div className='flex justify-between w-full'>
              <p className='text-black font-medium text-xl'>3-dart avg.</p>
              <p className='text-white font-medium text-2xl font-bebas'>{allPlayersAverages[0]?.toFixed(2) || '0.00'}</p>
            </div>
          </div>

          <div className="flex-1 bg-[#ff9721] p-8 rounded-br-xl rounded-tr-xl">
           {/* Legs indicators */}
            <div className='flex gap-2 items-center mb-4'>
              {currentPlayerIndex === 1 && (
                <Target className="h-4 w-4 text-white animate-pulse" fill="white" />
              )}
            <p className="text-white font-bold text-lg">{player2.name}</p>
            </div>

            <div className='flex justify-between w-full items-center'>
            <h1 className="text-white font-bold text-8xl mb-8 font-bebas">{player2.score}</h1>
            <p className='w-10 h-10 bg-black text-[#ff9721] text-center rounded-sm flex items-center justify-center text-xl'>{player2.legsWon}</p>
            </div>
            <div className='flex justify-between w-full'>
              <p className='text-black font-medium text-xl'>3-dart avg.</p>
              <p className='text-white font-medium text-2xl font-bebas'>{allPlayersAverages[1]?.toFixed(2) || '0.00'}</p>
            </div>
          </div>

          {/* Input Overlay - Shows when typing */}
          {currentInput && (
            <div className="absolute inset-0 bg-primary/95 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <div className="text-background font-bebas text-[12rem] leading-none">
                {currentInput}
              </div>
            </div>
          )}
        </div>
        
        {/*Show History button */}
        <div className="rounded-xl p-4 flex items-center justify-between">

          {/* Hidden on mobile, visible on md and up */}
          {!showHistory && (
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowHistory(true)}
              className="hidden md:inline-flex"
            >
              <History className="h-[1.2rem] w-[1.2rem]" />
              <span className="sr-only">Show history</span>
            </Button>
          )}
        </div> 

        {/* Input area */}
        <div className="flex-1 rounded-xl flex flex-col gap-4">
          {/* Keypad */}
          <div className="flex-1 grid grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <Button
                key={num}
                variant="outline"
                className="h-full text-4xl font-bold font-bebas bg-background hover:bg-muted border-0 shadow-none"
                onClick={() => setCurrentInput(currentInput + num.toString())}
              >
                {num}
              </Button>
            ))}

            {/* Bottom row */}
            <Button
              variant="outline"
              className="h-full text-4xl font-bold font-bebas bg-background hover:bg-muted border-0 shadow-none"
              onClick={() => setCurrentInput(currentInput.slice(0, -1))}
            >
              ←
            </Button>
            <Button
              variant="outline"
              className="h-full text-4xl font-bold font-bebas bg-background hover:bg-muted border-0 shadow-none"
              onClick={() => setCurrentInput(currentInput + '0')}
            >
              0
            </Button>
            <Button
              variant="outline"
              className="h-full text-xl bg-[#2acf82] hover:bg-[#25b370] border-0 shadow-none text-white"
              onClick={() => {
                if (currentInput) {
                  onThrowComplete(parseInt(currentInput));
                  setCurrentInput('');
                }
              }}
              disabled={!currentInput}
            >
              Submit
            </Button>
          </div>
        </div>
      </div>

      {/* Rechter kolom - Throw History (hidden on mobile, visible on md and up) */}
      {showHistory && (
        <div className="hidden md:flex w-96 bg-background rounded-xl flex-col overflow-hidden">
          {/* Header met close button */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-2xl font-bold">Throw History</h2>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowHistory(false)}
            >
              <X className="h-[1.2rem] w-[1.2rem]" />
              <span className="sr-only">Close history</span>
            </Button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto">
            {allPlayersLastThrows[0]?.length > 0 || allPlayersLastThrows[1]?.length > 0 ? (
              <>
                {Array.from({
                  length: Math.max(
                    allPlayersLastThrows[0]?.length || 0,
                    allPlayersLastThrows[1]?.length || 0
                  )
                }).reverse().map((_, reverseIndex) => {
                  const index = Math.max(
                    allPlayersLastThrows[0]?.length || 0,
                    allPlayersLastThrows[1]?.length || 0
                  ) - 1 - reverseIndex;

                  const p1Throw = allPlayersLastThrows[0]?.[index];
                  const p2Throw = allPlayersLastThrows[1]?.[index];
                  const roundNumber = (index + 1) * 3;

                  return (
                    <div key={index} className="flex items-center justify-center text-2xl font-bold border-b">
                      {/* Player 1 */}
                      <div className="w-full font-bebas text-center text-3xl text-gray-700 border-r py-6">{p1Throw?.thrown || ''}</div>
                      <div className="w-full font-bebas text-center text-3xl text-gray-400 border-r py-6">{p1Throw?.remaining || ''}</div>

                      {/* Round number */}
                      <div className="text-gray-400 w-full text-center font-bebas border-r py-6 text-3xl">{roundNumber}</div>

                      {/* Player 2 */}
                      <div className="w-full font-bebas text-center text-gray-700 border-r py-6 text-3xl">{p2Throw?.thrown || ''}</div>
                      <div className="w-full font-bebas text-center text-gray-400 py-6 text-3xl">{p2Throw?.remaining || ''}</div>
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400 text-xl">
                Nog geen throws...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}