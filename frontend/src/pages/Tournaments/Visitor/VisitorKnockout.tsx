import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";

interface KnockoutMatch {
  id: number;
  bracket_type: 'main' | 'consolation';
  round: number;
  position: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1?: { id: number; name: string };
  player2?: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
  legs: number;
  start_score: number;
}

interface VisitorKnockoutProps {
  tournament: {
    knockout_matches?: KnockoutMatch[];
  };
  bracketType: 'main' | 'consolation';
}

export default function VisitorKnockout({ tournament, bracketType }: VisitorKnockoutProps) {
  const matches = tournament.knockout_matches?.filter(m => m.bracket_type === bracketType) || [];

  const matchesByRound: Record<number, KnockoutMatch[]> = {};
  matches.forEach(match => {
    if (!matchesByRound[match.round]) matchesByRound[match.round] = [];
    matchesByRound[match.round].push(match);
  });

  const rounds = Object.keys(matchesByRound).map(Number).sort((a, b) => b - a);
  const maxRound = rounds[0] ?? 1;
  const minRound = rounds[rounds.length - 1] ?? 1;
  const firstRoundSlotCount = Math.pow(2, maxRound - 1);

  const getRoundName = (round: number) => {
    if (round === 1) return 'Finale';
    if (round === 2) return 'Halve Finale';
    if (round === 3) return 'Kwart Finale';
    if (round === 4) return 'Achtste Finale';
    return `Ronde ${round}`;
  };

  if (matches.length === 0) {
    return (
      <div className="pt-4">
        <Card className="border-dashed bg-background">
          <CardContent className="pt-6 text-center">
            <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {bracketType === 'main' ? 'Nog geen knockout schema' : 'Nog geen troost knockout'}
            </h3>
            <p className="text-muted-foreground">
              {bracketType === 'main'
                ? 'Het knockout schema wordt aangemaakt na de groepsfase.'
                : 'De troost knockout wordt aangemaakt nadat de eerste ronde is gespeeld.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Bye cards for first round
  const firstRoundMatches = matchesByRound[maxRound] ?? [];
  const firstRoundPositions = new Set(firstRoundMatches.map(m => m.position));
  const secondRoundMatches = matchesByRound[maxRound - 1] ?? [];
  const byeCards: { position: number; playerName: string }[] = [];

  if (maxRound > minRound) {
    for (let slot = 0; slot < firstRoundSlotCount; slot++) {
      if (!firstRoundPositions.has(slot)) {
        const nextRoundPosition = Math.floor(slot / 2);
        const nextMatch = secondRoundMatches.find(m => m.position === nextRoundPosition);
        if (nextMatch) {
          const playerName = slot % 2 === 0 ? nextMatch.player1?.name : nextMatch.player2?.name;
          if (playerName) byeCards.push({ position: slot, playerName });
        }
      }
    }
  }

  const renderMatchCard = (match: KnockoutMatch) => (
    <Card key={match.id} className="border border-border">
      <CardHeader className="pb-2 px-4 py-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">Match {match.position + 1}</Badge>
          {match.status === 'completed' && (
            <Badge className="bg-green-500 text-xs">Afgelopen</Badge>
          )}
          {match.status === 'in_progress' && (
            <Badge className="bg-blue-500 text-xs">Bezig</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="space-y-2">
          <div className={`flex items-center justify-between p-2 rounded ${
            match.winner?.id === match.player1?.id
              ? 'bg-green-100 border border-green-300 dark:bg-green-950 dark:border-green-700'
              : 'bg-muted/50'
          }`}>
            <span className="font-medium text-sm truncate">{match.player1?.name || 'TBD'}</span>
            {match.status === 'completed' && match.player1 && (
              <span className="font-bold ml-2">{match.player1_legs_won}</span>
            )}
          </div>
          <div className={`flex items-center justify-between p-2 rounded ${
            match.winner?.id === match.player2?.id
              ? 'bg-green-100 border border-green-300 dark:bg-green-950 dark:border-green-700'
              : 'bg-muted/50'
          }`}>
            <span className="font-medium text-sm truncate">{match.player2?.name || 'TBD'}</span>
            {match.status === 'completed' && match.player2 && (
              <span className="font-bold ml-2">{match.player2_legs_won}</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderByeCard = (bye: { position: number; playerName: string }) => (
    <Card key={`bye-${bye.position}`} className="border border-dashed border-muted-foreground/30 opacity-70">
      <CardHeader className="pb-2 px-4 py-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">Match {bye.position + 1}</Badge>
          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">Bye</Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 rounded bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-500">
            <span className="font-medium text-sm text-blue-700 dark:text-white">{bye.playerName}</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded bg-muted/50">
            <span className="text-sm text-muted-foreground">Bye</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="pt-4 space-y-6">
      <h2 className="text-2xl font-bold">
        {bracketType === 'main' ? 'Knockout Schema' : 'Troost Knockout'}
      </h2>

      <div className="overflow-x-auto pb-4">
        <div className="inline-flex gap-4">
          {rounds.map((round) => {
            const isFirstRound = round === maxRound;
            const roundMatches = matchesByRound[round].sort((a, b) => a.position - b.position);

            let firstRoundSlots: Array<
              { type: 'match'; match: KnockoutMatch } |
              { type: 'bye'; position: number; playerName: string }
            > = [];

            if (isFirstRound && byeCards.length > 0) {
              const allPositions = Array.from(new Set([
                ...firstRoundMatches.map(m => m.position),
                ...byeCards.map(b => b.position),
              ])).sort((a, b) => a - b);

              allPositions.forEach(pos => {
                const match = firstRoundMatches.find(m => m.position === pos);
                if (match) {
                  firstRoundSlots.push({ type: 'match', match });
                } else {
                  const bye = byeCards.find(b => b.position === pos);
                  if (bye) firstRoundSlots.push({ type: 'bye', ...bye });
                }
              });
            }

            const useSlots = isFirstRound && byeCards.length > 0;

            return (
              <div key={round} className="flex flex-col gap-2 w-[250px] flex-shrink-0">
                <h3 className="font-bold text-sm text-center mb-2 bg-red-100 border border-red-700 text-red-700 dark:bg-red-950 dark:text-red-400 p-2 rounded-lg">
                  {getRoundName(round)}
                </h3>
                <div className="flex flex-col justify-around h-full gap-4">
                  {useSlots
                    ? firstRoundSlots.map(slot =>
                        slot.type === 'bye'
                          ? renderByeCard(slot)
                          : renderMatchCard(slot.match)
                      )
                    : roundMatches.map(match => renderMatchCard(match))
                  }
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
