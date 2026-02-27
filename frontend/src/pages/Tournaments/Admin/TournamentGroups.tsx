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
    has_consolation_knockout?: boolean;
    participants: Participant[];
    groups?: {
      id: number;
      name: string;
      legs?: number;
      start_score?: number;
      qualifiers_per_group?: number;
      knockout_legs?: number;
      knockout_final_legs?: number;
      consolation_legs?: number;
      consolation_final_legs?: number;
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
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const [groupSettings, setGroupSettings] = useState({
    legs: 1,
    startScore: 501,
    qualifiersPerGroup: 2,
  });

  const [knockoutSettings, setKnockoutSettings] = useState({
    knockoutLegs: 3,
    knockoutFinalLegs: 5,
    consolationLegs: 3,
    consolationFinalLegs: 3,
  });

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

      const g0 = tournament.groups[0];
      if (g0) {
        setGroupSettings({
          legs: g0.legs || 1,
          startScore: g0.start_score || 501,
          qualifiersPerGroup: g0.qualifiers_per_group || 2,
        });
        setKnockoutSettings({
          knockoutLegs: g0.knockout_legs || 3,
          knockoutFinalLegs: g0.knockout_final_legs || 5,
          consolationLegs: g0.consolation_legs || 3,
          consolationFinalLegs: g0.consolation_final_legs || 3,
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
    const participant = tournament.participants.find((p) => p.id === Number(participantId));
    if (!participant) return;

    setGroups((prev) =>
      prev.map((g) => {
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
      await tournamentAPI.saveGroups(tournament.id, {
        groups,
        settings: {
          ...groupSettings,
          ...knockoutSettings,
        },
      });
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

  const legsOptions = [
    { value: "1", label: "Best of 1" },
    { value: "3", label: "Best of 3" },
    { value: "5", label: "Best of 5" },
    { value: "7", label: "Best of 7" },
    { value: "9", label: "Best of 9" },
    { value: "11", label: "Best of 11" },
  ];

  // Max qualifiers = smallest group size
  const minGroupSize = groups.length > 0
    ? Math.min(...groups.map((g) => g.participants.length || spotsPerGroup))
    : spotsPerGroup;

  const qualifierOptions = Array.from(
    { length: Math.max(1, minGroupSize) },
    (_, i) => i + 1
  );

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

      {/* Groepsfase instellingen */}
      {isOwner && (
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Groepsfase instellingen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Best of (Legs)</Label>
                <Select
                  value={String(groupSettings.legs)}
                  onValueChange={(v) => setGroupSettings({ ...groupSettings, legs: Number(v) })}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {legsOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Startscore</Label>
                <Select
                  value={String(groupSettings.startScore)}
                  onValueChange={(v) => setGroupSettings({ ...groupSettings, startScore: Number(v) })}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="170">170</SelectItem>
                    <SelectItem value="301">301</SelectItem>
                    <SelectItem value="501">501</SelectItem>
                    <SelectItem value="701">701</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Doorstromers per groep</Label>
                <Select
                  value={String(groupSettings.qualifiersPerGroup)}
                  onValueChange={(v) => setGroupSettings({ ...groupSettings, qualifiersPerGroup: Number(v) })}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {qualifierOptions.map((n) => (
                      <SelectItem key={n} value={String(n)}>Top {n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Knockout instellingen */}
      {isOwner && (
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Knockout instellingen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Knockout — Best of (Legs)</Label>
                <Select
                  value={String(knockoutSettings.knockoutLegs)}
                  onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, knockoutLegs: Number(v) })}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {legsOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Knockout Finale — Best of (Legs)</Label>
                <Select
                  value={String(knockoutSettings.knockoutFinalLegs)}
                  onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, knockoutFinalLegs: Number(v) })}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {legsOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {tournament.has_consolation_knockout && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                <div>
                  <Label>Troost Knockout — Best of (Legs)</Label>
                  <Select
                    value={String(knockoutSettings.consolationLegs)}
                    onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, consolationLegs: Number(v) })}
                  >
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {legsOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Troost Finale — Best of (Legs)</Label>
                  <Select
                    value={String(knockoutSettings.consolationFinalLegs)}
                    onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, consolationFinalLegs: Number(v) })}
                  >
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {legsOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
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
                              <span>{participant.name}{participant.user_id ? " (DartsZone)" : ""}</span>
                            ) : (
                              <span className="text-muted-foreground">— Kies speler —</span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__empty__">— Leeg —</SelectItem>
                          {available.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name}{p.user_id ? " (DartsZone)" : ""}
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