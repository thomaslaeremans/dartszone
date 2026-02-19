import { useState, useEffect } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  useDroppable
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GripVertical, Users, Plus, Minus, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return isMobile;
}

function SortableParticipant({ participant }: { participant: Participant }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: participant.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 p-2 rounded-lg border bg-background cursor-grab active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      <span className="text-sm font-medium">{participant.name}</span>
      {participant.user_id && (
        <Badge variant="outline" className="text-xs ml-auto">
          DartsZone
        </Badge>
      )}
    </div>
  );
}

function GroupContainer({
  group,
  isOwner,
  onRename,
}: {
  group: Group;
  isOwner: boolean;
  onRename: (groupId: string, name: string) => void;
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(group.name);

  const { setNodeRef, isOver } = useDroppable({
    id: group.id,
  });

  return (
    <Card className={`w-full border ${isOver ? 'border-primary border-2' : 'border-border'}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          {isRenaming && isOwner ? (
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={() => {
                onRename(group.id, newName);
                setIsRenaming(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onRename(group.id, newName);
                  setIsRenaming(false);
                }
              }}
              className="h-7 text-sm font-semibold"
              autoFocus
            />
          ) : (
            <CardTitle
              className={`text-base ${isOwner ? "cursor-pointer hover:text-primary" : ""}`}
              onClick={() => isOwner && setIsRenaming(true)}
            >
              {group.name}
            </CardTitle>
          )}
          <Badge variant="outline" className="ml-2 flex-shrink-0">
            <Users className="h-3 w-3 mr-1" />
            {group.participants.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <SortableContext
          items={group.participants.map((p) => p.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef} className="space-y-2 min-h-[80px]">
            {group.participants.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4 border border-dashed rounded-lg">
                Sleep hier een speler naartoe
              </p>
            ) : (
              group.participants.map((participant) => (
                <SortableParticipant
                  key={participant.id}
                  participant={participant}
                />
              ))
            )}
          </div>
        </SortableContext>
      </CardContent>
    </Card>
  );
}

function MobileGroupCard({ group }: { group: Group }) {
  return (
    <Card className="w-full border border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{group.name}</CardTitle>
          <Badge variant="outline" className="ml-2 flex-shrink-0">
            <Users className="h-3 w-3 mr-1" />
            {group.participants.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 min-h-[60px]">
          {group.participants.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4 border border-dashed rounded-lg">
              Geen spelers ingedeeld
            </p>
          ) : (
            group.participants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center gap-2 p-2 rounded-lg border bg-background"
              >
                <span className="text-sm font-medium">{participant.name}</span>
                {participant.user_id && (
                  <Badge variant="outline" className="text-xs ml-auto">
                    DartsZone
                  </Badge>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function TournamentGroups({ tournament, isOwner = false, onUpdate }: TournamentGroupsProps) {
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [groups, setGroups] = useState<Group[]>([]);
  const [unassigned, setUnassigned] = useState<Participant[]>([]);
  const [activeParticipant, setActiveParticipant] = useState<Participant | null>(null);
  const [groupSettings, setGroupSettings] = useState({
    legs: 1,
    startScore: 501,
  });

  const initializeGroups = (): { groups: Group[]; unassigned: Participant[] } => {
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

      return {
        groups: savedGroups,
        unassigned: unassignedParticipants,
      };
    }

    return {
      groups: [
        { id: "group-1", name: "Groep A", participants: [] },
        { id: "group-2", name: "Groep B", participants: [] },
      ],
      unassigned: tournament.participants || [],
    };
  };

  // Initialize/update when tournament data changes
  useEffect(() => {
    const initialized = initializeGroups();
    setGroups(initialized.groups);
    setUnassigned(initialized.unassigned);
    
    // Update settings
    if (tournament.groups?.[0]) {
      setGroupSettings({
        legs: tournament.groups[0].legs || 1,
        startScore: tournament.groups[0].start_score || 501,
      });
    }
  }, [tournament]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const findContainer = (participantId: number): string => {
    if (unassigned.find((p) => p.id === participantId)) return "unassigned";
    const group = groups.find((g) => g.participants.find((p) => p.id === participantId));
    return group?.id || "";
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const allParticipants = [...unassigned, ...groups.flatMap((g) => g.participants)];
    const participant = allParticipants.find((p) => p.id === active.id);
    setActiveParticipant(participant || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as number;
    const overId = String(over.id);
    const activeContainer = findContainer(activeId);

    let overContainer = overId;
    if (!overId.startsWith("group-") && overId !== "unassigned") {
      overContainer = findContainer(Number(overId));
    }

    if (!overContainer || activeContainer === overContainer) return;

    const getParticipant = (id: number): Participant | undefined => {
      const fromUnassigned = unassigned.find((p) => p.id === id);
      if (fromUnassigned) return fromUnassigned;
      for (const g of groups) {
        const found = g.participants.find((p) => p.id === id);
        if (found) return found;
      }
    };

    const participant = getParticipant(activeId);
    if (!participant) return;

    if (activeContainer === "unassigned") {
      setUnassigned((prev) => prev.filter((p) => p.id !== activeId));
      setGroups((prev) =>
        prev.map((g) =>
          g.id === overContainer
            ? { ...g, participants: [...g.participants, participant] }
            : g
        )
      );
    } else if (overContainer === "unassigned") {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === activeContainer
            ? { ...g, participants: g.participants.filter((p) => p.id !== activeId) }
            : g
        )
      );
      setUnassigned((prev) => [...prev, participant]);
    } else {
      setGroups((prev) =>
        prev.map((g) => {
          if (g.id === activeContainer) {
            return { ...g, participants: g.participants.filter((p) => p.id !== activeId) };
          }
          if (g.id === overContainer) {
            return { ...g, participants: [...g.participants, participant] };
          }
          return g;
        })
      );
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveParticipant(null);
  };

  const handleAddGroup = () => {
    const newNumber = groups.length + 1;
    const letter = String.fromCharCode(64 + newNumber);
    setGroups((prev) => [
      ...prev,
      { id: `group-${newNumber}`, name: `Groep ${letter}`, participants: [] },
    ]);
  };

  const handleRemoveGroup = () => {
    if (groups.length <= 1) return;
    const lastGroup = groups[groups.length - 1];
    setUnassigned((prev) => [...prev, ...lastGroup.participants]);
    setGroups((prev) => prev.slice(0, -1));
  };

  const handleRenameGroup = (groupId: string, newName: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name: newName } : g))
    );
  };

  const handleAutoDistribute = () => {
    const allParticipants = [...unassigned, ...groups.flatMap((g) => g.participants)];
    const newGroups = groups.map((g) => ({ ...g, participants: [] as Participant[] }));

    allParticipants.forEach((participant, index) => {
      const groupIndex = index % newGroups.length;
      newGroups[groupIndex].participants.push(participant);
    });

    setGroups(newGroups);
    setUnassigned([]);
  };

  const handleSave = async () => {
    try {
      await tournamentAPI.saveGroups(tournament.id, {
        groups,
        settings: groupSettings
      });
      toast({
        title: "Groepen opgeslagen!",
        description: "De groepsindeling en instellingen zijn opgeslagen.",
      });
      
      // Trigger parent refresh
      if (onUpdate) {
        onUpdate();
      }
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
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <h2 className="text-3xl font-bold">Groepsfase</h2>
        {isOwner && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleAutoDistribute}>
              Automatisch verdelen
            </Button>
            {!isMobile && (
              <>
                <Button variant="outline" size="sm" onClick={handleRemoveGroup} disabled={groups.length <= 1}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={handleAddGroup}>
                  <Plus className="h-4 w-4" />
                  Groep
                </Button>
              </>
            )}
            <Button size="sm" onClick={handleSave}>
              <Save className="mr-2 h-4 w-4" />
              Opslaan
            </Button>
          </div>
        )}
      </div>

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
                  onValueChange={(value) => setGroupSettings({ ...groupSettings, legs: Number(value) })}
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
                  onValueChange={(value) => setGroupSettings({ ...groupSettings, startScore: Number(value) })}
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

      {isMobile ? (
        <div className="space-y-4">
          {unassigned.length > 0 && (
            <Card className="w-full border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Niet ingedeeld
                  <Badge variant="outline">{unassigned.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {unassigned.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center gap-2 p-2 rounded-lg border bg-background"
                    >
                      <span className="text-sm font-medium">{participant.name}</span>
                      {participant.user_id && (
                        <Badge variant="outline" className="text-xs ml-auto">
                          DartsZone
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          <div className="grid grid-cols-1 gap-4">
            {groups.map((group) => (
              <MobileGroupCard key={group.id} group={group} />
            ))}
          </div>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {unassigned.length > 0 && (
            <Card className="w-full border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Niet ingedeeld
                  <Badge variant="outline">{unassigned.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SortableContext
                  id="unassigned"
                  items={unassigned.map((p) => p.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div id="unassigned" className="flex flex-wrap gap-2">
                    {unassigned.map((participant) => (
                      <SortableParticipant
                        key={participant.id}
                        participant={participant}
                      />
                    ))}
                  </div>
                </SortableContext>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((group) => (
              <GroupContainer
                key={group.id}
                group={group}
                isOwner={isOwner}
                onRename={handleRenameGroup}
              />
            ))}
          </div>

          <DragOverlay>
            {activeParticipant && (
              <div className="flex items-center gap-2 p-2 rounded-lg border bg-background shadow-lg opacity-90">
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{activeParticipant.name}</span>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}