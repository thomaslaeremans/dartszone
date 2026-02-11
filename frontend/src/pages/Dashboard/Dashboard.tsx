import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Target, TrendingUp, Award, History } from 'lucide-react';
import RecentGames from "./RecentGames";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Welkom terug, {user?.name}! 🎯</h1>
        <p className="text-muted-foreground">
          Klaar voor een nieuwe game?
        </p>
      </div>

      {/* Responsive stats grid */}
      <div className="flex flex-wrap gap-4">

        {/* Games Played */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Games Gespeeld</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{user?.stats?.total_games || 0}</div>
          </CardContent>
        </Card>

        {/* Win Rate */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{user?.stats?.win_percentage || 0}%</div>
          </CardContent>
        </Card>

        {/* Average */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gemiddelde</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{user?.stats?.average_score || 0}</div>
          </CardContent>
        </Card>

        {/* 180s */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aantal 180's</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{user?.stats?.total_180s || 0}</div>
          </CardContent>
        </Card>

      </div>
      {/* Tabs Section */}
      <Tabs defaultValue="recentGames" className="w-full">
  <TabsList>
    <TabsTrigger value="recentGames" className="gap-2"><History className="w-4 h-4" /> Recent Gespeelde Games</TabsTrigger>
    <TabsTrigger value="tournaments" className="gap-2"><Trophy className="w-4 h-4"/>Opkomende Tornooien</TabsTrigger>
  </TabsList>
  <TabsContent value="recentGames"><RecentGames /></TabsContent>
  <TabsContent value="tournaments">Opkomende tornooien</TabsContent>
</Tabs>

    </div>
  );
}