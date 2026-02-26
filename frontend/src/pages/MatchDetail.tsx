import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { matchAPI } from "@/services/matchService";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function MatchDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [match, setMatch] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchMatch() {
            try {
                const data = await matchAPI.getMatchById(Number(id));
                setMatch(data.match);
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchMatch();
    }, [id]);

    if (loading) {
        return <div className="flex items-center justify-center h-screen">Laden...</div>;
    }

    if (!match) {
        return <div className="flex items-center justify-center h-screen">Match niet gevonden</div>;
    }

    const settings = match.settings;
    const legsWon = match.legs_won;
    const legsHistory = match.legs_history || [];

    function getLegWinner(leg: any[]) {
        if (!leg || leg.length === 0) return "Unknown";
        const last = leg[leg.length - 1];
        return settings.players[last.player];
    }

    function getLegAverage(leg: any[], playerIndex: number) {
        const totalScored = leg
            .filter(t => t.player === playerIndex)
            .reduce((sum, t) => sum + t.score, 0);

        const darts = leg.filter(t => t.player === playerIndex).length * 3;

        if (darts === 0) return "0.00";

        return ((totalScored / darts) * 3).toFixed(2);
    }

    return (
        <div className="space-y-6 p-6 w-full max-w-3xl mx-auto">
            {/* HEADER */}
            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => navigate(-1)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Terug
                </Button>
                <div className="flex gap-2">
                    <p className="py-2 px-4 bg-yellow-200 text-sm rounded border border-yellow-600 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400">
                        🏆 {match.winner}
                    </p>
                    <p className="py-2 px-4 text-sm border rounded font-bold">
                        {settings.startScore}
                    </p>
                    <p className="py-2 px-4 text-sm border rounded font-bold">
                        BO{settings.bestOf}
                    </p>
                </div>
            </div>

            {/* STATISTIEKEN OVERZICHT */}
            <div className="border rounded-lg p-4 bg-backgroundMuted space-y-4">
                {/* Header */}
                <div className="grid grid-cols-3 text-center font-bold text-sm">
                    <p>{settings.players[0]}</p>
                    <p className="text-gray-500">vs</p>
                    <p>{settings.players[1]}</p>
                </div>

                {/* Legs */}
                <div className="grid grid-cols-3 text-center py-1">
                    <p className="font-semibold">{legsWon[0]}</p>
                    <p className="text-gray-500">Legs</p>
                    <p className="font-semibold">{legsWon[1]}</p>
                </div>

                {/* Stats from match.stats */}
                {match.stats && (
                    <>
                        <div className="grid grid-cols-3 text-center py-1">
                            <p className="font-semibold">{match.stats.averages?.[0]?.toFixed(2) || "0.00"}</p>
                            <p className="text-gray-500">GEM</p>
                            <p className="font-semibold">{match.stats.averages?.[1]?.toFixed(2) || "0.00"}</p>
                        </div>

                        <div className="grid grid-cols-3 text-center py-1">
                            <p className="font-semibold">{match.stats.first9?.[0]?.toFixed(2) || "0.00"}</p>
                            <p className="text-gray-500">Eerste 9</p>
                            <p className="font-semibold">{match.stats.first9?.[1]?.toFixed(2) || "0.00"}</p>
                        </div>

                        <div className="grid grid-cols-3 text-center py-1">
                            <p className="font-semibold">{match.stats["180s"]?.[0] || 0}</p>
                            <p className="text-gray-500">180's</p>
                            <p className="font-semibold">{match.stats["180s"]?.[1] || 0}</p>
                        </div>

                        <div className="grid grid-cols-3 text-center py-1">
                            <p className="font-semibold">{match.stats["140s"]?.[0] || 0}</p>
                            <p className="text-gray-500">140's</p>
                            <p className="font-semibold">{match.stats["140s"]?.[1] || 0}</p>
                        </div>

                        <div className="grid grid-cols-3 text-center py-1">
                            <p className="font-semibold">{match.stats.dartsThrown?.[0] || 0}</p>
                            <p className="text-gray-500">Darts</p>
                            <p className="font-semibold">{match.stats.dartsThrown?.[1] || 0}</p>
                        </div>
                    </>
                )}
            </div>

            {/* LEGS HISTORY */}
            <div className="space-y-6">
                {legsHistory.map((leg: any[], legIndex: number) => {
                    const winner = getLegWinner(leg);
                    const p1Avg = getLegAverage(leg, 0);
                    const p2Avg = getLegAverage(leg, 1);

                    return (
                        <div key={legIndex} className="border rounded-lg p-4 bg-backgroundMuted space-y-4">
                            {/* Titel + winnaar */}
                            <div className="flex justify-between items-center">
                                <p className="font-bold text-lg">Leg {legIndex + 1}</p>
                                <p className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded dark:bg-green-950 dark:text-green-400">
                                    Gewonnen door: <strong>{winner}</strong>
                                </p>
                            </div>

                            {/* Gemiddeldes */}
                            <div className="grid grid-cols-3 text-center font-semibold py-2 bg-secondary rounded">
                                <p>{p1Avg}</p>
                                <p className="text-gray-500">Gemiddelde</p>
                                <p>{p2Avg}</p>
                            </div>

                            {/* Darts history layout */}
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