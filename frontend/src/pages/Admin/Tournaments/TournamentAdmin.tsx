import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Network, Group } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import GroupsAdmin from "./GroupsAdmin";
import PlayersAdmin from "./PlayersAdmin";

export default function TournamentAdmin() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [tournament, setTournament] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTournament = async () => {
      try {
        const response = await api.get(`/tournaments/${id}`);
        setTournament(response.data.data);
      } catch (error) {
        console.error("Error fetching tournament:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTournament();
  }, [id]);

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Laden...</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Toernooi niet gevonden</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">

      {/* TERUG KNOP */}
      <Button
        variant="ghost"
        onClick={() => navigate(`/tournaments/${id}`)}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Terug naar toernooi overzicht
      </Button>

      <h1 className="text-3xl font-bold">Tornooi admin omgeving ⚙️</h1>

      {/* TABS */}
      <Tabs defaultValue="groups" className="w-full mt-6">
        <TabsList>
          <TabsTrigger value="players"><Users className="mr-2 h-4 w-4" />Spelers</TabsTrigger>
          <TabsTrigger value="groups"><Group className="mr-2 h-4 w-4" />Groepen</TabsTrigger>
          <TabsTrigger value="winners"><Network className="mr-2 h-4 w-4" />Winnaars KO</TabsTrigger>
          <TabsTrigger value="consolation"><Network className="mr-2 h-4 w-4" />Troost KO</TabsTrigger>
        </TabsList>

        <TabsContent value="groups">
          <GroupsAdmin tournament={tournament} />
        </TabsContent>
        <TabsContent value="players">
          <PlayersAdmin tournament={tournament} />
        </TabsContent>
      </Tabs>
    </div>
  );
}