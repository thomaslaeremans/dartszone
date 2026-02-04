import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Pencil, User } from "lucide-react";

type PlayerItem = {
  id: string;
  name: string;
  isManual: boolean;
};

export default function GroupsAdmin({ tournament }: { tournament: any }) {
  const [groupCount, setGroupCount] = useState(2);

  // Alle spelers uit het toernooi (ondersteunt zowel p.name als p.user.name)
  const players: PlayerItem[] =
    tournament.participant_records?.map((p: any) => ({
      id: `player-${p.id}`,
      name: p.name || p.user?.name || "Onbekende speler",
      isManual: p.user_id === null, // handmatig toegevoegd
    })) ?? [];

  // Niet-toegewezen spelers
  const [unassigned, setUnassigned] = useState<PlayerItem[]>(players);

  // Sync unassigned wanneer players verandert
  useEffect(() => {
    setUnassigned(players);
  }, [players]);

  // Groepen
  const [groups, setGroups] = useState<Record<string, PlayerItem[]>>({});

  // Groepen opnieuw opbouwen wanneer groupCount verandert
  useEffect(() => {
    const names = Array.from({ length: groupCount }, (_, i) =>
      String.fromCharCode(65 + i)
    );

    setGroups((prev) => {
      const newGroups: Record<string, PlayerItem[]> = {};

      names.forEach((g) => {
        newGroups[g] = prev[g] ?? [];
      });

      return newGroups;
    });
  }, [groupCount]);

  const groupNames = Object.keys(groups);

  // ⭐ AUTOMATISCHE VERDELING
  function autoDistribute() {
    if (players.length === 0) return;

    const newGroups: Record<string, PlayerItem[]> = {};
    groupNames.forEach((g) => (newGroups[g] = []));

    let index = 0;

    players.forEach((player) => {
      const groupName = groupNames[index % groupCount];
      newGroups[groupName].push(player);
      index++;
    });

    setGroups(newGroups);
    setUnassigned([]); // alles is verdeeld
  }

  return (
    <div className="space-y-6 mt-6">
      <h2 className="text-2xl font-bold">Groepen indelen</h2>

      {/* Aantal groepen kiezen */}
      <div className="flex items-center gap-4">
        <p className="font-medium">Aantal groepen:</p>

        <select
          className="border rounded p-2"
          value={groupCount}
          onChange={(e) => setGroupCount(Number(e.target.value))}
        >
          {[2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <Button onClick={autoDistribute}>Automatisch verdelen</Button>
      </div>

      {/* Layout: spelers links, groepen rechts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* NIET-TOEGEWEZEN SPELERS */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Spelers ({unassigned.length})</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2">
            {unassigned.length === 0 && (
              <p className="text-muted-foreground">Alle spelers zijn verdeeld</p>
            )}

            {unassigned.map((player) => (
              <div
                key={player.id}
                className="p-2 border rounded bg-muted/30 text-sm flex items-center gap-2"
              >
                {player.isManual ? (
                  <Pencil size={14} className="text-yellow-600" />
                ) : (
                  <User size={14} className="text-blue-600" />
                )}
                {player.name}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* GROEPEN */}
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupNames.map((group) => (
            <Card key={group}>
              <CardHeader>
                <CardTitle>Groep {group}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-2">
                {groups[group].length === 0 && (
                  <p className="text-muted-foreground text-sm">
                    Nog geen spelers in deze groep
                  </p>
                )}

                {groups[group].map((player) => (
                  <div
                    key={player.id}
                    className="p-2 border rounded bg-muted/30 text-sm flex items-center gap-2"
                  >
                    {player.isManual ? (
                      <Pencil size={14} className="text-yellow-600" />
                    ) : (
                      <User size={14} className="text-blue-600" />
                    )}
                    {player.name}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <Button>Groepen opslaan</Button>
        <Button variant="destructive">Tornooi starten</Button>
      </div>
    </div>
  );
}