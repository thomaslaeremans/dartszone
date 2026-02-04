import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/services/api";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Info, Users, Network, Medal } from "lucide-react";
import { useAuth } from '@/context/AuthContext';

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import InfoTab from "./Tabs/InfoTab";
import GroupsTab from "./Tabs/GroupsTab";

const statusColors: Record<string, string> = {
  upcoming: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  in_progress: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  completed: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
};

export default function TournamentDetail() {
  const { user } = useAuth();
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

  async function handleJoin() {
    try {
      const response = await api.post(`/tournaments/${tournament.id}/join`);

      const newParticipant = response.data.data;

      setTournament({
        ...tournament,
        participant_records: [
          ...tournament.participant_records,
          newParticipant,
        ],
      });

    } catch (error: any) {
      console.error("Error joining tournament:", error);

      if (error.response?.status === 409) {
        alert("Je bent al ingeschreven voor dit toernooi.");
      }
    }
  }

  async function handleLeave() {
    try {
      await api.delete(`/tournaments/${tournament.id}/leave`);

      const updated = {
        ...tournament,
        participant_records: tournament.participant_records.filter(
  (p: any) => p.user_id !== user?.id
),
      };

      setTournament(updated);
    } catch (error) {
      console.error("Error leaving tournament:", error);
    }
  }

  const isParticipant = tournament.participant_records.some(
    (p: any) => p.user_id === user?.id
  );

  return (
    <div className="space-y-6 p-6">

      {/* TERUG KNOP */}
      <div className="flex justify-between items-center">
        <Button
          variant="ghost"
          onClick={() => navigate("/tournaments")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug naar overzicht
        </Button>
        {user?.id === tournament.created_by && (
          <Button onClick={() => navigate(`/admin/tournaments/${tournament.id}`)}>
            Admin omgeving
          </Button>
        )}
      </div>

      {/* TITEL + STATUS */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{tournament.name}</h1>
          <p className="text-muted-foreground">{tournament.description}</p>
        </div>

        <Badge className={statusColors[tournament.status]}>
          {tournament.status}
        </Badge>
      </div>

      {/* INSCHRIJVINGEN BLOK */}
      {tournament.status === "upcoming" && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex flex-col gap-4 md:flex-row md:items-center justify-between dark:bg-green-950 dark:border-green-800">
          <div>
            <p className="font-bold text-green-700 dark:text-green-400">
              De inschrijvingen zijn geopend.
            </p>

            <p className="text-green-900 text-sm dark:text-green-200">
              Je kan je inschrijven tot{" "}
              {new Date(
                tournament.registration_closes_at.replace(" ", "T")
              ).toLocaleString("nl-BE", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>

          {!isParticipant ? (
            <Button onClick={handleJoin}>Deelnemen aan toernooi</Button>
          ) : (
            <Button variant="destructive" onClick={handleLeave}>
              Uitschrijven
            </Button>
          )}
        </div>
      )}

      {/* TABS */}
      <Tabs defaultValue="info" className="w-full mt-6">
        <TabsList>
          <TabsTrigger value="info"><Info className="w-4 h-4 mr-2" /> Info</TabsTrigger>
          <TabsTrigger value="groups"><Users className="w-4 h-4 mr-2" /> Groepen</TabsTrigger>
          <TabsTrigger value="winners"><Network className="w-4 h-4 mr-2" /> Winnaars KO</TabsTrigger>
          <TabsTrigger value="consolation"><Network className="w-4 h-4 mr-2" /> Troost KO</TabsTrigger>
          <TabsTrigger value="results"><Medal className="w-4 h-4 mr-2" /> Resultaten</TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <InfoTab tournament={tournament} />
        </TabsContent>

        <TabsContent value="groups">
          <GroupsTab tournament={tournament} />
        </TabsContent>
      </Tabs>
    </div>
  );
}