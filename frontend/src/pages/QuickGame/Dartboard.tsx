import { useLocation } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "./PortraitView";
import LandscapeView from "./LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "quickgame_state";

interface PersistedState {
    gameStarted: boolean;
    scores: number[];
    currentPlayer: number;
    legStarter: number;
    history: { player: number; score: number }[];
    legsWon: number[];
    legsHistory: { player: number; score: number }[][];
    matchHistory: { player: number; score: number }[];
    settings: GameSettings;
}

export default function Dartboard() {
    const { state } = useLocation();
    const settings = state as GameSettings;
    const orientation = useOrientation();

    // Laad opgeslagen state — enkel als de instellingen overeenkomen
    const savedState: PersistedState | null = (() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed: PersistedState = JSON.parse(raw);
            // Controleer of het dezelfde match is (zelfde spelers + instellingen)
            if (
                parsed.settings.startScore === settings.startScore &&
                parsed.settings.bestOf === settings.bestOf &&
                JSON.stringify(parsed.settings.players) === JSON.stringify(settings.players)
            ) {
                // Alleen herstellen als er al daadwerkelijk iets gespeeld is
                const hasProgress = parsed.history && parsed.history.length > 0;
                if (hasProgress) return parsed;
            }
            return null;
        } catch { return null; }
    })();

    const isPlayingBot = settings.players.some(p => p.toLowerCase().includes('bot'));

    const [gameStarted, setGameStarted] = useState<boolean>(
        savedState?.gameStarted ?? isPlayingBot
    );
    const [scores, setScores] = useState<number[]>(
        savedState?.scores ?? settings.players.map(() => Number(settings.startScore))
    );
    const [currentPlayer, setCurrentPlayer] = useState<number>(savedState?.currentPlayer ?? 0);
    const [legStarter, setLegStarter] = useState<number>(savedState?.legStarter ?? 0);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<{ player: number; score: number }[]>(savedState?.history ?? []);
    const [legsWon, setLegsWon] = useState<number[]>(savedState?.legsWon ?? [0, 0]);
    const [legsHistory, setLegsHistory] = useState<{ player: number; score: number }[][]>(savedState?.legsHistory ?? []);
    const [matchHistory, setMatchHistory] = useState<{ player: number; score: number }[]>(savedState?.matchHistory ?? []);

    // Automatisch persisteren bij elke state wijziging
    useEffect(() => {
        if (!gameStarted) return;
        try {
            const state: PersistedState = {
                gameStarted,
                scores,
                currentPlayer,
                legStarter,
                history,
                legsWon,
                legsHistory,
                matchHistory,
                settings,
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {}
    }, [gameStarted, scores, currentPlayer, legStarter, history, legsWon, legsHistory, matchHistory]);

    const handleStartGame = (startingPlayer: number) => {
        setCurrentPlayer(startingPlayer);
        setLegStarter(startingPlayer);
        setGameStarted(true);
    };

    if (!gameStarted && !isPlayingBot) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <div className="text-center space-y-8 p-8 max-w-md w-full">
                    <div>
                        <h1 className="text-4xl font-bold mb-2">{settings.players[0]}</h1>
                        <p className="text-2xl text-muted-foreground">vs</p>
                        <h1 className="text-4xl font-bold mt-2">{settings.players[1]}</h1>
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

    const sharedProps = {
        settings,
        scores,
        currentPlayer,
        legStarter,
        setLegStarter,
        input,
        setInput,
        setScores,
        setCurrentPlayer,
        history,
        setHistory,
        legsWon,
        setLegsWon,
        initialLegsHistory: legsHistory,
        initialMatchHistory: matchHistory,
        onStateChange: (newLegsHistory: any[][], newMatchHistory: any[]) => {
            setLegsHistory(newLegsHistory);
            setMatchHistory(newMatchHistory);
        },
    };

    return (
        <div className="w-full h-full">
            {orientation === "portrait" ? (
                <PortraitView {...sharedProps} />
            ) : (
                <LandscapeView {...sharedProps} />
            )}
        </div>
    );
}