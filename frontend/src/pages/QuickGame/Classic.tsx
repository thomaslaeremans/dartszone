import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Separator } from "@radix-ui/react-separator";

export default function Classic() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [startScore, setStartScore] = useState("501");
    const [customStartScore, setCustomStartScore] = useState<number>(170);

    const [bestOf, setBestOf] = useState("3");
    const [customBestOf, setCustomBestOf] = useState("");

    const [player1, setPlayer1] = useState("");
    const [player2, setPlayer2] = useState("");
    const [useBot, setUseBot] = useState(false);
    const [botAverage, setBotAverage] = useState("60");

    useEffect(() => {
        if (user?.name) {
            setPlayer1(user.name);
        }
    }, [user]);

    const handleStart = () => {
        const finalStartScore = startScore === "custom" ? customStartScore : startScore;
        const finalBestOf = bestOf === "custom" ? customBestOf : bestOf;

        if (!player1) {
            alert("Vul speler 1 in");
            return;
        }

        if (!useBot && !player2) {
            alert("Vul speler 2 in of kies DartBot");
            return;
        }

        const settings = {
            mode: "classic",
            startScore: finalStartScore,
            bestOf: finalBestOf,
            players: useBot ? [player1, "DartBot"] : [player1, player2],
            botAverage: useBot ? Number(botAverage) : null,
        };

        navigate("/dartboard", { state: settings });
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <Button variant="ghost" onClick={() => navigate('/quick-game')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Terug
                </Button>
            </div>
            <Card className="border-none">
                <CardHeader>
                    <CardTitle>Classic Game Instellingen</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">

                    {/* Startscore */}
                    <div className="space-y-2">
                        <label className="font-medium">Startscore</label>
                        <div className="flex gap-2">
                            {['301', '501', '701', 'custom'].map((score) => (
                                <button
                                    key={score}
                                    onClick={() => setStartScore(score)}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${
                                        startScore === score
                                            ? 'bg-red-700 text-primary-foreground'
                                            : 'bg-secondary border-transparent hover:border-primary/50'
                                    }`}
                                >
                                    {score === 'custom' ? 'Custom' : score}
                                </button>
                            ))}
                        </div>
                        {startScore === 'custom' && (
                            <Input
                                type="number"
                                placeholder="Bijv. 170"
                                value={customStartScore}
                                onChange={(e) => {
                                    const value = Number(e.target.value);
                                    const clamped = Math.max(2, Math.min(1001, value));
                                    setCustomStartScore(clamped);
                                }}
                            />
                        )}
                    </div>

                    {/* Best of */}
                    <div className="space-y-2">
                        <label className="font-medium">Best of</label>
                        <div className="flex gap-2">
                            {['3', '5', '7', 'custom'].map((bo) => (
                                <button
                                    key={bo}
                                    onClick={() => setBestOf(bo)}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${
                                        bestOf === bo
                                            ? 'bg-red-700 text-primary-foreground'
                                            : 'bg-secondary border-transparent hover:border-primary/50'
                                    }`}
                                >
                                    {bo === 'custom' ? 'Custom' : `BO${bo}`}
                                </button>
                            ))}
                        </div>
                        {bestOf === 'custom' && (
                            <Input
                                type="number"
                                placeholder="Bijv. 9"
                                value={customBestOf}
                                onChange={(e) => setCustomBestOf(e.target.value)}
                            />
                        )}
                    </div>
                    <Separator className="border-b border-sidebar" />

                    {/* Player 1 */}
                    <div className="space-y-2">
                        <label className="font-medium">Speler 1</label>
                        <Input
                            placeholder="Naam speler 1"
                            value={player1}
                            onChange={(e) => setPlayer1(e.target.value)}
                        />
                    </div>

                    {/* Player 2 */}
                    {!useBot && (
                        <div className="space-y-2">
                            <label className="font-medium">Speler 2</label>
                            <Input
                                placeholder="Naam speler 2"
                                value={player2}
                                onChange={(e) => setPlayer2(e.target.value)}
                            />
                        </div>
                    )}

                    {/* Bot toggle */}
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={useBot}
                            onChange={() => setUseBot(!useBot)}
                        />
                        <label>DartBot gebruiken</label>
                    </div>

                    {/* Bot average input */}
                    {useBot && (
                        <div className="space-y-2">
                            <label className="font-medium">DartBot gemiddelde</label>
                            <Input
                                type="number"
                                placeholder="Bijv. 55"
                                value={botAverage}
                                onChange={(e) => setBotAverage(e.target.value)}
                            />
                        </div>
                    )}

                    {/* Start button */}
                    <Button className="w-full font-bold" size="lg" onClick={handleStart}>
                        Start Classic Game
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}