import { GameSettings } from "@/types/GameSettings";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button"

type LandscapeProps = {
    settings: GameSettings;
    scores: number[];
    currentPlayer: number;
    input: string;
    setInput: React.Dispatch<React.SetStateAction<string>>;
    setScores: React.Dispatch<React.SetStateAction<number[]>>;
    setCurrentPlayer: React.Dispatch<React.SetStateAction<number>>;
    history: { player: number; score: number }[];
    setHistory: React.Dispatch<React.SetStateAction<{ player: number; score: number }[]>>;
    legsWon: number[];
    setLegsWon: React.Dispatch<React.SetStateAction<number[]>>;
    onThrow?: (score: number) => void; // ← ADDED for Challenge mode
};

export default function LandscapeView({
    settings,
    scores,
    currentPlayer,
    input,
    setInput,
    setScores,
    setCurrentPlayer,
    history,
    setHistory,
    legsWon,
    setLegsWon,
    onThrow, // ← ADDED
}: LandscapeProps) {
    const navigate = useNavigate();

    const legsToWin = Math.ceil(Number(settings.bestOf) / 2);

    const [editing, setEditing] = useState<{ index: number } | null>(null);
    const impossibleScores = [163, 166, 169, 172, 173, 175, 176, 178, 179];
    const [inputError, setInputError] = useState(false);
    const [legsHistory, setLegsHistory] = useState<any[]>([]);
    const [matchHistory, setMatchHistory] = useState<any[]>([]);

    // Check if in Challenge mode
    const isChallengeMode = !!onThrow;

    // -----------------------------
    // HELPERS
    // -----------------------------
    function recalcScoresFromHistory(updatedHistory: { player: number; score: number }[]) {
        const start = Number(settings.startScore);
        const newScores = Array(settings.players.length).fill(start) as number[];

        for (const h of updatedHistory) {
            if (h.player in newScores) {
                newScores[h.player] -= h.score;
            }
        }

        return newScores;
    }

    function updateThrow(historyIndex: number, newScore: number) {
        if (historyIndex < 0 || historyIndex >= history.length) return;
        if (isNaN(newScore) || newScore < 0 || newScore > 180) return;

        const updatedHistory = [...history];
        updatedHistory[historyIndex] = {
            ...updatedHistory[historyIndex],
            score: newScore,
        };

        setHistory(updatedHistory);
        const recalculatedScores = recalcScoresFromHistory(updatedHistory);
        setScores(recalculatedScores);
    }

    // -----------------------------
    // KEYPAD LOGICA
    // -----------------------------
    function handleNumber(n: string) {
        setInputError(false);
        if (input.length < 3) {
            setInput(input + n);
        }
    }

    function handleDelete() {
        setInputError(false);
        setInput(input.slice(0, -1));
    }

    function handleSubmit() {
        // EDITING MODE
        if (editing !== null) {
            if (input === "") return;
            const newScore = Number(input);
            if (isNaN(newScore) || newScore < 0 || newScore > 180) return;

            updateThrow(editing.index, newScore);
            setEditing(null);
            setInput("");
            return;
        }

        // NORMALE INVOER
        const score = Number(input);

        if (
            input === "" ||
            score > 180 ||
            score > scores[currentPlayer] ||
            impossibleScores.includes(score)
        ) {
            setInputError(true);
            return;
        }

        // ✅ CHALLENGE MODE - send to API
        if (isChallengeMode) {
            onThrow!(score);
            setInput("");
            return;
        }

        // QUICK GAME MODE - local logic
        const newScore = scores[currentPlayer] - score;

        // BUST RULES
        if (newScore < 0 || newScore === 1) {
            setInput("");
            setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            return;
        }

        const throwEntry = { player: currentPlayer, score };
        const updatedHistory = [...history, throwEntry];
        setHistory(updatedHistory);
        setMatchHistory(prev => [...prev, throwEntry]);

        const updatedScores = [...scores];
        updatedScores[currentPlayer] = newScore;
        setScores(updatedScores);

        // WIN LEG
        if (newScore === 0) {
            const updatedLegs = [...legsWon];
            updatedLegs[currentPlayer]++;
            setLegsWon(updatedLegs);

            const newLegsHistory = [...legsHistory, updatedHistory];
            setLegsHistory(newLegsHistory);

            const newMatchHistory = [...matchHistory, throwEntry];
            setMatchHistory(newMatchHistory);

            // MATCH WIN?
            if (updatedLegs[currentPlayer] >= legsToWin) {
                navigate("/endgame", {
                    state: {
                        winner: settings.players[currentPlayer],
                        settings,
                        legsWon: updatedLegs,
                        scores: updatedScores,
                        history: newMatchHistory,
                        legsHistory: newLegsHistory,
                    },
                });
                return;
            }

            // NIEUWE LEG
            setScores([Number(settings.startScore), Number(settings.startScore)]);
            setHistory([]);
            setInput("");
            setCurrentPlayer(0);
            return;
        }

        // VOLGENDE SPELER
        setCurrentPlayer((currentPlayer + 1) % settings.players.length);
        setInput("");
    }

    function handleQuickScore(score: number) {
        setInput(String(score));

        if (score > scores[currentPlayer] || impossibleScores.includes(score)) {
            setInput("");
            return;
        }

        // ✅ CHALLENGE MODE
        if (isChallengeMode) {
            setTimeout(() => {
                onThrow!(score);
                setInput("");
            }, 500);
            return;
        }

        // QUICK GAME MODE
        const newScore = scores[currentPlayer] - score;

        if (newScore < 0 || newScore === 1) {
            setTimeout(() => {
                setInput("");
                setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            }, 500);
            return;
        }

        const updatedScores = [...scores];
        updatedScores[currentPlayer] = newScore;
        setScores(updatedScores);

        const throwEntry = { player: currentPlayer, score };
        const updatedHistory = [...history, throwEntry];
        setHistory(updatedHistory);

        const updatedMatchHistory = [...matchHistory, throwEntry];
        setMatchHistory(updatedMatchHistory);

        if (newScore === 0) {
            const updatedLegs = [...legsWon];
            updatedLegs[currentPlayer]++;
            setLegsWon(updatedLegs);

            const updatedLegsHistory = [...legsHistory, updatedHistory];
            setLegsHistory(updatedLegsHistory);

            if (updatedLegs[currentPlayer] >= legsToWin) {
                navigate("/endgame", {
                    state: {
                        winner: settings.players[currentPlayer],
                        settings,
                        legsWon: updatedLegs,
                        scores: updatedScores,
                        history: updatedMatchHistory,
                        legsHistory: updatedLegsHistory,
                    },
                });
                return;
            }

            setScores([Number(settings.startScore), Number(settings.startScore)]);
            setHistory([]);
            setInput("");
            setCurrentPlayer(0);
            return;
        }

        setTimeout(() => {
            setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            setInput("");
        }, 500);
    }

    function getLegAverage(playerIndex: number) {
        const start = Number(settings.startScore);
        const scored = start - scores[playerIndex];
        const dartsThrown = history.filter(h => h.player === playerIndex).length * 3;

        if (dartsThrown === 0) return 0;
        return ((scored / dartsThrown) * 3).toFixed(2);
    }

    function throwBotScore() {
        const avg = settings.botAverage ?? 60;
        const variation = Math.floor(Math.random() * 30) - 15;
        let score = avg + variation;

        score = Math.max(0, Math.min(180, score));
        score = Math.min(score, scores[currentPlayer]);

        if (impossibleScores.includes(score)) {
            score -= 1;
        }

        handleQuickScore(score);
    }

    useEffect(() => {
        if (settings.players[currentPlayer] !== "DartBot") return;

        const timer = setTimeout(() => {
            throwBotScore();
        }, 600);

        return () => clearTimeout(timer);
    }, [currentPlayer]);

    // -----------------------------
    // RENDER
    // -----------------------------
    return (
        <div className="flex flex-row w-full h-full p-4 gap-6">
            {/* LINKERKOLOM */}
            <div className="flex flex-col w-2/3 justify-between h-[calc(100vh-6rem)] relative">
                {/* INPUT OVERLAY */}
                {input && !editing && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-40 flex items-center justify-center rounded-lg">
                        <div
                            className={`text-[20rem] font-bold font-mono ${inputError ? "text-red-500" : "text-white"
                                }`}
                        >
                            {input}
                        </div>
                    </div>
                )}

                <div className="mb-4">
                    <h2 className="text-xl font-bold text-center">BO{settings.bestOf}</h2>
                </div>

                <div className="flex gap-4">
                    {settings.players.map((player, index) => (
                        <div
                            key={index}
                            className={`rounded-xl shadow p-6 flex flex-col gap-4 w-full ${index === currentPlayer ? "bg-red-600" : "bg-secondary"
                                }`}
                        >
                            <h2 className="text-2xl font-bold">{player}</h2>

                            <div className="flex items-center justify-between">
                                <p className="text-7xl font-bold">{scores[index]}</p>
                                <p className="text-3xl font-semibold bg-primary text-secondary px-4 py-1 rounded">
                                    {legsWon[index]}
                                </p>
                            </div>

                            <div className="text-gray-500 text-sm">
                                Leg Avg: {getLegAverage(index)}
                            </div>
                        </div>
                    ))}
                </div>

                {/* EDIT MODAL */}
                {editing && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-40 flex items-center justify-center rounded-lg">
                        <div className="bg-white dark:bg-sidebar p-6 rounded-xl shadow-xl w-80 text-center pointer-events-auto">
                            <h2 className="text-xl font-bold mb-4">
                                Nieuwe score ingeven via toetsenbord
                            </h2>

                            <p className="text-lg mb-2">
                                Huidige waarde: <b>{history[editing.index]?.score ?? "-"}</b>
                            </p>

                            <p className="text-gray-500 mb-6">
                                Tik een nieuwe score in op het toetsenbord rechts en druk op OK.
                            </p>

                            <p className="text-4xl font-bold mb-4 bg-backgroundMuted py-4 rounded-xl">
                                {input || 0}
                            </p>

                            <div className="flex justify-between">
                                <Button
                                    className="px-4 py-2 rounded"
                                    variant="ghost"
                                    onClick={() => {
                                        setEditing(null);
                                        setInput("");
                                    }}
                                >
                                    Annuleren
                                </Button>

                                <Button
                                    className="px-4 py-2"
                                    onClick={handleSubmit}
                                >
                                    Bevestigen
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* SCORE HISTORY */}
                <div className="h-full p-4 overflow-y-auto no-scrollbar">
                    {Array.from({ length: Math.ceil(history.length / 2) })
                        .map((_, roundIndex) => roundIndex)
                        .reverse()
                        .map((roundIndex) => {

                            // Pak maximaal 2 entries voor deze ronde
                            const roundEntries = history.slice(roundIndex * 2, roundIndex * 2 + 2);

                            // Zoek entries per speler
                            const p1Entry = roundEntries.find(e => e.player === 0);
                            const p2Entry = roundEntries.find(e => e.player === 1);

                            // Scores opnieuw berekenen
                            let p1Score = Number(settings.startScore);
                            let p2Score = Number(settings.startScore);

                            for (let i = 0; i < history.length; i++) {
                                const h = history[i];
                                if (h.player === 0) p1Score -= h.score;
                                if (h.player === 1) p2Score -= h.score;
                                if (i >= roundIndex * 2 + 1) break;
                            }

                            const darts = (roundIndex + 1) * 3;

                            return (
                                <div
                                    key={roundIndex}
                                    className="grid grid-cols-5 gap-2 border-b py-4 text-sm items-center"
                                >
                                    {/* PLAYER 1 SCORE */}
                                    <span
                                        className="text-center text-5xl cursor-pointer hover:text-red-600"
                                        onClick={() => {
                                            if (!p1Entry || isChallengeMode) return;
                                            setEditing({ index: history.indexOf(p1Entry) });
                                            setInput("");
                                        }}
                                    >
                                        {p1Entry?.score ?? "-"}
                                    </span>

                                    <span className="text-center font-semibold text-5xl">
                                        {p1Score}
                                    </span>

                                    {/* DARTS */}
                                    <span className="text-center font-semibold text-4xl text-gray-300 dark:text-gray-700">
                                        {darts}
                                    </span>

                                    {/* PLAYER 2 SCORE */}
                                    <span
                                        className="text-center text-5xl cursor-pointer hover:text-red-600"
                                        onClick={() => {
                                            if (!p2Entry || isChallengeMode) return;
                                            setEditing({ index: history.indexOf(p2Entry) });
                                            setInput("");
                                        }}
                                    >
                                        {p2Entry?.score ?? "-"}
                                    </span>

                                    <span className="text-center font-semibold text-5xl">
                                        {p2Entry ? p2Score : ""}
                                    </span>
                                </div>
                            );
                        })}
                </div>

                {/* QUICK SCORES */}
                <div className="flex gap-2">
                    {[45, 57, 60, 85, 100, 140, 180].map((score) => (
                        <button
                            key={score}
                            onClick={() => handleQuickScore(score)}
                            className="bg-secondary py-4 px-4 rounded-lg font-semibold w-full text-primary"
                        >
                            {score}
                        </button>
                    ))}
                </div>
            </div>

            {/* RECHTERKOLOM — TOETSENBORD */}
            <div className="flex flex-col w-1/3 items-center justify-between h-[calc(100vh-6rem)]">
                <div className="grid grid-cols-3 gap-2 w-full h-full">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                        <button
                            key={n}
                            onClick={() => handleNumber(n)}
                            className="bg-secondary text-primary py-4 rounded-lg text-2xl font-bold"
                        >
                            {n}
                        </button>
                    ))}

                    <button
                        onClick={handleDelete}
                        className="bg-red-600 text-white py-4 rounded-lg text-xl font-bold"
                    >
                        DEL
                    </button>

                    <button
                        onClick={() => handleNumber("0")}
                        className="bg-secondary text-primary py-4 rounded-lg text-2xl font-bold"
                    >
                        0
                    </button>

                    <button
                        onClick={handleSubmit}
                        className="bg-green-600 text-white py-4 rounded-lg text-xl font-bold"
                    >
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}