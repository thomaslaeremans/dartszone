import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Trophy, Edit, Swords, TrendingUp, Tablet, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { tournamentAPI } from "@/services/tournamentService";
import { tabletAdminService } from "@/services/tabletService";

interface Match {
  id: number;
  match_number: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1: { id: number; name: string };
  player2: { id: number; name: string };
  winner?: { id: number; name: string };
  player1_legs_won: number;
  player2_legs_won: number;
  player1_average?: number | null;
  player2_average?: number | null;
  block_id?: number | null;
}

interface Block {
  id: number;
  name: string;
  has_active_session: boolean;
}

interface Group {
  id: number;
  name: string;
  legs?: number;
  block_id?: number | null;
  qualifiers_per_group?: number;
  matches?: Match[];
  group_participants?: Array<{ participant: { id: number; name: string } }>;
}

interface Standing {
  player_id: number;
  player_name: string;
  played: number;
  won: number;
  lost: number;
  legs_for: number;
  legs_against: number;
  legs_diff: number;
  points: number;
}

interface TournamentMatchesProps {
  tournament: { id: number; groups?: Group[]; group_stage_ended?: boolean; tablet_scoring?: boolean };
  isOwner?: boolean;
  onUpdate?: () => void;
}

function PlayerAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
      {initials}
    </div>
  );
}

const ROW_HEIGHT = 44;

