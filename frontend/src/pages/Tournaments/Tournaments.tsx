import { useEffect, useState } from "react";
import api from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Users, Trophy, Clock, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge"
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";


export default function Tournaments() {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        const response = await api.get("/tournaments");
        setTournaments(response.data.data); // jouw controller stuurt { success, data }
      } catch (error) {
        console.error("Error fetching tournaments:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTournaments();
  }, []);

  const statusColors: Record<string, string> = {
    upcoming: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    in_progress: "bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
    completed: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Toernooien 🏆</h1>
          <p className="text-muted-foreground">
            Bekijk en doe mee aan toernooien
          </p>
        </div>
        <Link to="/tournaments/create">
  <Button className="flex items-center gap-2">
    <Plus className="w-4 h-4" />
    Maak nieuw toernooi aan
  </Button>
</Link>


      </div>

      {loading && (
        <div className="flex items-center justify-center">
          <div className="border rounded-lg p-48 flex flex-col items-center gap-3 w-full bg-card">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-muted-foreground border-t-transparent" />
            <p className="text-muted-foreground text-sm">Gegevens worden geladen...</p>
          </div>
        </div>
      )}

      {/* Geen toernooien */}
      {!loading && tournaments.length === 0 && (
        <div className="flex items-center justify-center h-[200px] border rounded-lg">
          <p className="text-muted-foreground">Geen toernooien gevonden</p>
        </div>
      )}

      {/* Tournament Grid */}
      {!loading && tournaments.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((tournament) => (
            <Link to={`/tournaments/${tournament.id}`}>
              <Card key={tournament.id} className="hover:shadow-lg transition">
                <CardHeader>
                  <CardTitle className="text-xl font-bold flex justify-between items-center">
                    {tournament.name}
                    <Badge className={statusColors[tournament.status] || ""}>
                      {tournament.status}
                    </Badge>
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-2">
                  <div className="flex gap-2">
                    <Badge>{tournament.game_type}</Badge>
                    <Badge>{tournament.format}</Badge>
                    <Badge className="gap-1"><Users className="w-3 h-3 text-white" />{tournament.max_participants} spelers</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Start: {tournament.starts_at ? new Date(tournament.starts_at).toLocaleDateString() : "Onbekend"}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Uur: {tournament.starts_at
                      ? new Date(tournament.starts_at).toLocaleTimeString("nl-BE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                      : "Onbekend"}
                  </div>


                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}