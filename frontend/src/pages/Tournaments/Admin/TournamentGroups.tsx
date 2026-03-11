import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, Plus, Minus, Save, Settings, Trophy, Tablet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";
import { tabletAdminService } from "@/services/tabletService";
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
  dbId: number | null; // het echte database id
  name: string;
  participants: Participant[];
}

interface Block {
  id: number;
  name: string;
}

interface TournamentGroupsProps {
  tournament: {
    id: number;
    max_players: number;
    has_consolation_knockout?: boolean;
    tablet_scoring?: boolean;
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
      block_id?: number | null;
      group_participants: { participant: Participant }[];
    }[];
  };
  isOwner?: boolean;
  onUpdate?: () => void;
}

export default function TournamentGroups({ tournament, isOwner = false, onUpdate }: TournamentGroupsProps) {
  const { toast } = useToast();

  const [groups, setGroups] = useState<Group[]>([]);
  const [unassigned, setUnassigned] = useState<Participant[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const [groupSettings, setGroupSettings] = useState({ legs: 1, startScore: 501, qualifiersPerGroup: 2 });
  const [knockoutSettings, setKnockoutSettings] = useState({ knockoutLegs: 3, knockoutFinalLegs: 5, consolationLegs: 3, consolationFinalLegs: 3 });

  // Tablet blok state: { "group-1": 3, "group-2": 5, ... }  (groep-id => block-id)
  const [groupBlockMap, setGroupBlockMap] = useState<Record<string, number | null>>({});
  const [availableBlocks, setAvailableBlocks] = useState<Block[]>([]);

  useEffect(() => {
    if (tournament.groups && tournament.groups.length > 0) {
      const savedGroups: Group[] = tournament.groups.map((g: any) => ({
        id: `group-${g.id}`,
        dbId: g.id,
        name: g.name,
        participants: g.group_participants.map((gp: any) => gp.participant),
      }));
      const assignedIds = savedGroups.flatMap((g) => g.participants.map((p) => p.id));
      setGroups(savedGroups);
      setUnassigned((tournament.participants || []).filter((p: any) => !assignedIds.includes(p.id)));

      const g0 = tournament.groups[0];
      if (g0) {
        setGroupSettings({ legs: g0.legs || 1, startScore: g0.start_score || 501, qualifiersPerGroup: g0.qualifiers_per_group || 2 });
        setKnockoutSettings({ knockoutLegs: g0.knockout_legs || 3, knockoutFinalLegs: g0.knockout_final_legs || 5, consolationLegs: g0.consolation_legs || 3, consolationFinalLegs: g0.consolation_final_legs || 3 });
      }

      // Laad bestaande blok-koppelingen
      const map: Record<string, number | null> = {};
      tournament.groups.forEach((g: any) => {
        map[`group-${g.id}`] = g.block_id ?? null;
      });
      setGroupBlockMap(map);
    } else {
      setGroups([
        { id: "group-1", dbId: null, name: "Groep A", participants: [] },
        { id: "group-2", dbId: null, name: "Groep B", participants: [] },
      ]);
      setUnassigned(tournament.participants || []);
    }
  }, [tournament]);

  // Haal beschikbare GROUP-blokken op als tablet_scoring aan staat
  useEffect(() => {
    if (tournament.tablet_scoring) {
      tabletAdminService.getBlocks(tournament.id)
        .then(data => setAvailableBlocks(data.blocks))
        .catch(() => {});
    }
  }, [tournament.id, tournament.tablet_scoring]);

  const handleBlockLink = async (groupLocalId: string, blockId: number | null) => {
    const group = groups.find(g => g.id === groupLocalId);
    if (!group?.dbId) {
      toast({ title: "Fout", description: "Sla de groepen eerst op voor je een blok koppelt.", variant: "destructive" });
      return;
    }

    setGroupBlockMap(prev => ({ ...prev, [groupLocalId]: blockId }));

    try {
      await tabletAdminService.linkGroupToBlock(group.dbId, blockId);
      toast({ title: blockId ? "Blok gekoppeld!" : "Blok ontkoppeld" });
      onUpdate?.();
    } catch {
      setGroupBlockMap(prev => ({ ...prev, [groupLocalId]: groupBlockMap[groupLocalId] }));
      toast({ title: "Fout", description: "Koppelen mislukt.", variant: "destructive" });
    }
  };

  const totalParticipants = tournament.participants?.length || 0;
  const spotsPerGroup = groups.length > 0 ? Math.ceil(totalParticipants / groups.length) : 0;

  const getAvailableParticipants = (currentGroupId: string, currentParticipantId?: number): Participant[] => {
    const assignedElsewhere = groups.filter((g) => g.id !== currentGroupId).flatMap((g) => g.participants.map((p) => p.id));
    const assignedInThisGroupExceptSlot = (groups.find((g) => g.id === currentGroupId)?.participants ?? []).filter((p) => p.id !== currentParticipantId).map((p) => p.id);
    return tournament.participants.filter((p) => !assignedElsewhere.includes(p.id) && !assignedInThisGroupExceptSlot.includes(p.id));
  };

  const assignToGroup = (participantId: string, groupId: string, slotIndex: number) => {
    if (participantId === "__empty__") return;
    const participant = tournament.participants.find((p) => p.id === Number(participantId));
    if (!participant) return;
    setGroups((prev) => prev.map((g) => {
      const without = g.participants.filter((p) => p.id !== participant.id);
      if (g.id === groupId) return { ...g, participants: [...without, participant] };
      return { ...g, participants: without };
    }));
    setUnassigned((prev) => prev.filter((p) => p.id !== participant.id));
  };

  const clearSlot = (participant: Participant) => {
    setGroups((prev) => prev.map((g) => ({ ...g, participants: g.participants.filter((p) => p.id !== participant.id) })));
    setUnassigned((prev) => [...prev, participant]);
  };

  const handleAddGroup = () => {
    const newNumber = groups.length + 1;
    const letter = String.fromCharCode(64 + newNumber);
    setGroups((prev) => [...prev, { id: `group-new-${newNumber}`, dbId: null, name: `Groep ${letter}`, participants: [] }]);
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
    allParticipants.forEach((participant, index) => { newGroups[index % newGroups.length].participants.push(participant); });
    setGroups(newGroups);
    setUnassigned([]);
  };

  const handleRename = (groupId: string) => {
    setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, name: renameValue } : g)));
    setRenamingId(null);
  };

  const handleSave = async () => {
    try {
      await tournamentAPI.saveGroups(tournament.id, { groups, settings: { ...groupSettings, ...knockoutSettings } });
      toast({ title: "Groepen opgeslagen!", description: "De groepsindeling is opgeslagen." });
      if (onUpdate) onUpdate();
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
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

  const minGroupSize = groups.length > 0 ? Math.min(...groups.map((g) => g.participants.length || spotsPerGroup)) : spotsPerGroup;
  const qualifierOptions = Array.from({ length: Math.max(1, minGroupSize) }, (_, i) => i + 1);

  const isSavedGroup = (groupLocalId: string) => !groupLocalId.startsWith('group-new-');

  return (
    <div className="pt-4 space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-2xl font-bold">Groepsfase</h2>
        {isOwner && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleAutoDistribute}>Automatisch verdelen</Button>
            <Button variant="outline" size="sm" onClick={handleRemoveGroup} disabled={groups.length <= 1}>
              <Minus className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleAddGroup}>
              <Plus className="h-4 w-4 mr-1" /> Groep
            </Button>
            <Button size="sm" onClick={handleSave} className="bg-red-600 hover:bg-red-700 text-white">
              <Save className="mr-2 h-4 w-4" /> Opslaan
            </Button>
          </div>
        )}
      </div>

      {/* Groepsfase instellingen */}
      {isOwner && (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 bg-muted/60 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base">Groepsfase instellingen</span>
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm text-muted-foreground">Best of (Legs)</Label>
              <Select value={String(groupSettings.legs)} onValueChange={(v) => setGroupSettings({ ...groupSettings, legs: Number(v) })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{legsOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Startscore</Label>
              <Select value={String(groupSettings.startScore)} onValueChange={(v) => setGroupSettings({ ...groupSettings, startScore: Number(v) })}>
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
              <Label className="text-sm text-muted-foreground">Doorstromers per groep</Label>
              <Select value={String(groupSettings.qualifiersPerGroup)} onValueChange={(v) => setGroupSettings({ ...groupSettings, qualifiersPerGroup: Number(v) })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{qualifierOptions.map((n) => <SelectItem key={n} value={String(n)}>Top {n}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* Knockout instellingen */}
      {isOwner && (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 bg-muted/60 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base">Knockout instellingen</span>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm text-muted-foreground">Knockout — Best of (Legs)</Label>
                <Select value={String(knockoutSettings.knockoutLegs)} onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, knockoutLegs: Number(v) })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{legsOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Knockout Finale — Best of (Legs)</Label>
                <Select value={String(knockoutSettings.knockoutFinalLegs)} onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, knockoutFinalLegs: Number(v) })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{legsOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {tournament.has_consolation_knockout && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
                <div>
                  <Label className="text-sm text-muted-foreground">Troost Knockout — Best of (Legs)</Label>
                  <Select value={String(knockoutSettings.consolationLegs)} onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, consolationLegs: Number(v) })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{legsOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Troost Finale — Best of (Legs)</Label>
                  <Select value={String(knockoutSettings.consolationFinalLegs)} onValueChange={(v) => setKnockoutSettings({ ...knockoutSettings, consolationFinalLegs: Number(v) })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{legsOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Groepen grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((group) => {
          const slots = Array.from({ length: spotsPerGroup }, (_, i) => group.participants[i] ?? null);
          const linkedBlockId = groupBlockMap[group.id] ?? null;
          const linkedBlock = availableBlocks.find(b => b.id === linkedBlockId);
          const isSaved = isSavedGroup(group.id);

          return (
            <div key={group.id} className="rounded-xl border border-border overflow-hidden">
              {/* Group header */}
              <div className="flex items-center justify-between px-5 py-4 bg-muted/60 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  {renamingId === group.id && isOwner ? (
                    <Input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => handleRename(group.id)}
                      onKeyDown={(e) => e.key === "Enter" && handleRename(group.id)}
                      className="h-7 text-sm font-bold w-32"
                      autoFocus
                    />
                  ) : (
                    <span
                      className={`font-bold text-base ${isOwner ? "cursor-pointer hover:text-red-600 transition-colors" : ""}`}
                      onClick={() => { if (isOwner) { setRenamingId(group.id); setRenameValue(group.name); } }}
                    >
                      {group.name}
                    </span>
                  )}
                </div>
                <Badge variant="outline" className="text-xs">
                  {group.participants.length}/{spotsPerGroup}
                </Badge>
              </div>

              {/* Slots */}
              <div className="p-3 space-y-1.5">
                {slots.map((participant, slotIndex) => {
                  if (!isOwner) {
                    return (
                      <div
                        key={slotIndex}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${slotIndex % 2 !== 0 ? 'bg-muted/30' : 'hover:bg-muted/20'}`}
                      >
                        <span className="w-5 text-center text-xs font-bold text-muted-foreground shrink-0">{slotIndex + 1}</span>
                        {participant ? (
                          <>
                            <span className="font-medium truncate">{participant.name}</span>
                            {participant.user_id && (
                              <Badge variant="outline" className="text-[10px] ml-auto shrink-0">DZ</Badge>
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
                    <div key={slotIndex} className={`rounded-lg overflow-hidden ${slotIndex % 2 !== 0 ? 'bg-muted/20' : ''}`}>
                      <Select
                        value={participant ? String(participant.id) : "__empty__"}
                        onValueChange={(val) => {
                          if (val === "__empty__" && participant) clearSlot(participant);
                          else if (val !== "__empty__") assignToGroup(val, group.id, slotIndex);
                        }}
                      >
                        <SelectTrigger className="w-full border-0 bg-transparent focus:ring-0 [&>span]:whitespace-normal [&>span]:truncate">
                          <SelectValue>
                            {participant ? (
                              <span>{participant.name}{participant.user_id ? " (DZ)" : ""}</span>
                            ) : (
                              <span className="text-muted-foreground">— Kies speler —</span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__empty__">— Leeg —</SelectItem>
                          {available.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name}{p.user_id ? " (DZ)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>

              {/* Tablet blok koppeling — alleen voor opgeslagen groepen als tablet_scoring aan */}
              {isOwner && tournament.tablet_scoring && isSaved && (
                <div className="px-3 pb-3 pt-1 border-t border-border/50">
                  <div className="flex items-center gap-2">
                    <Tablet className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <Select
                      value={linkedBlockId ? String(linkedBlockId) : "__none__"}
                      onValueChange={(val) => handleBlockLink(group.id, val === "__none__" ? null : Number(val))}
                    >
                      <SelectTrigger className="h-8 text-xs border-dashed flex-1">
                        <SelectValue>
                          {linkedBlock
                            ? <span className="text-blue-500 font-medium">{linkedBlock.name}</span>
                            : <span className="text-muted-foreground">Geen tablet gekoppeld</span>
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— Geen tablet —</SelectItem>
                        {availableBlocks.map(b => (
                          <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {availableBlocks.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1 pl-5">
                      Maak eerst een blok aan in het Tablets-tabblad.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}