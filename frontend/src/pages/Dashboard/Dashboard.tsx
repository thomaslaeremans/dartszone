import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Target, TrendingUp, Award, History } from 'lucide-react';
import RecentGames from "./RecentGames";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("recentGames");

  return (
    <div className="space-y-6 px-6 my-6 max-w-6xl mx-auto">      
      <div>
        <h1 className="text-3xl font-bold mb-2">Welkom terug, {user?.name.split(" ")[0] || user?.name}!</h1>
        <p className="text-muted-foreground">
          Klaar voor een nieuwe game?
        </p>
      </div>

      <div className="flex flex-col md:flex-row w-full gap-4">
        <div className="bg-red-600 w-full md:w-1/3 p-4 rounded-xl shadow-md">
          <h2 className="font-bold text-white">Quick Game</h2>
          <p className="text-sm text-muted">Speel een match tegen je vriend of tegen de dartbot</p>
          <Button className="mt-8" onClick={() => navigate("/quick-game")}>Speel nu</Button>
        </div>

        <div className="w-full flex md:w-2/3 rounded-xl bg-background dark:bg-black shadow-md p-6">
          <div className="flex flex-col md:flex-row gap-8 justify-between items-center w-full">
            <div className="w-full flex flex-col gap-4">
              <div className="flex w-full justify-between items-center">
                <p className="text-sm text-muted-foreground">Games Gespeeld</p>
                <Target className="w-4 h-4 text-muted-foreground"/>
              </div>
              <p className="text-4xl font-bold font-bebas">{user?.stats?.total_games || 0}</p>
            </div>
            <div className="w-full flex flex-col gap-4">
              <div className="flex w-full justify-between items-center">
                <p className="text-sm text-muted-foreground">Win Rate</p>
                <Award className="w-4 h-4 text-muted-foreground"/>
              </div>
              <p className="text-4xl font-bold font-bebas">{user?.stats?.win_percentage || 0}%</p>
            </div>
            <div className="w-full flex flex-col gap-4">
              <div className="flex w-full justify-between items-center">
                <p className="text-sm text-muted-foreground">Gemiddelde</p>
                <TrendingUp className="w-4 h-4 text-muted-foreground"/>
              </div>
              <p className="text-4xl font-bold font-bebas">{user?.stats?.average_score || 0}</p>
            </div>
            <div className="w-full flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">Aantal 180's</p>
              <p className="text-4xl font-bold font-bebas">{user?.stats?.total_180s || 0}</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Desktop: normale tabs */}
        <TabsList className="hidden sm:inline-flex">
          <TabsTrigger value="recentGames" className="gap-2">
            <History className="w-4 h-4" /> Recent Gespeelde Games
          </TabsTrigger>
          <TabsTrigger value="tournaments" className="gap-2">
            <Trophy className="w-4 h-4" />Opkomende Tornooien
          </TabsTrigger>
        </TabsList>

        {/* Mobile: dropdown */}
        <div className="sm:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <SelectValue>
                <div className="flex items-center gap-2">
                  {activeTab === "recentGames" && <><History className="w-4 h-4" /> Recent Gespeelde Games</>}
                  {activeTab === "tournaments" && <><Trophy className="w-4 h-4" /> Opkomende Tornooien</>}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recentGames">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4" /> Recent Gespeelde Games
                </div>
              </SelectItem>
              <SelectItem value="tournaments">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4" /> Opkomende Tornooien
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <TabsContent value="recentGames"><RecentGames /></TabsContent>
        <TabsContent value="tournaments">Opkomende tornooien</TabsContent>
      </Tabs>
    </div>
  );
}