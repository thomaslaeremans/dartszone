import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SaveMatch } from "@/services/matchService";
import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";

export default function EndGame() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, refreshUser } = useAuth();
    const hasSaved = useRef(false);

    const {
        winner,
        settings,
        legsWon,
        scores,
        history,
        legsHistory,
        checkoutDarts, // ← aantal pijlen waarmee gewonnen werd
    } = location.state || {};

    if (!winner) {
        navigate("/");
        return null;
    }

    const safeHistory = Array.isArray(history) ? history : [];
    const safeLegsHistory = Array.isArray(legsHistory) ? legsHistory : [];

    // -----------------------------
    // STATISTIEK FUNCTIES
    // -----------------------------

    // Totaal darts gegooid door een speler.
    // De laatste worp (checkout) telt met het exacte aantal pijlen ipv automatisch 3.
    function getDartsThrown(playerIndex: number) {
        const throws = safeHistory.filter((h: any) => h.player === playerIndex);
        if (throws.length === 0) return 0;

        // Controleer of de winnaar deze speler is
        const lastThrow = safeHistory[safeHistory.length - 1];
        const playerWon = lastThrow?.player === playerIndex;

        const regularThrows = playerWon ? throws.length - 1 : throws.length;
        const checkoutDartsCount = playerWon ? (checkoutDarts ?? 3) : 0;

        return regularThrows * 3 + checkoutDartsCount;
    }

    function getMatchAverage(playerIndex: number) {
        const totalScored = safeHistory
            .filter((h: any) => h.player === playerIndex)
            .reduce((sum: number, h: any) => sum + h.score, 0);

        const darts = getDartsThrown(playerIndex);
        if (darts === 0) return "0.00";

        return ((totalScored / darts) * 3).toFixed(2);
    }

    function getFirst9(playerIndex: number) {
        const playerThrows = safeHistory
            .filter((h: any) => h.player === playerIndex)
            .slice(0, 3);

        const firstThree = playerThrows.reduce((sum: number, h: any) => sum + h.score, 0);
        const darts = playerThrows.length * 3;

        if (darts === 0) return "0.00";
        return ((firstThree / darts) * 3).toFixed(2);
    }

    function get180s(playerIndex: number) {
        return safeHistory.filter(
            (h: any) => h.player === playerIndex && h.score === 180
        ).length;
    }

    function get140s(playerIndex: number) {
        return safeHistory.filter(
            (h: any) => h.player === playerIndex && h.score >= 140 && h.score < 180
        ).length;
    }

    function getHighestCheckout(playerIndex: number) {
        let highest = 0;
        for (const leg of safeLegsHistory) {
            if (!Array.isArray(leg) || leg.length === 0) continue;
            const last = leg[leg.length - 1];
            if (last?.player === playerIndex && last?.score > highest) {
                highest = last.score;
            }
        }
        return highest || "–";
    }

    function getLegWinner(leg: any[]) {
        const last = leg[leg.length - 1];
        return settings.players[last.player];
    }

    // Voor leg averages: de laatste leg gebruikt checkoutDarts, eerdere legs tellen altijd 3
    function getLegAverage(leg: any[], playerIndex: number, isLastLeg: boolean) {
        const throws = leg.filter((t: any) => t.player === playerIndex);
        if (throws.length === 0) return "0.00";

        const totalScored = throws.reduce((sum: number, t: any) => sum + t.score, 0);

        const lastThrow = leg[leg.length - 1];
        const playerWon = lastThrow?.player === playerIndex;

        let darts: number;
        if (isLastLeg && playerWon) {
            darts = (throws.length - 1) * 3 + (checkoutDarts ?? 3);
        } else {
            darts = throws.length * 3;
        }

        if (darts === 0) return "0.00";
        return ((totalScored / darts) * 3).toFixed(2);
    }

    // --------------------------------
    // AUTOSAVE MATCH
    // --------------------------------

    useEffect(() => {
        async function autoSave() {
            if (hasSaved.current) return;
            hasSaved.current = true;

            const payload = {
                settings,
                winner,
                legsWon,
                matchHistory: safeHistory,
                legsHistory: safeLegsHistory,
                stats: {
                    averages: [
                        Number(getMatchAverage(0)),
                        Number(getMatchAverage(1))
                    ],
                    first9: [
                        Number(getFirst9(0)),
                        Number(getFirst9(1))
                    ],
                    dartsThrown: [
                        getDartsThrown(0),
                        getDartsThrown(1)
                    ],
                    "180s": [
                        get180s(0),
                        get180s(1)
                    ],
                    "140s": [
                        get140s(0),
                        get140s(1)
                    ],
                    checkoutDarts: checkoutDarts ?? 3,
                },
                players: [
                    { userId: user?.id ?? null, index: 0 },
                    { userId: null, index: 1 }
                ]
            };

            console.log('📤 Saving match...', payload);

            try {
                const response = await SaveMatch(payload);
                console.log("✅ Match saved successfully!", response);
                if (refreshUser) {
                    await refreshUser();
                    console.log("✅ User stats refreshed!");
                }
            } catch (err: any) {
                console.error("❌ Failed to save match:", err);
                console.error("❌ Error details:", err.response?.data);
            }
        }

        autoSave();
    }, []);

    // --------------------------------
    // UI
    // --------------------------------

    return (
        <div className="space-y-6 p-6 w-full max-w-3xl mx-auto">

            {/* INFO BANNER */}
            <div className="flex items-center justify-between">
                <div className="flex gap-2">
                    <p className="py-2 px-4 bg-yellow-200 text-sm rounded border border-yellow-600 text-yellow-700">
                        🏆 {winner}
                    </p>

                    <p className="py-2 px-4 text-sm border rounded font-bold">
                        {settings.startScore}
                    </p>

                    <p className="py-2 px-4 text-sm border rounded font-bold">
                        BO{settings.bestOf}
                    </p>
                </div>
                <Button onClick={() => navigate("/quick-game")}>
                    Nieuw spel
                </Button>
            </div>

            {/* STATISTIEKEN OVERZICHT */}
            <div className="border rounded-lg p-4 bg-backgroundMuted space-y-4">

                <div className="grid grid-cols-3 text-center font-bold text-sm">
                    <p>{settings.players[0]}</p>
                    <p className="text-gray-500">vs</p>
                    <p>{settings.players[1]}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{legsWon[0]}</p>
                    <p className="text-gray-500">Legs</p>
                    <p className="font-semibold">{legsWon[1]}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{getMatchAverage(0)}</p>
                    <p className="text-gray-500">GEM</p>
                    <p className="font-semibold">{getMatchAverage(1)}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{getFirst9(0)}</p>
                    <p className="text-gray-500">Eerste 9</p>
                    <p className="font-semibold">{getFirst9(1)}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{get180s(0)}</p>
                    <p className="text-gray-500">180's</p>
                    <p className="font-semibold">{get180s(1)}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{get140s(0)}</p>
                    <p className="text-gray-500">140's</p>
                    <p className="font-semibold">{get140s(1)}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{getDartsThrown(0)}</p>
                    <p className="text-gray-500">Darts</p>
                    <p className="font-semibold">{getDartsThrown(1)}</p>
                </div>

                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{getHighestCheckout(0)}</p>
                    <p className="text-gray-500">Checkout</p>
                    <p className="font-semibold">{getHighestCheckout(1)}</p>
                </div>
            </div>

            {/* LEGS HISTORY */}
            <div className="space-y-6">
                {safeLegsHistory.map((leg: any[], legIndex: number) => {

                    const legWinner = getLegWinner(leg);
                    const isLastLeg = legIndex === safeLegsHistory.length - 1;
                    const p1Avg = getLegAverage(leg, 0, isLastLeg);
                    const p2Avg = getLegAverage(leg, 1, isLastLeg);

                    return (
                        <div key={legIndex} className="border rounded-lg p-4 bg-backgroundMuted space-y-4">

                            <div className="flex justify-between items-center">
                                <p className="font-bold text-lg">Leg {legIndex + 1}</p>
                                <p className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">
                                    Gewonnen door: <strong>{legWinner}</strong>
                                </p>
                            </div>

                            <div className="grid grid-cols-3 text-center font-semibold py-2 bg-secondary rounded">
                                <p>{p1Avg}</p>
                                <p className="text-gray-500">Gemiddelde</p>
                                <p>{p2Avg}</p>
                            </div>

                            {Array.from({ length: Math.ceil(leg.length / 2) })
                                .map((_, roundIndex) => roundIndex)
                                .map((roundIndex) => {

                                    const p1Entry = leg[roundIndex * 2];
                                    const p2Entry = leg[roundIndex * 2 + 1];

                                    let p1Score = Number(settings.startScore);
                                    let p2Score = Number(settings.startScore);

                                    for (let i = 0; i <= roundIndex * 2 + 1; i++) {
                                        const h = leg[i];
                                        if (!h) break;
                                        if (h.player === 0) p1Score -= h.score;
                                        if (h.player === 1) p2Score -= h.score;
                                    }

                                    const darts = (roundIndex + 1) * 3;

                                    return (
                                        <div
                                            key={roundIndex}
                                            className="grid grid-cols-5 text-sm items-center"
                                        >
                                            <span className="text-center text-lg">
                                                {p1Entry?.score ?? "-"}
                                            </span>

                                            <span className="text-center font-semibold text-lg">
                                                {p1Entry ? p1Score : ""}
                                            </span>

                                            <span className="text-center font-semibold text-lg text-gray-500">
                                                {darts}
                                            </span>

                                            <span className="text-center text-lg">
                                                {p2Entry?.score ?? ""}
                                            </span>

                                            <span className="text-center font-semibold text-lg">
                                                {p2Entry ? p2Score : ""}
                                            </span>
                                        </div>
                                    );
                                })}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}