export default function TournamentMatches({ tournament, isOwner = false, onUpdate }: TournamentMatchesProps) {
  const { toast } = useToast();
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showEndGroupStageDialog, setShowEndGroupStageDialog] = useState(false);
  const [isEndingGroupStage, setIsEndingGroupStage] = useState(false);

  // Block assignment
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [blockDropdownMatchId, setBlockDropdownMatchId] = useState<number | null>(null);
  const [localBlockIds, setLocalBlockIds] = useState<Record<number, number | null>>({});

  const showTabletAssign = isOwner && tournament.tablet_scoring;

  useEffect(() => {
    if (!showTabletAssign) return;
    tabletAdminService.getBlocks(tournament.id)
      .then(data => setBlocks(data.blocks))
      .catch(() => {});
  }, [tournament.id, showTabletAssign]);

  useEffect(() => {
    if (!blockDropdownMatchId) return;
    const close = () => setBlockDropdownMatchId(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [blockDropdownMatchId]);

  const handleAssignBlock = async (match: Match, blockId: number | null) => {
    setLocalBlockIds(prev => ({ ...prev, [match.id]: blockId }));
    setBlockDropdownMatchId(null);
    try {
      await tournamentAPI.assignGroupMatchBlock(tournament.id, match.id, blockId);
      toast({ title: blockId ? "Blok toegewezen!" : "Blok verwijderd" });
      onUpdate?.();
    } catch {
      setLocalBlockIds(prev => ({ ...prev, [match.id]: match.block_id ?? null }));
      toast({ title: "Fout bij toewijzen", variant: "destructive" });
    }
  };

  const allMatchesCompleted = tournament.groups?.every(g =>
    g.matches?.filter(m => m.player1 && m.player2).every(m => m.status === 'completed')
  ) || false;

  const groupStageEnded = tournament.group_stage_ended ?? false;

  const calculateStandings = (group: Group): Standing[] => {
    if (!group.matches || !group.group_participants) return [];
    const standings: Record<number, Standing> = {};
    group.group_participants.forEach(({ participant }) => {
      standings[participant.id] = { player_id: participant.id, player_name: participant.name, played: 0, won: 0, lost: 0, legs_for: 0, legs_against: 0, legs_diff: 0, points: 0 };
    });
    group.matches.filter(m => m.status === 'completed' && m.winner?.id).forEach(match => {
      const p1 = standings[match.player1.id];
      const p2 = standings[match.player2.id];
      if (!p1 || !p2 || !match.winner) return;
      p1.played++; p2.played++;
      p1.legs_for += match.player1_legs_won; p1.legs_against += match.player2_legs_won;
      p2.legs_for += match.player2_legs_won; p2.legs_against += match.player1_legs_won;
      if (match.winner.id === match.player1.id) { p1.won++; p1.points += 3; p2.lost++; }
      else { p2.won++; p2.points += 3; p1.lost++; }
    });
    Object.values(standings).forEach(s => { s.legs_diff = s.legs_for - s.legs_against; });
    return Object.values(standings).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const h2h = group.matches?.find(m => m.status === 'completed' && m.winner && ((m.player1.id === a.player_id && m.player2.id === b.player_id) || (m.player1.id === b.player_id && m.player2.id === a.player_id)));
      if (h2h?.winner) { if (h2h.winner.id === a.player_id) return -1; if (h2h.winner.id === b.player_id) return 1; }
      if (b.legs_diff !== a.legs_diff) return b.legs_diff - a.legs_diff;
      return b.legs_for - a.legs_for;
    });
  };

  const handleOpenScoreDialog = (match: Match) => {
    setSelectedMatch(match);
    setPlayer1Score(match.player1_legs_won || 0);
    setPlayer2Score(match.player2_legs_won || 0);
  };

  const handleCloseScoreDialog = () => { setSelectedMatch(null); setPlayer1Score(0); setPlayer2Score(0); };

  const handleSaveScore = async () => {
    if (!selectedMatch) return;
    if (player1Score === player2Score) { toast({ title: "Ongeldige score", description: "Er moet een winnaar zijn.", variant: "destructive" }); return; }
    const group = tournament.groups?.find(g => g.matches?.some(m => m.id === selectedMatch.id));
    const legsToWin = group?.legs ? Math.ceil(group.legs / 2) : 1;
    if (player1Score > legsToWin || player2Score > legsToWin) { toast({ title: "Ongeldige score", description: `Maximum score is ${legsToWin}`, variant: "destructive" }); return; }
    if (player1Score < legsToWin && player2Score < legsToWin) { toast({ title: "Ongeldige score", description: `Eén speler moet ${legsToWin} legs winnen`, variant: "destructive" }); return; }
    setIsSaving(true);
    try {
      await tournamentAPI.updateMatchScore(tournament.id, selectedMatch.id, player1Score, player2Score);
      toast({ title: "Score opgeslagen!" });
      handleCloseScoreDialog();
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally { setIsSaving(false); }
  };

  const handleEndGroupStage = async () => {
    setIsEndingGroupStage(true);
    try {
      await tournamentAPI.endGroupStage(tournament.id);
      toast({ title: "Groepsfase beëindigd!", description: "Knockout schema wordt nu gegenereerd." });
      setShowEndGroupStageDialog(false);
      onUpdate?.();
    } catch (error: any) {
      toast({ title: "Fout bij beëindigen", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally { setIsEndingGroupStage(false); }
  };

  if (!tournament.groups || tournament.groups.length === 0) {
    return <div className="pt-4"><p className="text-muted-foreground">Geen groepen aangemaakt.</p></div>;
  }

  const hasMatches = tournament.groups.some(g => g.matches && g.matches.length > 0);
  if (!hasMatches) {
    return (
      <div className="pt-4">
        <div className="border border-dashed rounded-lg p-8 text-center">
          <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Nog geen wedstrijdschema</h3>
          <p className="text-muted-foreground">Klik op "Start Groepsfase" om de matches aan te maken.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4 space-y-6">

      {/* Header */}
      <div className="flex flex-col items-start gap-4 md:flex-row justify-between md:items-center">
        <h2 className="text-2xl font-bold">Wedstrijdschema</h2>
        {isOwner && allMatchesCompleted && !groupStageEnded && (
          <Button onClick={() => setShowEndGroupStageDialog(true)} className="bg-green-600 hover:bg-green-700 text-white">
            Groepsfase beëindigen
          </Button>
        )}
      </div>

      {tournament.groups.map((group) => {
        const standings = calculateStandings(group);
        const qualifiersPerGroup = group.qualifiers_per_group ?? 2;
        const completedMatches = group.matches?.filter(m => m.status === 'completed').length ?? 0;
        const totalMatches = group.matches?.length ?? 0;

        return (
          <div key={group.id} className="rounded-xl border border-border overflow-hidden">

            {/* Group header */}
            <div className="flex items-center justify-between px-5 py-4 bg-muted/60 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base">{group.name}</h3>
                    <Badge variant="outline" className="text-xs">Top {qualifiersPerGroup} door</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{completedMatches}/{totalMatches} wedstrijden gespeeld</p>
                </div>
              </div>
              <Badge className={
                completedMatches === totalMatches && totalMatches > 0
                  ? 'bg-green-100 text-green-700 border border-green-600 dark:bg-green-950 dark:text-green-400'
                  : completedMatches > 0
                  ? 'bg-blue-100 text-blue-700 border border-blue-600 dark:bg-blue-950 dark:text-blue-400'
                  : 'bg-muted text-muted-foreground border'
              }>
                {completedMatches === totalMatches && totalMatches > 0 ? 'Afgelopen' : completedMatches > 0 ? 'Bezig' : 'Gepland'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">

              {/* Klassement */}
              <div>
                <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span className="font-semibold text-sm">Klassement</span>
                </div>
                <div className="flex items-center px-4 py-2 text-xs text-muted-foreground">
                  <span className="w-7 text-center">#</span>
                  <span className="flex-1 min-w-0">Speler</span>
                  <span className="w-8 text-center">G</span>
                  <span className="w-8 text-center">W</span>
                  <span className="w-8 text-center">V</span>
                  <span className="w-10 text-center"><TrendingUp className="w-3 h-3 inline" /></span>
                  <span className="w-10 text-center">Ptn</span>
                </div>
                {standings.length === 0 ? (
                  <p className="text-sm text-muted-foreground px-5 py-4">Nog geen afgelopen wedstrijden</p>
                ) : (
                  <div className="space-y-1 px-3 pb-3">
                    {standings.map((s, index) => {
                      const qualifies = index < qualifiersPerGroup;
                      return (
                        <div key={s.player_id} className={`flex items-center px-2 py-2 rounded-lg text-sm ${qualifies ? 'bg-green-50 dark:bg-green-950/40' : 'hover:bg-muted/50'}`}>
                          <span className="w-7 text-center font-bold text-xs text-muted-foreground">{index + 1}</span>
                          <div className="flex-1 min-w-0 flex items-center gap-2">
                            <span className={`font-medium truncate ${qualifies ? 'text-foreground' : 'text-muted-foreground'}`}>{s.player_name}</span>
                            {qualifies && <span className="text-[10px] font-bold bg-green-600 text-white rounded px-1 py-0.5 leading-none shrink-0">Q</span>}
                          </div>
                          <span className="w-8 text-center text-muted-foreground">{s.played}</span>
                          <span className="w-8 text-center font-medium text-green-600 dark:text-green-400">{s.won}</span>
                          <span className="w-8 text-center text-red-500">{s.lost}</span>
                          <span className={`w-10 text-center font-medium ${s.legs_diff > 0 ? 'text-green-600 dark:text-green-400' : s.legs_diff < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                            {s.legs_diff > 0 ? '+' : ''}{s.legs_diff}
                          </span>
                          <span className={`w-10 text-center font-bold ${qualifies ? 'text-green-600 dark:text-green-400' : ''}`}>{s.points}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Wedstrijden — pill card style */}
              <div>
                <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
                  <Swords className="w-4 h-4 text-red-500" />
                  <span className="font-semibold text-sm">Wedstrijden</span>
                </div>
                {!group.matches || group.matches.length === 0 ? (
                  <p className="text-sm text-muted-foreground px-5 py-4">Geen wedstrijden in deze groep</p>
                ) : (
                  <div className="space-y-2 px-3 pb-3 pt-2 max-h-[420px] overflow-y-auto">
                    {group.matches.map((match) => {
                      const isCompleted = match.status === 'completed';
                      const isInProgress = match.status === 'in_progress';
                      const p1Won = match.winner?.id === match.player1.id;
                      const p2Won = match.winner?.id === match.player2.id;
                      const p1Loser = isCompleted && !p1Won;
                      const p2Loser = isCompleted && !p2Won;

                      const rawBlockId = match.id in localBlockIds
                        ? localBlockIds[match.id]
                        : (match.block_id ?? group.block_id ?? null);
                      const assignedBlock = blocks.find(b => b.id === rawBlockId);
                      const isDropdownOpen = blockDropdownMatchId === match.id;
                      const blockDisabled = isInProgress || isCompleted;

                      return (
                        <div key={match.id} className="relative">

                          {/* Block badge */}
                          {showTabletAssign && (
                            <div
                              className="flex items-center justify-between"
                              style={{ marginBottom: 5, height: 22 }}
                              onMouseDown={e => e.stopPropagation()}
                            >
                              <div className="relative" onMouseDown={e => e.stopPropagation()}>
                                <button
                                  onClick={() => !blockDisabled && setBlockDropdownMatchId(isDropdownOpen ? null : match.id)}
                                  disabled={blockDisabled}
                                  className={`flex items-center gap-1.5 h-[22px] px-2 rounded-lg text-[11px] font-medium transition-colors border ${blockDisabled ? 'opacity-40 cursor-not-allowed bg-transparent border-dashed border-muted-foreground/30 text-muted-foreground' : assignedBlock ? 'bg-background border-border text-foreground hover:border-red-500' : 'bg-transparent border-dashed border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/60'}`}
                                >
                                  <Tablet className="w-2.5 h-2.5 shrink-0" />
                                  <span className="truncate max-w-[120px]">
                                    {assignedBlock ? assignedBlock.name : 'Geen blok'}
                                  </span>
                                  {!blockDisabled && <ChevronDown className="w-2.5 h-2.5 shrink-0 opacity-60 ml-auto" />}
                                </button>
                                {isDropdownOpen && !blockDisabled && (
                                  <div
                                    className="absolute top-[26px] left-0 z-50 bg-background border border-border rounded-xl shadow-xl py-1 overflow-hidden"
                                    style={{ minWidth: 160 }}
                                    onMouseDown={e => e.stopPropagation()}
                                  >
                                    <button
                                      onClick={() => handleAssignBlock(match, null)}
                                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors hover:bg-muted ${!rawBlockId ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}
                                    >
                                      <span className="w-2 h-2 rounded-full bg-muted-foreground/20 shrink-0" />
                                      Geen blok
                                    </button>
                                    {blocks.length > 0 && <div className="h-px bg-border mx-2 my-1" />}
                                    {blocks.map(block => (
                                      <button
                                        key={block.id}
                                        onClick={() => handleAssignBlock(match, block.id)}
                                        className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors hover:bg-muted ${rawBlockId === block.id ? 'text-foreground font-semibold' : 'text-foreground/80'}`}
                                      >
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${block.has_active_session ? 'bg-green-500' : 'bg-muted-foreground/25'}`} />
                                        {block.name}
                                        {rawBlockId === block.id && <span className="ml-auto text-red-500">✓</span>}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {isOwner && (
                                <button
                                  onClick={() => handleOpenScoreDialog(match)}
                                  className="flex items-center justify-center gap-1 text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors rounded-full shadow-md"
                                  style={{ width: 54, height: 22 }}
                                >
                                  <Edit className="h-2.5 w-2.5" /> Score
                                </button>
                              )}
                            </div>
                          )}

                          <div
                            className="w-full rounded-2xl overflow-hidden bg-border dark:bg-zinc-700"
                            style={{
                              boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 1,
                            }}
                          >
                            {/* Player 1 */}
                            <div
                              className={`flex items-center gap-2.5 px-3 rounded-t-2xl transition-all ${
                                p1Won ? 'bg-green-50 dark:bg-green-950/40' :
                                p1Loser ? 'bg-red-50 dark:bg-red-950/30' :
                                'bg-white dark:bg-zinc-800'
                              }`}
                              style={{ height: ROW_HEIGHT }}
                            >
                              <PlayerAvatar name={match.player1.name} />
                              <span className={`flex-1 text-sm truncate font-medium ${
                                p1Won ? 'text-green-700 dark:text-green-400 font-semibold' :
                                p1Loser ? 'text-red-600 dark:text-red-400' :
                                'text-foreground'
                              }`}>
                                {match.player1.name}
                              </span>
                              {isInProgress && (
                                <span className="flex items-center gap-1 text-xs text-blue-500 shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                  Live
                                </span>
                              )}
                              {isCompleted && match.player1_average != null && (
                                <span className="text-xs text-muted-foreground tabular-nums shrink-0">{Number(match.player1_average).toFixed(1)}</span>
                              )}
                              {isCompleted && (
                                <span className={`text-sm font-black tabular-nums w-5 text-right shrink-0 ${
                                  p1Won ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
                                }`}>
                                  {match.player1_legs_won}
                                </span>
                              )}
                              {p1Won && <div className="w-2 h-2 rounded-full bg-green-500 dark:bg-green-400 shrink-0" />}
                              {p1Loser && <div className="w-2 h-2 rounded-full bg-red-500 dark:bg-red-400 shrink-0" />}
                            </div>

                            {/* Player 2 */}
                            <div
                              className={`flex items-center gap-2.5 px-3 rounded-b-2xl transition-all ${
                                p2Won ? 'bg-green-50 dark:bg-green-950/40' :
                                p2Loser ? 'bg-red-50 dark:bg-red-950/30' :
                                'bg-white dark:bg-zinc-800'
                              }`}
                              style={{ height: ROW_HEIGHT }}
                            >
                              <PlayerAvatar name={match.player2.name} />
                              <span className={`flex-1 text-sm truncate font-medium ${
                                p2Won ? 'text-green-700 dark:text-green-400 font-semibold' :
                                p2Loser ? 'text-red-600 dark:text-red-400' :
                                'text-foreground'
                              }`}>
                                {match.player2.name}
                              </span>
                              {!isCompleted && !isInProgress && (
                                <span className="text-xs text-muted-foreground shrink-0">Gepland</span>
                              )}
                              {isCompleted && match.player2_average != null && (
                                <span className="text-xs text-muted-foreground tabular-nums shrink-0">{Number(match.player2_average).toFixed(1)}</span>
                              )}
                              {isCompleted && (
                                <span className={`text-sm font-black tabular-nums w-5 text-right shrink-0 ${
                                  p2Won ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
                                }`}>
                                  {match.player2_legs_won}
                                </span>
                              )}
                              {p2Won && <div className="w-2 h-2 rounded-full bg-green-500 dark:bg-green-400 shrink-0" />}
                              {p2Loser && <div className="w-2 h-2 rounded-full bg-red-500 dark:bg-red-400 shrink-0" />}
                            </div>
                          </div>

                          {/* Score knop — alleen tonen als tablet scoring uit staat */}
                          {!showTabletAssign && isOwner && (
                            <button
                              onClick={() => handleOpenScoreDialog(match)}
                              className="absolute flex items-center justify-center gap-1 text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors rounded-full shadow-md z-10"
                              style={{ width: 54, height: 22, top: ROW_HEIGHT - 11, right: -6 }}
                              title="Score ingeven"
                            >
                              <Edit className="h-2.5 w-2.5" /> Score
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })}

      {/* Score Dialog */}
      <Dialog open={!!selectedMatch} onOpenChange={(open) => !open && handleCloseScoreDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Score ingeven</DialogTitle>
            <DialogDescription>Match {selectedMatch?.match_number}: {selectedMatch?.player1.name} vs {selectedMatch?.player2.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="player1">{selectedMatch?.player1.name}</Label>
              <Input id="player1" type="number" min="0" value={player1Score} onChange={(e) => setPlayer1Score(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="player2">{selectedMatch?.player2.name}</Label>
              <Input id="player2" type="number" min="0" value={player2Score} onChange={(e) => setPlayer2Score(parseInt(e.target.value) || 0)} />
            </div>
            {player1Score === player2Score && player1Score > 0 && (
              <p className="text-sm text-destructive">Er moet een winnaar zijn</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseScoreDialog}>Annuleren</Button>
            <Button onClick={handleSaveScore} disabled={isSaving || player1Score === player2Score}>
              {isSaving ? 'Bezig...' : 'Opslaan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* End Group Stage Dialog */}
      <Dialog open={showEndGroupStageDialog} onOpenChange={setShowEndGroupStageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Groepsfase beëindigen?</DialogTitle>
            <DialogDescription>Weet je zeker dat je de groepsfase wilt beëindigen? Hierna worden de scores vergrendeld en wordt het knockout schema gegenereerd.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEndGroupStageDialog(false)}>Annuleren</Button>
            <Button onClick={handleEndGroupStage} disabled={isEndingGroupStage} className="bg-green-600 hover:bg-green-700">
              {isEndingGroupStage ? 'Bezig...' : 'Beëindigen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}