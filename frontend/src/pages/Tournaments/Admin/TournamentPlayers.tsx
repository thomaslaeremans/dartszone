import { Button } from "@/components/ui/button";
import { UserPlus, Trash } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { tournamentAPI } from "@/services/tournamentService";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface Participant {
  id: number;
  name: string;
  user_id: number | null;
}

interface TournamentInfoProps {
  tournament: {
    id: number;
    max_players: number;
    participants: Participant[];
  };
  isOwner?: boolean;
}

export default function TournamentPlayers({ tournament, isOwner = false }: TournamentInfoProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [participants, setParticipants] = useState<Participant[]>(tournament.participants || []);
  const [isRemoving, setIsRemoving] = useState<number | null>(null);

  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");

  // Sync with parent data when tournament refreshes
  useEffect(() => {
    setParticipants(tournament.participants || []);
  }, [tournament.participants]);

  const spotsLeft = tournament.max_players - participants.length;

  const handleRemoveParticipant = async (participantId: number) => {
    if (!user) return;

    setIsRemoving(participantId);

    try {
      await tournamentAPI.removeParticipant(tournament.id, participantId);

      toast({
        title: "Deelnemer verwijderd",
        description: "De deelnemer is succesvol verwijderd.",
      });

      setParticipants(prev => prev.filter(p => p.id !== participantId));

    } catch (error: any) {
      toast({
        title: "Verwijderen mislukt",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsRemoving(null);
    }
  };

  const handleAddParticipant = async () => {
    if (!newName.trim()) return;

    try {
      const response = await tournamentAPI.addParticipant(tournament.id, {
        name: newName,
        user_id: null,
      });

      const created = response.participant;

      setParticipants(prev => [...prev, created]);

      toast({
        title: "Deelnemer toegevoegd",
        description: `${newName} is toegevoegd aan het toernooi.`,
      });

      setNewName("");
      setOpen(false);

    } catch (error: any) {
      toast({
        title: "Toevoegen mislukt",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 pt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Deelnemers</h2>

        {isOwner && (
          <Button onClick={() => setOpen(true)}>
            <UserPlus />
            Deelnemer toevoegen
          </Button>
        )}
      </div>

      <Card className="w-full">
        <CardHeader>
          <div>
            <Badge variant={spotsLeft > 0 ? "default" : "secondary"}>
              {participants.length} / {tournament.max_players}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {participants.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nog geen deelnemers ingeschreven
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className="flex justify-between items-center p-3 rounded-lg border bg-background"
                >
                  <div className="flex flex-row justify-between items-center w-full mr-2">
                    <p className="font-medium">
                      {participant.name}
                    </p>

                    {!participant.user_id && (
                      <Badge variant="outline" className="text-xs w-fit">
                        Guest
                      </Badge>
                    )}
                  </div>

                  {isOwner && (
                    <Button
                      variant="outline"
                      onClick={() => handleRemoveParticipant(participant.id)}
                      disabled={isRemoving === participant.id}
                    >
                      {isRemoving === participant.id ? "Bezig..." : <Trash />}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deelnemer toevoegen</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              placeholder="Naam van deelnemer"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddParticipant()}
            />
          </div>

          <DialogFooter>
            <Button onClick={handleAddParticipant}>
              Deelnemer inschrijven
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}