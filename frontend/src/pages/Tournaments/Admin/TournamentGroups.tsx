import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, Plus, Minus, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Participant {
  id: number;
  name: string;
  user_id: number | null;
}

interface Group {
  id: string;
  name: string;
  participants: Participant[];
}

interface TournamentGroupsProps {
  tournament: {
    id: number;
    max_players: number;
    participants: Participant[];
    groups?: {
      id: number;
      name: string;
      legs?: number;
      start_score?: number;
      group_participants: {
        participant: Participant;
      }[];
    }[];
  };
  isOwner?: boolean;
  onUpdate?: () => void;
}

export default function TournamentGroups({
  tournament,
  isOwner = false,
  onUpdate,
}: TournamentGroupsProps) {
  const { toast } = useToast();

  const [groups, setGroups] = useState<Group[]>([]);
  const [unassigned, setUnassigned] = useState<Participant[]>([]);
  const [groupSettings, setGroupSettings] = useState({ legs: 1, startScore: 501 });
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    if (tournament.groups && tournament.groups.length > 0) {
      const savedGroups: Group[] = tournament.groups.map((g: any) => ({
        id: `group-${g.id}`,
        name: g.name,
        participants: g.group_participants.map((gp: any) => gp.participant),
      }));
      const assignedIds = savedGroups.flatMap((g) => g.participants.map((p) => p.id));
      const unassignedParticipants = (tournament.participants || []).filter(
        (p: any) => !assignedIds.includes(p.id)
      );
      setGroups(savedGroups);
      setUnassigned(unassignedParticipants);
      if (tournament.groups[0]) {
        setGroupSettings({
          legs: tournament.groups[0].legs || 1,
          startScore: tournament.groups[0].start_score || 501,
        });
      }
    } else {
      setGroups([
        { id: "group-1", name: "Groep A", participants: [] },
        { id: "group-2", name: "Groep B", participants: [] },
      ]);
      setUnassigned(tournament.participants || []);
    }
  }, [tournament]);

  const totalParticipants = tournament.participants?.length || 0;
  const spotsPerGroup = groups.length > 0 ? Math.ceil(totalParticipants / groups.length) : 0;

  // Returns participants available for a specific slot:
  // - not assigned to any OTHER group
  // - not assigned to another slot in THIS group (except the current slot's own participant)
  const getAvailableParticipants = (currentGroupId: string, currentParticipantId?: number): Participant[] => {
    const assignedElsewhere = groups
      .filter((g) => g.id !== currentGroupId)
      .flatMap((g) => g.participants.map((p) => p.id));

    const assignedInThisGroupExceptSlot = (groups.find((g) => g.id === currentGroupId)?.participants ?? [])
      .filter((p) => p.id !== currentParticipantId)
      .map((p) => p.id);

    return tournament.participants.filter(
      (p) => !assignedElsewhere.includes(p.id) && !assignedInThisGroupExceptSlot.includes(p.id)
    );
  };

  const assignToGroup = (participantId: string, groupId: string, slotIndex: number) => {
    if (participantId === "__empty__") return;

    const allParticipants = tournament.participants;
    const participant = allParticipants.find((p) => p.id === Number(participantId));
    if (!participant) return;

    setGroups((prev) =>
      prev.map((g) => {
        // Remove participant from all groups
        const without = g.participants.filter((p) => p.id !== participant.id);
        if (g.id === groupId) {
          return { ...g, participants: [...without, participant] };
        }
        return { ...g, participants: without };
      })
    );
    setUnassigned((prev) => prev.filter((p) => p.id !== participant.id));
  };

  const clearSlot = (participant: Participant) => {
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        participants: g.participants.filter((p) => p.id !== participant.id),
      }))
    );
    setUnassigned((prev) => [...prev, participant]);
  };

  const handleAddGroup = () => {
    const newNumber = groups.length + 1;
    const letter = String.fromCharCode(64 + newNumber);
    setGroups((prev) => [
      ...prev,
      { id: `group-new-${newNumber}`, name: `Groep ${letter}`, participants: [] },
    ]);
  };

  const handleRemoveGroup = () => {
    if (groups.length <= 1) return;
    const lastGroup = groups[groups.length - 1];
    setUnassigned((prev) => [...prev, ...lastGroup.participants]);
    setGroups((prev) => prev.slice(0, -1));
  };

  const handleAutoDistribute = () => {
    const allParticipants = [...unassigned, ...groups.flatMap((g) => g.participants)];
    const newGroups = groups.map((g) => ({ ...g, participants: [] as Participant[] }));
    allParticipants.forEach((participant, index) => {
      newGroups[index % newGroups.length].participants.push(participant);
    });
    setGroups(newGroups);
    setUnassigned([]);
  };

  const handleRename = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name: renameValue } : g))
    );
    setRenamingId(null);
  };

  const handleSave = async () => {
    try {
      await tournamentAPI.saveGroups(tournament.id, { groups, settings: groupSettings });
      toast({ title: "Groepen opgeslagen!", description: "De groepsindeling is opgeslagen." });
      if (onUpdate) onUpdate();
    } catch (error: any) {
      toast({
        title: "Fout bij opslaan",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="pt-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <h2 className="text-3xl font-bold">Groepsfase</h2>
        {isOwner && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleAutoDistribute}>
              Automatisch verdelen
            </Button>
            <Button variant="outline" size="sm" onClick={handleRemoveGroup} disabled={groups.length <= 1}>
              <Minus className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleAddGroup}>
              <Plus className="h-4 w-4" />
              Groep
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Save className="mr-2 h-4 w-4" />
              Opslaan
            </Button>
          </div>
        )}
      </div>

      {/* Game instellingen */}
      {isOwner && (
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Game instellingen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="legs">Best of (Legs)</Label>
                <Select
                  value={String(groupSettings.legs)}
                  onValueChange={(value) =>
                    setGroupSettings({ ...groupSettings, legs: Number(value) })
                  }
                >
                  <SelectTrigger id="legs" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Best of 1</SelectItem>
                    <SelectItem value="3">Best of 3</SelectItem>
                    <SelectItem value="5">Best of 5</SelectItem>
                    <SelectItem value="7">Best of 7</SelectItem>
                    <SelectItem value="9">Best of 9</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="startScore">Startscore</Label>
                <Select
                  value={String(groupSettings.startScore)}
                  onValueChange={(value) =>
                    setGroupSettings({ ...groupSettings, startScore: Number(value) })
                  }
                >
                  <SelectTrigger id="startScore" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="170">170</SelectItem>
                    <SelectItem value="301">301</SelectItem>
                    <SelectItem value="501">501</SelectItem>
                    <SelectItem value="701">701</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Groepen */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((group) => {
          const slots = Array.from({ length: spotsPerGroup }, (_, i) => group.participants[i] ?? null);

          return (
            <Card key={group.id} className="w-full border border-border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  {renamingId === group.id && isOwner ? (
                    <Input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => handleRename(group.id)}
                      onKeyDown={(e) => e.key === "Enter" && handleRename(group.id)}
                      className="h-7 text-sm font-semibold"
                      autoFocus
                    />
                  ) : (
                    <CardTitle
                      className={`text-base ${isOwner ? "cursor-pointer hover:text-primary" : ""}`}
                      onClick={() => {
                        if (isOwner) {
                          setRenamingId(group.id);
                          setRenameValue(group.name);
                        }
                      }}
                    >
                      {group.name}
                    </CardTitle>
                  )}
                  <Badge variant="outline" className="ml-2 flex-shrink-0">
                    <Users className="h-3 w-3 mr-1" />
                    {group.participants.length}/{spotsPerGroup}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {slots.map((participant, slotIndex) => {
                    if (!isOwner) {
                      return (
                        <div
                          key={slotIndex}
                          className="flex items-center gap-2 p-2 rounded-lg border bg-background min-h-[36px]"
                        >
                          {participant ? (
                            <>
                              <span className="text-sm font-medium">{participant.name}</span>
                              {participant.user_id && (
                                <Badge variant="outline" className="text-xs ml-auto">DartsZone</Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">Lege plek</span>
                          )}
                        </div>
                      );
                    }

                    const available = getAvailableParticipants(group.id, participant?.id);

                    return (
                      <Select
                        key={slotIndex}
                        value={participant ? String(participant.id) : "__empty__"}
                        onValueChange={(val) => {
                          if (val === "__empty__" && participant) {
                            clearSlot(participant);
                          } else if (val !== "__empty__") {
                            assignToGroup(val, group.id, slotIndex);
                          }
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue>
                            {participant ? (
                              <span>
                                {participant.name}
                                {participant.user_id ? " (DartsZone)" : ""}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">— Kies speler —</span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__empty__">— Leeg —</SelectItem>
                          {available.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name}
                              {p.user_id ? " (DartsZone)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}