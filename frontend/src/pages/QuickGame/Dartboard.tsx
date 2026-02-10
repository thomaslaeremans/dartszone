import { useLocation } from "react-router-dom";
import { useOrientation } from "@/hooks/useOrientation";
import PortraitView from "./PortraitView";
import LandscapeView from "./LandscapeView";
import { GameSettings } from "@/types/GameSettings";
import { useState } from "react";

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
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<
        { player: number; score: number }[]
    >([]);
    const [legsWon, setLegsWon] = useState<number[]>([0, 0]); // [P1 legs, P2 legs] 

    // -----------------------------
    // RENDER
    // -----------------------------
    return (
        <div className="w-full h-full">
            {orientation === "portrait" ? (
                <PortraitView
                    settings={settings}
                    scores={scores}
                    currentPlayer={currentPlayer}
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