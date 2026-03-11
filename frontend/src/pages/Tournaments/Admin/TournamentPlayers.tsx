import { Button } from "@/components/ui/button";
import { UserPlus, Trash, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { tournamentAPI } from "@/services/tournamentService";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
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
  onUpdate?: () => void;
}

export default function TournamentPlayers({ tournament, isOwner = false, onUpdate }: TournamentInfoProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [participants, setParticipants] = useState<Participant[]>(tournament.participants || []);
  const [isRemoving, setIsRemoving] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    setParticipants(tournament.participants || []);
  }, [tournament.participants]);

  const spotsLeft = tournament.max_players - participants.length;

  const handleRemoveParticipant = async (participantId: number) => {
    if (!user) return;
    setIsRemoving(participantId);
    try {
      await tournamentAPI.removeParticipant(tournament.id, participantId);
      toast({ title: "Deelnemer verwijderd" });
      setParticipants(prev => prev.filter(p => p.id !== participantId));
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Verwijderen mislukt", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally {
      setIsRemoving(null);
    }
  };

  const handleAddParticipant = async () => {
    if (!newName.trim()) return;
    try {
      const response = await tournamentAPI.addParticipant(tournament.id, { name: newName, user_id: null });
      setParticipants(prev => [...prev, response.participant]);
      toast({ title: "Deelnemer toegevoegd", description: `${newName} is toegevoegd aan het toernooi.` });
      setNewName("");
      setOpen(false);
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Toevoegen mislukt", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 pt-4">

      <div className="rounded-xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex flex-col items-start gap-4 md:items-center md:flex-row justify-between px-5 py-4 bg-muted/60 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base">Deelnemers</span>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className={`text-sm font-semibold px-3 py-1 ${
                spotsLeft > 0
                  ? "border-green-500 text-green-600 bg-green-50 dark:bg-green-950/40"
                  : "border-red-500 text-red-600 bg-red-50 dark:bg-red-950/40"
              }`}
            >
              {participants.length} / {tournament.max_players}
            </Badge>
            {isOwner && (
              <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white" onClick={() => setOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Toevoegen
              </Button>
            )}
          </div>
        </div>

        {/* List */}
        {participants.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nog geen deelnemers ingeschreven</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {participants.map((participant, index) => (
              <div
                key={participant.id}
                className={`flex items-center gap-3 px-5 py-3 ${index % 2 === 1 ? "bg-muted/30" : ""}`}
              >
                <span className="text-xs font-mono text-muted-foreground w-6 shrink-0 text-right">{index + 1}</span>
                <div className="w-7 h-7 rounded-full bg-red-600/10 border border-red-600/20 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-red-600">{participant.name.charAt(0).toUpperCase()}</span>
                </div>
                <span className="flex-1 font-medium text-sm">{participant.name}</span>
                {!participant.user_id && (
                  <Badge variant="outline" className="text-xs text-muted-foreground">Guest</Badge>
                )}
                {isOwner && (
                  <button
                    onClick={() => handleRemoveParticipant(participant.id)}
                    disabled={isRemoving === participant.id}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50"
                  >
                    {isRemoving === participant.id
                      ? <span className="text-[10px]">...</span>
                      : <Trash className="h-3.5 w-3.5 text-red-700" />}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deelnemer toevoegen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Input
              placeholder="Naam van deelnemer"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddParticipant()}
            />
          </div>
          <DialogFooter>
            <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={handleAddParticipant}>
              Deelnemer inschrijven
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}