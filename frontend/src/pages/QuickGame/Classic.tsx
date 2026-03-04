import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function Classic() {
    const { user } = useAuth();
    const navigate = useNavigate();

    // Startscore
    const [startScore, setStartScore] = useState("501");
    const [customStartScore, setCustomStartScore] = useState<number>(170);

    // Best of
    const [bestOf, setBestOf] = useState("3");
    const [customBestOf, setCustomBestOf] = useState("");

    // Players
    const [player1, setPlayer1] = useState("");
    const [player2, setPlayer2] = useState("");
    const [useBot, setUseBot] = useState(false);
    const [botAverage, setBotAverage] = useState("60");

    // Vul speler 1 automatisch in met ingelogde user
    useEffect(() => {
        if (user?.name) {
            setPlayer1(user.name);
        }
    }, [user]);

    const handleStart = () => {
        const finalStartScore =
            startScore === "custom" ? customStartScore : startScore;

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

        // 👉 NAVIGEER NAAR DARTBOARD MET SETTINGS
        navigate("/dartboard", { state: settings });
    };

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
                <Button variant="ghost" onClick={() => navigate('/quick-game')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Terug
                </Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Classic Game Instellingen</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">

                    {/* Startscore */}
                    <div className="space-y-2">
                        <label className="font-medium">Startscore</label>

                        <Select value={startScore} onValueChange={setStartScore}>
                            <SelectTrigger>
                                <SelectValue placeholder="Kies startscore" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="301">301</SelectItem>
                                <SelectItem value="501">501</SelectItem>
                                <SelectItem value="701">701</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                        </Select>

                        {startScore === "custom" && (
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

                        <Select value={bestOf} onValueChange={setBestOf}>
                            <SelectTrigger>
                                <SelectValue placeholder="Kies best of" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="3">Best of 3</SelectItem>
                                <SelectItem value="5">Best of 5</SelectItem>
                                <SelectItem value="7">Best of 7</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                        </Select>

                        {bestOf === "custom" && (
                            <Input
                                type="number"
                                placeholder="Bijv. 9"
                                value={customBestOf}
                                onChange={(e) => setCustomBestOf(e.target.value)}
                            />
                        )}
                    </div>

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
                    <Button className="w-full" onClick={handleStart}>
                        Start Classic Game
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}