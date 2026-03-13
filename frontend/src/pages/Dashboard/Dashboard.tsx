import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Target, TrendingUp, Award, History } from 'lucide-react';
import RecentGames from "./RecentGames";
import UpcomingTournaments from "./UpcomingTournaments";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("recentGames");

  return (
    <div className="space-y-8 px-6 my-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold mb-2">
          Welkom terug, <span className="text-red-600">{user?.name.split(" ")[0]
            ? user.name.split(" ")[0].charAt(0).toUpperCase() + user.name.split(" ")[0].slice(1).toLowerCase()
            : ''}!</span>
        </h1>
        <p className="text-muted-foreground">
          Klaar voor een nieuwe game?
        </p>
      </div>

      <div className="flex flex-col lg:flex-row w-full gap-4">
        <div className="bg-red-600 w-full lg:w-1/3 px-8 py-6 rounded-xl shadow-md">
          <h2 className="font-bold text-white text-xl">Quick Game</h2>
          <p className="text-sm text-muted mt-2">Speel direct een match tegen een vriend of daag onze geavanceerde DartBot uit voor een training.</p>
          <Button className="mt-8 font-bold p-6" onClick={() => navigate("/quick-game")}>Speel nu</Button>
        </div>

        <div className="w-full flex lg:w-2/3 rounded-xl bg-sidebar shadow-xs p-6">
          <div className="flex flex-col md:flex-row justify-between items-center w-full">
            <div className="w-full flex flex-col gap-4 items-center lg:border-r py-3">
              <Target className="w-4 h-4 text-muted-foreground" />
              <div className=" items-center flex flex-col gap-1">
              <p className="text-4xl font-bold font-bebas">{user?.stats?.total_games || 0}</p>
              <p className="text-muted-foreground uppercase text-xs font-semibold text-center">Games Gespeeld</p>
              </div>
            </div>
            <div className="w-full flex flex-col gap-4 items-center lg:border-r py-3">
              <Award className="w-4 h-4 text-muted-foreground" />
              <div className=" items-center flex flex-col gap-1">
              <p className="text-4xl font-bold font-bebas">{user?.stats?.win_percentage || 0}%</p>
              <p className="text-muted-foreground uppercase text-xs font-semibold">Win Rate</p>
              </div>
            </div>
            <div className="w-full flex flex-col gap-4 items-center lg:border-r py-3">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <div className=" items-center flex flex-col gap-1">
              <p className="text-4xl font-bold font-bebas">{user?.stats?.average_score || 0}</p>
              <p className="text-muted-foreground uppercase text-xs font-semibold">Gemiddelde</p>
              </div>
            </div>

            <div className="w-full flex flex-col gap-4 items-center py-3">
              <p className="text-muted-foreground uppercase text-xs font-semibold">180</p>
              <div className=" items-center flex flex-col gap-1">
              <p className="text-4xl font-bold font-bebas">{user?.stats?.total_180s || 0}</p>
              <p className="text-muted-foreground uppercase text-xs font-semibold">Aantal 180's</p>
              </div>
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

        <TabsContent value="recentGames"><RecentGames limit={5} /></TabsContent>
        <TabsContent value="tournaments"><UpcomingTournaments /></TabsContent>
      </Tabs>
      <div className="flex flex-col gap-4 lg:flex-row">
      <div className="p-6 bg-red-200 dark:bg-red-950 rounded-xl w-full lg:w-2/3">
        <h2 className="font-bold text-lg mb-2 text-foreground">Nodig je team uit </h2>
        <p className="text-sm text-foreground/80 w-2/3">Darts is leuker samen. Verzamel je vrienden, maak een lobby aan en ontdek wie vandaag de scherpste pijlen gooit!</p>
        <Button className="mt-6 font-bold p-5 bg-red-600 text-white" onClick={() => navigate("/friends")}>Vrienden zoeken</Button>
      </div>
      <div className="p-6 bg-sidebar/50 rounded-xl w-full lg:w-1/3">
      <h2 className="font-bold text-lg mb-2 text-foreground">Online spelen</h2>
      <p className="text-sm text-foreground/80">Speel online tegen vrienden of spelers wereldwijd en bewijs wie de hoogste scores kan neerzetten.</p>
      <Button className="mt-6 font-bold p-5" onClick={() => navigate("/online")}>Online spelen</Button>
      </div>
      </div>
    </div>
  );
}