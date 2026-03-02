import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { History, BarChart2, Target, TrendingUp } from "lucide-react";
import RecentGames from "./Dashboard/RecentGames";
import { useAuth } from "@/context/AuthContext";
import { matchAPI, Match } from "@/services/matchService";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LabelList
} from "recharts";

function StatCard({ title, value, sub, icon }: { title: string; value: string | number; sub?: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function Statistics() {
  const { user } = useAuth();
  const stats = user?.stats;
  const [matches, setMatches] = useState<Match[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);

  useEffect(() => {
    matchAPI.getUserMatches()
      .then(data => setMatches(data.matches))
      .catch(() => {})
      .finally(() => setLoadingMatches(false));
  }, []);

  // Bereken extra stats uit match history
  const myMatches = matches.filter(m =>
    m.players?.some(p => p.user_id === user?.id)
  );

  const totalWins = myMatches.filter(m => m.winner === user?.name).length;
  const totalLosses = myMatches.length - totalWins;

  const allMyPlayerStats = myMatches.flatMap(m =>
    (m.players ?? []).filter(p => p.user_id === user?.id)
  );

  const total140s = allMyPlayerStats.reduce((sum, p) => sum + (p.score_140s ?? 0), 0);

  const best180Match = Math.max(0, ...allMyPlayerStats.map(p => p.score_180s ?? 0));

  const avgFirst9 = (() => {
    let total = 0;
    let count = 0;
    for (const m of myMatches) {
      const history = m.match_history ?? [];
      const playerThrows = history
        .filter((h: any) => h.player === 0)
        .slice(0, 3);
      const sum = playerThrows.reduce((s: number, h: any) => s + h.score, 0);
      const darts = playerThrows.length * 3;
      if (darts === 0) continue;
      total += (sum / darts) * 3;
      count++;
    }
    return count > 0 ? total / count : 0;
  })();

  const bestAvg = allMyPlayerStats.length > 0
    ? Math.max(...allMyPlayerStats.map(p => parseFloat(String(p.average ?? 0))))
    : 0;

  // Alle maanden van het huidige jaar, met gemiddelde 0 als er geen data is
  const currentYear = new Date().getFullYear();
  const allMonths = Array.from({ length: 12 }, (_, i) => {
    const label = new Date(currentYear, i).toLocaleString("nl-BE", { month: "short" });
    const key = `${currentYear}-${String(i + 1).padStart(2, "0")}`;
    return { label, key };
  });

  const monthlyDataFallback = (() => {
    const map: Record<string, { total: number; count: number }> = {};
    for (const m of matches) {
      const myPlayer = (m.players ?? []).find(p => p.user_id === user?.id)
        ?? (m.players ?? []).find(p => p.player_index === 0);
      if (!myPlayer) continue;
      const avg = parseFloat(String(myPlayer.average ?? 0));
      if (!avg || isNaN(avg)) continue;
      const date = new Date(m.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!map[key]) map[key] = { total: 0, count: 0 };
      map[key].total += avg;
      map[key].count++;
    }
    return allMonths.map(({ label, key }) => {
      const entry = map[key];
      return {
        label,
        gemiddelde: entry ? parseFloat((entry.total / entry.count).toFixed(2)) : 0,
      };
    });
  })();

  // Win streak
  const sorted = [...myMatches].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  let currentStreak = 0;
  for (const m of sorted) {
    if (m.winner === user?.name) currentStreak++;
    else break;
  }

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Statistieken</h1>
        <p className="text-muted-foreground">Bekijk je darts statistieken</p>
      </div>

      <Tabs defaultValue="statistics" className="w-full">
        <TabsList>
          <TabsTrigger value="statistics" className="gap-2">
            <BarChart2 className="w-4 h-4" /> Statistieken
          </TabsTrigger>
          <TabsTrigger value="recentGames" className="gap-2">
            <History className="w-4 h-4" /> Recent Gespeeld
          </TabsTrigger>
        </TabsList>

        <TabsContent value="statistics" className="space-y-6 mt-4">

          {/* Gemiddelde per maand */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Gemiddelde per maand</h2>
            <Card>
              <CardContent className="pt-4 pb-2">
                {monthlyDataFallback.length === 0 ? (
                  <div className="flex items-center justify-center h-[220px]">
                    <p className="text-muted-foreground text-sm">Nog niet genoeg data — speel meer games!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <BarChart width={700} height={220} data={monthlyDataFallback} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, "auto"]} tick={{ fontSize: 12 }} width={36} axisLine={false} tickLine={false} />
                      <Bar
                        dataKey="gemiddelde"
                        fill="#ef4444"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      >
                        <LabelList
                          dataKey="gemiddelde"
                          position="insideTop"
                          style={{ fill: "white", fontSize: 11, fontWeight: 600 }}
                          formatter={(val: any) => val > 0 ? val : ""}
                        />
                      </Bar>
                    </BarChart>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Algemeen */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Algemeen</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="Gespeelde games"
                value={stats?.total_games ?? 0}
                icon={<Target className="h-4 w-4" />}
              />
              <StatCard
                title="Gewonnen"
                value={totalWins}
                sub={`${totalLosses} verloren`}
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <StatCard
                title="Winstpercentage"
                value={`${Number(stats?.win_percentage ?? 0).toFixed(1)}%`}
                icon={<BarChart2 className="h-4 w-4" />}
              />
              <StatCard
                title="Huidige reeks"
                value={currentStreak}
                sub={currentStreak > 0 ? "overwinningen op rij" : "geen actieve reeks"}
                icon={<TrendingUp className="h-4 w-4" />}
              />
            </div>
          </div>

          {/* Scoring */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Scoring</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="3-dart gemiddelde"
                value={Number(stats?.average_score ?? 0).toFixed(2)}
                sub="over alle games"
                icon={<Target className="h-4 w-4" />}
              />
              <StatCard
                title="Best gemiddelde"
                value={bestAvg.toFixed(2)}
                sub="in één game"
                icon={<Target className="h-4 w-4" />}
              />
              <StatCard
                title="First 9 avg"
                value={avgFirst9.toFixed(2)}
                sub="gemiddeld over games"
                icon={<BarChart2 className="h-4 w-4" />}
              />
              <StatCard
                title="Darts gegooid"
                value={stats?.total_darts_thrown ?? 0}
                icon={<Target className="h-4 w-4" />}
              />
            </div>
          </div>

          {/* Hoge scores */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Hoge scores</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="Totaal 180's"
                value={stats?.total_180s ?? 0}
                icon={<Target className="h-4 w-4" />}
              />
              <StatCard
                title="180's in één game"
                value={best180Match}
                sub="beste prestatie"
                icon={<Target className="h-4 w-4" />}
              />
              <StatCard
                title="Totaal 140+"
                value={total140s}
                icon={<BarChart2 className="h-4 w-4" />}
              />
              <StatCard
                title="Highest checkout"
                value={stats?.highest_checkout ?? 0}
                icon={<TrendingUp className="h-4 w-4" />}
              />
            </div>
          </div>

          {!stats && !loadingMatches && (
            <p className="text-center text-muted-foreground py-8">
              Speel je eerste game om statistieken te zien.
            </p>
          )}
        </TabsContent>

        <TabsContent value="recentGames">
          <RecentGames />
        </TabsContent>
      </Tabs>
    </div>
  );
}