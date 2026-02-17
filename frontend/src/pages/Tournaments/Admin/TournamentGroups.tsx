import { useState } from "react";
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
  };
  isOwner?: boolean;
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

  // ← ADD: registreer als droppable zone
  const { setNodeRef, isOver } = useDroppable({
    id: group.id,
  });

  return (
    <Card className={`flex-1 min-w-[220px] ${isOver ? 'border-primary border-2' : ''}`}>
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
          {/* ← ADD: setNodeRef op de drop zone */}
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

export default function TournamentGroups({ tournament, isOwner = false }: TournamentGroupsProps) {
  const { toast } = useToast();

  const initializeGroups = (): { groups: Group[]; unassigned: Participant[] } => {
    return {
      groups: [
        { id: "group-1", name: "Groep A", participants: [] },
        { id: "group-2", name: "Groep B", participants: [] },
      ],
      unassigned: tournament.participants || [],
    };
  };

  const [groups, setGroups] = useState<Group[]>(initializeGroups().groups);
  const [unassigned, setUnassigned] = useState<Participant[]>(initializeGroups().unassigned);
  const [activeParticipant, setActiveParticipant] = useState<Participant | null>(null);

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
    const overId = String(over.id); // ← FIX: altijd naar string converteren

    const activeContainer = findContainer(activeId);

    // Bepaal de target container
    let overContainer = overId;
    if (!overId.startsWith("group-") && overId !== "unassigned") {
      // over.id is een participant, zoek zijn container
      overContainer = findContainer(Number(overId));
    }

    if (!overContainer || activeContainer === overContainer) return;

    // Haal de participant op uit de juiste container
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

  const handleSave = () => {
    console.log("Saving groups:", groups);
    toast({
      title: "Groepen opgeslagen!",
      description: "De groepsindeling is opgeslagen.",
    });
  };

  return (
    <div className="pt-4 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Groepsfase</h2>
        {isOwner && (
          <div className="flex gap-2">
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

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {/* Unassigned participants */}
        {unassigned.length > 0 && (
          <Card>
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

        {/* Groups */}
        <div className="flex flex-wrap gap-4">
          {groups.map((group) => (
            <GroupContainer
              key={group.id}
              group={group}
              isOwner={isOwner}
              onRename={handleRenameGroup}
            />
          ))}
        </div>

        {/* Drag overlay */}
        <DragOverlay>
          {activeParticipant && (
            <div className="flex items-center gap-2 p-2 rounded-lg border bg-background shadow-lg opacity-90">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{activeParticipant.name}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}