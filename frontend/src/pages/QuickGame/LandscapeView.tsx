import { GameSettings } from "@/types/GameSettings";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button"

type LandscapeProps = {
    settings: GameSettings;
    scores: number[];
    currentPlayer: number;
    legStarter: number;
    setLegStarter: React.Dispatch<React.SetStateAction<number>>;
    input: string;
    setInput: React.Dispatch<React.SetStateAction<string>>;
    setScores: React.Dispatch<React.SetStateAction<number[]>>;
    setCurrentPlayer: React.Dispatch<React.SetStateAction<number>>;
    history: { player: number; score: number }[];
    setHistory: React.Dispatch<React.SetStateAction<{ player: number; score: number }[]>>;
    legsWon: number[];
    setLegsWon: React.Dispatch<React.SetStateAction<number[]>>;
    onThrow?: (score: number, dartsUsed?: number) => void;
    disabled?: boolean;
};

export default function LandscapeView({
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
    onThrow,
    disabled = false,
}: LandscapeProps) {
    const navigate = useNavigate();

    const legsToWin = Math.ceil(Number(settings.bestOf) / 2);

    const [editing, setEditing] = useState<{ index: number } | null>(null);
    const impossibleScores = [163, 166, 169, 172, 173, 175, 176, 178, 179];
    const [inputError, setInputError] = useState(false);
    const [legsHistory, setLegsHistory] = useState<any[]>([]);
    const [matchHistory, setMatchHistory] = useState<any[]>([]);

    const [checkoutPending, setCheckoutPending] = useState<{
        score: number;
        isQuickScore: boolean;
    } | null>(null);

    const throwableScores = new Set<number>([
        1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,
        21,22,24,25,26,27,28,30,32,33,34,36,38,39,40,
        42,45,48,50,51,54,57,60,
    ]);

    function canFinishIn1(score: number): boolean {
        return (score >= 2 && score <= 40 && score % 2 === 0) || score === 50;
    }

    function canFinishIn2(score: number): boolean {
        if (canFinishIn1(score)) return true;
        for (const x of throwableScores) {
            const rest = score - x;
            if (rest >= 2 && canFinishIn1(rest)) return true;
        }
        return false;
    }

    function canFinishIn3(score: number): boolean {
        if (canFinishIn2(score)) return true;
        for (const x of throwableScores) {
            const rest = score - x;
            if (rest >= 2 && canFinishIn2(rest)) return true;
        }
        return false;
    }

    function canCheckout(score: number): boolean {
        if (score < 2 || score > 170) return false;
        return canFinishIn3(score);
    }

    const isChallengeMode = !!onThrow;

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
        updatedHistory[historyIndex] = { ...updatedHistory[historyIndex], score: newScore };
        setHistory(updatedHistory);
        const recalculatedScores = recalcScoresFromHistory(updatedHistory);
        setScores(recalculatedScores);
    }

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

    function finishLeg(score: number, dartsUsed: number) {
        const throwEntry = { player: currentPlayer, score };
        const updatedHistory = [...history, throwEntry];
        setHistory(updatedHistory);
        setMatchHistory(prev => [...prev, throwEntry]);

        const updatedScores = [...scores];
        updatedScores[currentPlayer] = 0;
        setScores(updatedScores);

        const updatedLegs = [...legsWon];
        updatedLegs[currentPlayer]++;
        setLegsWon(updatedLegs);

        const newLegsHistory = [...legsHistory, updatedHistory];
        setLegsHistory(newLegsHistory);

        const newMatchHistory = [...matchHistory, throwEntry];
        setMatchHistory(newMatchHistory);

        if (updatedLegs[currentPlayer] >= legsToWin) {
            navigate("/endgame", {
                state: {
                    winner: settings.players[currentPlayer],
                    settings,
                    legsWon: updatedLegs,
                    scores: updatedScores,
                    history: newMatchHistory,
                    legsHistory: newLegsHistory,
                    checkoutDarts: dartsUsed,
                },
            });
            return;
        }

        // Volgende leg: de andere speler begint
        const nextStarter = (legStarter + 1) % settings.players.length;
        setLegStarter(nextStarter);
        setScores([Number(settings.startScore), Number(settings.startScore)]);
        setHistory([]);
        setInput("");
        setCurrentPlayer(nextStarter);
    }

    function handleSubmit() {
        if (editing !== null) {
            if (input === "") return;
            const newScore = Number(input);
            if (isNaN(newScore) || newScore < 0 || newScore > 180) return;
            updateThrow(editing.index, newScore);
            setEditing(null);
            setInput("");
            return;
        }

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

        const newScore = scores[currentPlayer] - score;

        if (newScore < 0 || newScore === 1) {
            setInput("");
            if (!isChallengeMode) setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            else onThrow!(score);
            return;
        }

        if (newScore === 0) {
            setInput("");
            setCheckoutPending({ score, isQuickScore: false });
            return;
        }

        if (isChallengeMode) {
            onThrow!(score);
            setInput("");
            return;
        }

        const throwEntry = { player: currentPlayer, score };
        const updatedHistory = [...history, throwEntry];
        setHistory(updatedHistory);
        setMatchHistory(prev => [...prev, throwEntry]);

        const updatedScores = [...scores];
        updatedScores[currentPlayer] = newScore;
        setScores(updatedScores);

        setCurrentPlayer((currentPlayer + 1) % settings.players.length);
        setInput("");
    }

    function handleCheckoutConfirm(dartsUsed: number) {
        if (!checkoutPending) return;
        const { score } = checkoutPending;
        setCheckoutPending(null);
        if (isChallengeMode) {
            onThrow!(score, dartsUsed);
            setInput("");
            return;
        }
        finishLeg(score, dartsUsed);
    }

    function handleQuickScore(score: number) {
        // Bust: score 0 = beurt wisselen zonder punten af te trekken
        if (score === 0) {
            setInput("Bust");
            setTimeout(() => {
                setInput("");
                setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            }, 500);
            return;
        }

        setInput(String(score));

        if (score > scores[currentPlayer] || impossibleScores.includes(score)) {
            setInput("");
            return;
        }

        if (isChallengeMode) {
            setTimeout(() => {
                const newScoreCheck = scores[currentPlayer] - score;
                if (newScoreCheck === 0) {
                    setInput("");
                    setCheckoutPending({ score, isQuickScore: true });
                } else {
                    onThrow!(score);
                    setInput("");
                }
            }, 500);
            return;
        }

        const newScore = scores[currentPlayer] - score;

        if (newScore < 0 || newScore === 1) {
            setTimeout(() => {
                setInput("");
                setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            }, 500);
            return;
        }

        if (newScore === 0) {
            setTimeout(() => {
                setInput("");
                setCheckoutPending({ score, isQuickScore: true });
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

    return (
        <div className="flex flex-row w-full h-full p-4 gap-6">

            {/* CHECKOUT MODAL */}
            {checkoutPending && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
                        <div className="text-5xl mb-4">🎯</div>
                        <h2 className="text-2xl font-bold mb-2">Uitgegooid!</h2>
                        <p className="text-muted-foreground mb-6">
                            Met hoeveel pijlen heb je uitgesmeten?
                        </p>
                        <div className="flex gap-3 justify-center">
                            {[1, 2, 3].map((n) => {
                                const isDisabled =
                                    (n === 1 && !canFinishIn1(checkoutPending.score)) ||
                                    (n === 2 && !canFinishIn2(checkoutPending.score));
                                return (
                                    <button
                                        key={n}
                                        onClick={() => !isDisabled && handleCheckoutConfirm(n)}
                                        disabled={isDisabled}
                                        className={`w-20 h-20 rounded-xl text-3xl font-bold transition-all ${
                                            isDisabled
                                                ? "bg-muted text-muted-foreground opacity-40 cursor-not-allowed"
                                                : "bg-primary text-primary-foreground hover:opacity-90 active:scale-95"
                                        }`}
                                    >
                                        {n}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col w-2/3 justify-between h-[calc(100vh-6rem)] relative">
                {input && !editing && !checkoutPending && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-40 flex items-center justify-center rounded-lg">
                        <div className={`text-[20rem] font-bold font-mono ${inputError ? "text-red-500" : "text-white"}`}>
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
                            className={`rounded-xl shadow p-6 flex flex-col gap-4 w-full ${index === currentPlayer ? "bg-red-600" : "bg-secondary"}`}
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
                                <Button className="px-4 py-2" onClick={handleSubmit}>
                                    Bevestigen
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="h-full p-4 overflow-y-auto no-scrollbar">
                    {Array.from({ length: Math.ceil(history.length / 2) })
                        .map((_, roundIndex) => roundIndex)
                        .reverse()
                        .map((roundIndex) => {
                            const p1Entry = history[roundIndex * 2];
                            const p2Entry = history[roundIndex * 2 + 1];

                            let p1Score = Number(settings.startScore);
                            let p2Score = Number(settings.startScore);

                            for (let i = 0; i <= roundIndex * 2 + 1; i++) {
                                const h = history[i];
                                if (!h) break;
                                if (h.player === 0) p1Score -= h.score;
                                if (h.player === 1) p2Score -= h.score;
                            }

                            const darts = (roundIndex + 1) * 3;

                            return (
                                <div
                                    key={roundIndex}
                                    className="grid grid-cols-5 gap-2 border-b py-4 text-sm items-center"
                                >
                                    <span
                                        className="text-center text-5xl cursor-pointer hover:text-red-600"
                                        onClick={() => {
                                            if (!p1Entry || isChallengeMode) return;
                                            setEditing({ index: roundIndex * 2 });
                                            setInput("");
                                        }}
                                    >
                                        {p1Entry?.score ?? "-"}
                                    </span>
                                    <span className="text-center font-semibold text-5xl">{p1Score}</span>
                                    <span className="text-center font-semibold text-4xl text-gray-300 dark:text-gray-700">{darts}</span>
                                    <span
                                        className="text-center text-5xl cursor-pointer hover:text-red-600"
                                        onClick={() => {
                                            if (!p2Entry || isChallengeMode) return;
                                            setEditing({ index: roundIndex * 2 + 1 });
                                            setInput("");
                                        }}
                                    >
                                        {p2Entry?.score ?? ""}
                                    </span>
                                    <span className="text-center font-semibold text-5xl">
                                        {p2Entry ? p2Score : ""}
                                    </span>
                                </div>
                            );
                        })}
                </div>

                <div className="flex gap-2 justify-between">
                    {!disabled && canCheckout(scores[currentPlayer]) && (
                        <button
                            onClick={() => handleQuickScore(0)}
                            className="bg-yellow-100 dark:bg-yellow-950 border border-yellow-600 text-yellow-600 py-4 px-6 rounded-lg font-bold text-md"
                        >
                            Bust
                        </button>
                    )}
                    {!disabled && [45, 57, 60, 85, 100, 140, 180]
                        .filter(score => score <= scores[currentPlayer])
                        .map((score) => (
                            <button
                                key={score}
                                onClick={() => handleQuickScore(score)}
                                className="bg-secondary py-4 px-4 rounded-lg font-semibold w-full text-primary"
                            >
                                {score}
                            </button>
                        ))}
                    {!disabled && canCheckout(scores[currentPlayer]) && (
                        <button
                            onClick={() => {
                                setTimeout(() => {
                                    setCheckoutPending({ score: scores[currentPlayer], isQuickScore: true });
                                    setInput("");
                                }, 300);
                            }}
                            className="bg-green-100 border dark:bg-green-950 dark:text-green-400 border-green-700 text-green-700 py-4 px-4 rounded-lg font-medium text-md whitespace-nowrap"
                        >
                            Shot {scores[currentPlayer]}
                        </button>
                    )}
                </div>
            </div>

            {/* RECHTERKOLOM — TOETSENBORD */}
            <div className="flex flex-col w-1/3 items-center justify-between h-[calc(100vh-6rem)] relative">
                {disabled && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-lg">
                        <div className="text-center">
                            <p className="text-xl font-bold">Niet jouw beurt</p>
                            <p className="text-sm text-muted-foreground mt-2">Wachten op tegenstander...</p>
                        </div>
                    </div>
                )}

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
                    <button onClick={handleDelete} className="bg-red-600 text-white py-4 rounded-lg text-xl font-bold">DEL</button>
                    <button onClick={() => handleNumber("0")} className="bg-secondary text-primary py-4 rounded-lg text-2xl font-bold">0</button>
                    <button onClick={handleSubmit} className="bg-green-600 text-white py-4 rounded-lg text-xl font-bold">OK</button>
                </div>
            </div>
        </div>
    );
}