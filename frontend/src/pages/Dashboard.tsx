import { useAuth } from "@/context/AuthContext";
import api from '@/services/api';
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Target, TrendingUp, Award } from 'lucide-react';

interface Statistics {
  games_played: number;
  games_won: number;
  win_rate: number;
  overall_average: number;
  highest_checkout: number;
  total_180s: number;
  recent_games: any[];
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get<Statistics>('/statistics');
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching statistics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Welkom terug, {user?.name}! 🎯</h1>
          <p className="text-muted-foreground">Laden...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Welkom terug, {user?.name}! </h1>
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
            <div className="text-4xl font-bold font-bebas">{stats?.games_played || 0}</div>
          </CardContent>
        </Card>

        {/* Win Rate */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{stats?.win_rate || 0}%</div>
          </CardContent>
        </Card>

        {/* Average */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gemiddelde</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{stats?.overall_average || 0}</div>
          </CardContent>
        </Card>

        {/* 180s */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aantal 180's</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{stats?.total_180s || 0}</div>
          </CardContent>
        </Card>

        {/* Highest Checkout */}
        <Card className="min-w-[150px] flex-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hoogste Finish</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-bebas">{stats?.highest_checkout || 0}</div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}