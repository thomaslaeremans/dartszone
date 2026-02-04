import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import api from "@/services/api";

type PlayerItem = {
  id: string;
  name: string;
};

export default function PlayersAdmin({
  tournament,
  onUpdate,
}: {
  tournament: any;
  onUpdate?: (updated: any) => void;
}) {
  const players: PlayerItem[] =
    tournament.participant_records?.map((p: any) => ({
      id: String(p.id),
      name: p.name,
    })) ?? [];

  const [newPlayerName, setNewPlayerName] = useState("");

  async function addPlayer() {
    if (!newPlayerName.trim()) return;

    try {
      const response = await api.post(
        `/tournaments/${tournament.id}/participants`,
        { name: newPlayerName }
      );

      const newParticipant = response.data.data;

      const updatedTournament = {
        ...tournament,
        participant_records: [
          ...tournament.participant_records,
          newParticipant,
        ],
      };

      onUpdate?.(updatedTournament);
      setNewPlayerName("");
    } catch (error) {
      console.error("Error adding player:", error);
    }
  }

  return (
    <div className="space-y-6 mt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">
          Spelers{" "}
          <span className="text-muted-foreground">({players.length})</span>
        </h2>

        <Dialog>
          <DialogTrigger asChild>
            <Button>Speler toevoegen</Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nieuwe speler toevoegen</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <Input
                placeholder="Naam speler"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
              />

              <Button onClick={addPlayer}>Toevoegen</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spelerslijst</CardTitle>
        </CardHeader>

        <CardContent className="space-y-2">
          {players.length === 0 && (
            <p className="text-muted-foreground">Nog geen spelers</p>
          )}

          {players.map((player) => (
            <div
              key={player.id}
              className="p-2 border rounded bg-muted/30 text-sm"
            >
              {player.name}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}