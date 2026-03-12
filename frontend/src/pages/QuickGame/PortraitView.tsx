import { GameSettings } from "@/types/GameSettings";
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Delete, Check, Zap, Target } from "lucide-react";
import { IMPOSSIBLE_SCORES, canFinishIn1, canFinishIn2, canFinishIn3, canCheckout } from "@/lib/dartUtils";

type PortraitProps = {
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
    fullscreen?: boolean;
    initialLegsHistory?: any[][];
    initialMatchHistory?: any[];
    onStateChange?: (legsHistory: any[][], matchHistory: any[]) => void;
    onLegFinished?: (legHistory: { player: number; score: number }[]) => void;
    onMatchFinished?: (payload: { winner: string; legsWon: number[]; matchHistory: any[]; legsHistory: any[][]; checkoutDarts: number }) => void;
};

export default function PortraitView({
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
    fullscreen = false,
    initialLegsHistory,
    initialMatchHistory,
    onStateChange,
    onLegFinished,
    onMatchFinished,
}: PortraitProps) {
    const navigate = useNavigate();

    const legsToWin = Math.ceil(Number(settings.bestOf) / 2);

    const bottomAreaRef = useRef<HTMLDivElement>(null);
    const [bottomHeight, setBottomHeight] = useState(0);

    useEffect(() => {
        if (bottomAreaRef.current) {
            setBottomHeight(bottomAreaRef.current.offsetHeight);
        }
    }, [input, history]);

    const [editing, setEditing] = useState<{ index: number } | null>(null);
    const [inputError, setInputError] = useState(false);
    const [legsHistory, setLegsHistory] = useState<any[]>(initialLegsHistory ?? []);
    const [matchHistory, setMatchHistory] = useState<any[]>(initialMatchHistory ?? []);

    const [checkoutPending, setCheckoutPending] = useState<{
        score: number;
        isQuickScore: boolean;
    } | null>(null);

    // Notify parent wanneer legsHistory of matchHistory verandert
    useEffect(() => {
        onStateChange?.(legsHistory, matchHistory);
    }, [legsHistory, matchHistory]);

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
        setScores(recalcScoresFromHistory(updatedHistory));
    }

    function handleNumber(n: string) {
        setInputError(false);
        if (input.length < 3) setInput(input + n);
    }

    function handleDelete() {
        setInputError(false);
        setInput(input.slice(0, -1));
    }

    function finishLeg(score: number, dartsUsed: number, updatedHistoryParam?: { player: number; score: number }[]) {
        const throwEntry = { player: currentPlayer, score };
        const updatedHistory = updatedHistoryParam ?? [...history, throwEntry];
        if (!updatedHistoryParam) {
            setHistory(updatedHistory);
            setMatchHistory(prev => [...prev, throwEntry]);
        }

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

        onLegFinished?.(updatedHistory);

        if (updatedLegs[currentPlayer] >= legsToWin) {
            if (onMatchFinished) {
                onMatchFinished({
                    winner: settings.players[currentPlayer],
                    legsWon: updatedLegs,
                    matchHistory: newLegsHistory.flat(),
                    legsHistory: newLegsHistory,
                    checkoutDarts: dartsUsed,
                });
            } else {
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
            }
            return;
        }

        const nextStarter = (legStarter + 1) % settings.players.length;
        setLegStarter(nextStarter);
        setScores([Number(settings.startScore), Number(settings.startScore)]);
        setHistory([]);
        setInput("");
        setCurrentPlayer(nextStarter);
    }

    function handleSubmitWithValue(score: number) {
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

        if (input === "" || score > 180 || score > scores[currentPlayer] || IMPOSSIBLE_SCORES.includes(score)) {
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
        if (score === 0) {
            setInput("Bust");
            setTimeout(() => {
                setInput("");
                setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            }, 500);
            return;
        }

        setInput(String(score));

        if (score > scores[currentPlayer] || IMPOSSIBLE_SCORES.includes(score)) {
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
        setMatchHistory(prev => [...prev, throwEntry]);

        setTimeout(() => {
            setCurrentPlayer((currentPlayer + 1) % settings.players.length);
            setInput("");
        }, 500);
    }

    function handleBust() {
        const throwEntry = { player: currentPlayer, score: 0 };
        const updatedHistory = [...history, throwEntry];
        setHistory(updatedHistory);
        setMatchHistory(prev => [...prev, throwEntry]);
        setCurrentPlayer((currentPlayer + 1) % settings.players.length);
    }

    function getLegAverage(playerIndex: number) {
        const start = Number(settings.startScore);
        const scored = start - scores[playerIndex];
        const dartsThrown = history.filter(h => h.player === playerIndex).length * 3;
        if (dartsThrown === 0) return "0.00";
        return ((scored / dartsThrown) * 3).toFixed(2);
    }

    function throwBotScore() {
        const avg = settings.botAverage ?? 60;
        const variation = Math.floor(Math.random() * 30) - 15;
        let score = avg + variation;
        score = Math.max(0, Math.min(180, score));
        score = Math.min(score, scores[currentPlayer]);
        if (IMPOSSIBLE_SCORES.includes(score)) score -= 1;

        // Bot checkt uit — geen modal, direct finishLeg met willekeurig aantal darts
        if (score === scores[currentPlayer] && score > 0) {
            const dartsUsed = score <= 40 && score % 2 === 0 ? 1 : score <= 110 ? 2 : 3;
            setTimeout(() => {
                setInput(String(score));
                setTimeout(() => {
                    setInput("");
                    finishLeg(score, dartsUsed);
                }, 500);
            }, 600);
            return;
        }

        handleQuickScore(score);
    }

    useEffect(() => {
        if (settings.players[currentPlayer] !== "DartBot") return;
        const timer = setTimeout(() => { throwBotScore(); }, 600);
        return () => clearTimeout(timer);
    }, [currentPlayer, scores[currentPlayer]]);

    return (
        <div
            className={`flex flex-col w-full max-w-full p-3 gap-3 relative overflow-x-hidden overflow-y-hidden ${fullscreen ? 'h-[100dvh]' : 'h-full'}`}
        >

            {/* CHECKOUT MODAL */}
            {checkoutPending && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
                        <div className="text-5xl mb-4">🎯</div>
                        <h2 className="text-2xl font-bold mb-2">Uitgegooid!</h2>
                        <p className="text-muted-foreground mb-6">Met hoeveel pijlen heb je uitgesmeten?</p>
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
                                        className={`w-20 h-20 rounded-xl text-3xl font-bold transition-all ${isDisabled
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

            {/* INPUT OVERLAY */}
            {input && !editing && !checkoutPending && (
                <div
                    className="absolute left-0 right-0 flex items-center justify-center z-40"
                    style={{ top: 0, bottom: Math.max(0, bottomHeight + 30) }}
                >
                    <div
                        className={`bg-black/80 backdrop-blur-sm rounded-2xl px-10 py-6 shadow-2xl border cursor-pointer select-none transition-all active:scale-95 ${inputError ? 'border-red-500' : 'border-white/10'}`}
                        onClick={() => {
                            const remaining = Number(input);
                            if (isNaN(remaining) || remaining < 0 || remaining >= scores[currentPlayer]) return;
                            const thrown = scores[currentPlayer] - remaining;
                            if (thrown <= 0 || thrown > 180 || IMPOSSIBLE_SCORES.includes(thrown)) return;
                            setInput(String(thrown));
                            setTimeout(() => handleSubmitWithValue(thrown), 0);
                        }}
                    >
                        <div className={`text-7xl font-black font-mono tracking-widest ${inputError ? "text-red-400" : "text-white"}`}>
                            {input}
                        </div>
                        {(() => {
                            const remaining = Number(input);
                            const thrown = scores[currentPlayer] - remaining;
                            if (!isNaN(remaining) && remaining >= 0 && remaining < scores[currentPlayer] && thrown > 0 && thrown <= 180 && !IMPOSSIBLE_SCORES.includes(thrown)) {
                                return <div className="text-center text-xs text-white/40 mt-1">= {thrown} gegooid</div>;
                            }
                            return null;
                        })()}
                    </div>
                </div>
            )}

            {/* EDIT OVERLAY */}
            {editing && (
                <div
                    className="absolute left-0 right-0 bg-black/80 backdrop-blur-sm z-40 flex items-center justify-center rounded-lg"
                    style={{ top: 0, bottom: Math.max(0, bottomHeight + 30) }}
                >
                    <div className="bg-background border p-6 rounded-xl shadow-xl w-80 text-center pointer-events-auto">
                        <h2 className="text-xl font-bold mb-4">Score aanpassen</h2>
                        <p className="text-muted-foreground mb-2">Huidige waarde: <b>{history[editing.index]?.score ?? "-"}</b></p>
                        <p className="text-4xl font-bold mb-4 bg-muted py-4 rounded-xl">{input || "0"}</p>
                        <div className="flex justify-between gap-2">
                            <Button variant="ghost" onClick={() => { setEditing(null); setInput(""); }}>Annuleren</Button>
                            <Button onClick={handleSubmit}>Bevestigen</Button>
                        </div>
                    </div>
                </div>
            )}

            {/* SCOREBORD */}
            <div className="flex flex-row gap-3 w-full min-w-0 shrink-0">
                {settings.players.map((player, index) => {
                    const isActive = index === currentPlayer;
                    return (
                        <div
                            key={index}
                            className={`relative rounded-2xl p-3 flex flex-col gap-1 min-w-0 flex-1 transition-all overflow-hidden ${isActive
                                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                                    : "bg-muted/50 text-foreground"
                                }`}
                        >
                            {isActive && (
                                <div className="absolute top-3 right-3">
                                    <Zap className="w-4 h-4 text-white/60" />
                                </div>
                            )}
                            <div className="flex items-center gap-2 min-w-0 pr-6">
                                <div className="min-w-0 overflow-hidden">
                                    <p className={`font-bold text-2xl truncate ${isActive ? 'text-white' : 'text-foreground'}`}>{player}</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <p className={`text-6xl font-black w-fit tracking-tight leading-none mt-1 truncate ${isActive ? 'text-white' : 'text-foreground'}`}>
                                    {scores[index]}
                                </p>
                                <span className={`text-2xl px-4 w-fit py-0.5 rounded-full font-semibold ${isActive ? 'bg-white/20 text-white' : 'bg-muted-foreground/20 text-muted-foreground'}`}>
                                    {legsWon[index]}
                                </span>
                            </div>

                            <div className={`flex items-center gap-1 text-xs min-w-0 ${isActive ? 'text-white/70' : 'text-muted-foreground'}`}>
                                <Target className="w-3 h-3 shrink-0" />
                                <span className="truncate text-xl">Gem: {getLegAverage(index)}</span>
                            </div>

                            {isActive && (
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/30 rounded-b-2xl">
                                    <div
                                        className="h-full bg-white rounded-b-2xl transition-all"
                                        style={{ width: `${Math.max(5, 100 - (scores[index] / Number(settings.startScore)) * 100)}%` }}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* HISTORY */}
            <div className="rounded-xl flex-1 overflow-y-auto overflow-x-hidden no-scrollbar min-h-0">
                <div className="grid grid-cols-5 px-2 py-2 border-b bg-muted/30 sticky top-0">
                    <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground col-span-1 text-left truncate">{settings.players[0].toUpperCase()}</span>
                    <span className="col-span-1" />
                    <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground col-span-1 text-center">RND</span>
                    <span className="col-span-1" />
                    <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground col-span-1 text-right truncate">{settings.players[1]?.toUpperCase()}</span>
                </div>

                {history.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-24 gap-2 text-muted-foreground/30">
                        <Target className="w-8 h-8" />
                        <p className="text-xs uppercase tracking-widest font-semibold">Match History</p>
                    </div>
                ) : (
                    (() => {
                        const rounds: { p0?: { score: number; histIndex: number }; p1?: { score: number; histIndex: number } }[] = [];

                        history.forEach((entry, i) => {
                            const countBefore = history.slice(0, i).filter(h => h.player === entry.player).length;
                            if (!rounds[countBefore]) rounds[countBefore] = {};
                            if (entry.player === 0) {
                                rounds[countBefore].p0 = { score: entry.score, histIndex: i };
                            } else {
                                rounds[countBefore].p1 = { score: entry.score, histIndex: i };
                            }
                        });

                        let running0 = Number(settings.startScore);
                        let running1 = Number(settings.startScore);
                        const roundRemainders = rounds.map(round => {
                            if (round.p0) running0 -= round.p0.score;
                            if (round.p1) running1 -= round.p1.score;
                            return { r0: running0, r1: running1 };
                        });

                        return [...rounds].reverse().map((round, reversedIndex) => {
                            const roundIndex = rounds.length - 1 - reversedIndex;
                            const rem = roundRemainders[roundIndex];
                            const rnd = roundIndex + 1;

                            return (
                                <div key={roundIndex} className="grid grid-cols-5 px-2 py-2 border-b items-center hover:bg-muted/20 transition-colors">
                                    <div className="flex items-center gap-4 min-w-0">
                                        <span
                                            className="text-5xl font-black cursor-pointer hover:text-red-500 transition-colors shrink-0"
                                            onClick={() => {
                                                if (!round.p0 || isChallengeMode) return;
                                                setEditing({ index: round.p0.histIndex });
                                                setInput("");
                                            }}
                                        >
                                            {round.p0?.score ?? "-"}
                                        </span>
                                        <span className="text-3xl font-semibold text-muted-foreground">{round.p0 ? rem.r0 : ""}</span>
                                    </div>
                                    <span />
                                    <div className="flex justify-center">
                                        <span className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-xl font-bold text-muted-foreground shrink-0">
                                            {rnd}
                                        </span>
                                    </div>
                                    <span />
                                    <div className="flex items-center gap-4 justify-end min-w-0">
                                        <span className="text-3xl font-semibold text-muted-foreground">{round.p1 ? rem.r1 : ""}</span>
                                        <span
                                            className="text-5xl font-black cursor-pointer hover:text-red-500 transition-colors shrink-0"
                                            onClick={() => {
                                                if (!round.p1 || isChallengeMode) return;
                                                setEditing({ index: round.p1.histIndex });
                                                setInput("");
                                            }}
                                        >
                                            {round.p1?.score ?? ""}
                                        </span>
                                    </div>
                                </div>
                            );
                        });
                    })()
                )}
            </div>

            {/* QUICK SCORES + KEYPAD */}
            <div ref={bottomAreaRef} className="flex flex-col gap-2 shrink-0 relative mt-auto min-w-0">
                {disabled && (
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-lg">
                        <div className="text-center">
                            <p className="text-xl font-bold">Niet jouw beurt</p>
                            <p className="text-sm text-muted-foreground mt-2">Wachten op tegenstander...</p>
                        </div>
                    </div>
                )}

                <div className="flex gap-1 border-b pb-2">
                    {canCheckout(scores[currentPlayer]) && (
                        <button
                            onClick={handleBust}
                            className="flex-1 bg-yellow-100 dark:bg-yellow-950 border border-yellow-600 text-yellow-600 py-2 rounded-lg font-bold text-xs transition-all active:scale-95"
                        >
                            Bust
                        </button>
                    )}
                    {[45, 57, 60, 85, 100, 140, 180]
                        .filter(score => score <= scores[currentPlayer])
                        .map((score) => (
                            <button
                                key={score}
                                onClick={() => handleQuickScore(score)}
                                className="flex-1 bg-red-700 hover:bg-red-900 text-white py-2 rounded-lg font-bold text-xs transition-all active:scale-95"
                            >
                                {score}
                            </button>
                        ))}
                    {canCheckout(scores[currentPlayer]) && (
                        <button
                            onClick={() => {
                                setTimeout(() => {
                                    setCheckoutPending({ score: scores[currentPlayer], isQuickScore: true });
                                    setInput("");
                                }, 300);
                            }}
                            className="flex-1 bg-green-100 border dark:bg-green-950 dark:text-green-400 border-green-700 text-green-700 py-2 rounded-lg font-medium text-xs transition-all active:scale-95"
                        >
                            Shot {scores[currentPlayer]}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-3 gap-2 w-full">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                        <button
                            key={n}
                            onClick={() => handleNumber(n)}
                            className="bg-muted hover:bg-muted/70 text-foreground py-4 rounded-xl text-xl font-black transition-all active:scale-95"
                        >
                            {n}
                        </button>
                    ))}
                    <button
                        onClick={handleDelete}
                        className="bg-red-600 hover:bg-red-700 text-white py-4 rounded-xl flex items-center justify-center transition-all active:scale-95"
                    >
                        <Delete className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => handleNumber("0")}
                        className="bg-muted hover:bg-muted/70 text-foreground py-4 rounded-xl text-xl font-black transition-all active:scale-95"
                    >
                        0
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl flex items-center justify-center transition-all active:scale-95"
                    >
                        <Check className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}