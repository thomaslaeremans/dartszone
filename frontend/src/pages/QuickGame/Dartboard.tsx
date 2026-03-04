import { useLocation } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "./PortraitView";
import LandscapeView from "./LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Dartboard() {
    const { state } = useLocation();
    const settings = state as GameSettings;

    const orientation = useOrientation();

    // -----------------------------
    // 🎯 GAME STATE
    // -----------------------------
    const [scores, setScores] = useState(
        settings.players.map(() => Number(settings.startScore))
    );

    const [currentPlayer, setCurrentPlayer] = useState(0);
    const [legStarter, setLegStarter] = useState(0);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<
        { player: number; score: number }[]
    >([]);
    const [legsWon, setLegsWon] = useState<number[]>([0, 0]);
    const [gameStarted, setGameStarted] = useState(false);

    // Check if playing against bot
    const isPlayingBot = settings.players.some(p => p.toLowerCase().includes('bot'));

    // Auto-start if playing against bot
    useEffect(() => {
        if (isPlayingBot) {
            setGameStarted(true);
        }
    }, [isPlayingBot]);

    // Start game with selected player
    const handleStartGame = (startingPlayer: number) => {
        setCurrentPlayer(startingPlayer);
        setLegStarter(startingPlayer);
        setGameStarted(true);
    };

    // -----------------------------
    // STARTING PLAYER SELECTION
    // -----------------------------
    if (!gameStarted && !isPlayingBot) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <div className="text-center space-y-8 p-8 max-w-md w-full">
                    <div>
                        <h1 className="text-4xl font-bold mb-2">
                            {settings.players[0]}
                        </h1>
                        <p className="text-2xl text-muted-foreground">vs</p>
                        <h1 className="text-4xl font-bold mt-2">
                            {settings.players[1]}
                        </h1>
                    </div>

                    <div className="space-y-2 text-muted-foreground">
                        <p className="text-lg">Best of {settings.bestOf}</p>
                        <p className="text-lg">{settings.startScore} punten</p>
                    </div>

                    <div className="space-y-4">
                        <p className="text-xl font-semibold">Bull winner:</p>
                        <div className="flex flex-col gap-3">
                            <Button
                                size="lg"
                                className="w-full text-lg py-6"
                                onClick={() => handleStartGame(0)}
                            >
                                {settings.players[0]}
                            </Button>
                            <Button
                                size="lg"
                                variant="secondary"
                                className="w-full text-lg py-6"
                                onClick={() => handleStartGame(1)}
                            >
                                {settings.players[1]}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // -----------------------------
    // RENDER GAME
    // -----------------------------
    return (
        <div className="w-full h-full">
            {orientation === "portrait" ? (
                <PortraitView
                    settings={settings}
                    scores={scores}
                    currentPlayer={currentPlayer}
                    legStarter={legStarter}
                    setLegStarter={setLegStarter}
                    input={input}
                    setInput={setInput}
                    setScores={setScores}
                    setCurrentPlayer={setCurrentPlayer}
                    history={history}
                    setHistory={setHistory}
                    legsWon={legsWon}
                    setLegsWon={setLegsWon}
                />
            ) : (
                <LandscapeView
                    settings={settings}
                    scores={scores}
                    currentPlayer={currentPlayer}
                    legStarter={legStarter}
                    setLegStarter={setLegStarter}
                    input={input}
                    setInput={setInput}
                    setScores={setScores}
                    setCurrentPlayer={setCurrentPlayer}
                    history={history}
                    setHistory={setHistory}
                    legsWon={legsWon}
                    setLegsWon={setLegsWon}
                />
            )}
        </div>
    );
}