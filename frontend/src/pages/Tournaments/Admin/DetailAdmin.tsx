import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Settings, Users, GalleryHorizontalEnd, Network, Tablet, Trophy } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TournamentInfo from './TournamentInfo';
import TournamentPlayers from './TournamentPlayers';
import TournamentGroups from './TournamentGroups';
import TournamentMatches from './TournamentMatches';
import { Separator } from '@/components/ui/separator';
import { useState } from 'react';
import { tournamentAPI } from '@/services/tournamentService';
import { useToast } from '@/hooks/use-toast';
import TournamentKnockout from './TournamentKnockout';
import TournamentConsolationKnockout from './TournamentconsolationKnockout';
import BlockManager from './BlockManager';
import TournamentResults from '@/pages/Tournaments/TournamentResults';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface TournamentDetailAdminProps {
  tournament: any;
  onUpdate?: () => void;
}

export default function TournamentDetailAdmin({ tournament, onUpdate }: TournamentDetailAdminProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isStarting, setIsStarting] = useState(false);

  // Knockout settings dialog (for direct knockout)
  const [showKnockoutDialog, setShowKnockoutDialog] = useState(false);
  const [knockoutSettings, setKnockoutSettings] = useState({
    knockout_legs: 3,
    knockout_final_legs: 5,
    consolation_legs: 3,
    consolation_final_legs: 3,
    start_score: 501,
  });

  const getDefaultTab = () => {
    if (tournament.status === 'upcoming') return 'info';
    if (tournament.has_group_stage) return 'matches';
    return 'knockout';
  };

  const [activeTab, setActiveTab] = useState(getDefaultTab);

  // ── Start groepsfase ──────────────────────────────────────────
  const handleStartGroupStage = async () => {
    setIsStarting(true);
    try {
      const result = await tournamentAPI.startGroupStage(tournament.id);
      toast({ title: 'Groepsfase gestart!', description: `${result.matches_generated} wedstrijden aangemaakt.` });
      await onUpdate?.();
      setActiveTab('matches');
    } catch (error: any) {
      toast({ title: 'Fout bij starten', description: error.response?.data?.message || 'Er is iets misgegaan', variant: 'destructive' });
    } finally {
      setIsStarting(false);
    }
  };

  // ── Start direct knockout ─────────────────────────────────────
  const handleStartKnockout = async () => {
    setIsStarting(true);
    try {
      const result = await tournamentAPI.startKnockout(tournament.id, knockoutSettings);
      toast({ title: 'Knockout gestart!', description: `${result.matches_generated} wedstrijden aangemaakt.` });
      setShowKnockoutDialog(false);
      await onUpdate?.();
      setActiveTab('knockout');
    } catch (error: any) {
      toast({ title: 'Fout bij starten', description: error.response?.data?.message || 'Er is iets misgegaan', variant: 'destructive' });
    } finally {
      setIsStarting(false);
    }
  };

  // ── Tabs definitie ────────────────────────────────────────────
  const tabs = [
    ...(tournament.status === 'upcoming' ? [
      { value: 'info',    label: 'Instellingen', icon: <Settings className='w-3 h-3' /> },
      { value: 'players', label: 'Deelnemers',   icon: <Users className='w-3 h-3' /> },
    ] : []),
    ...(tournament.has_group_stage && tournament.status === 'upcoming'
      ? [{ value: 'groups', label: 'Groepsindeling + Format', icon: <GalleryHorizontalEnd className='w-3 h-3' /> }]
      : []),
    ...(tournament.status !== 'upcoming' && tournament.has_group_stage
      ? [{ value: 'matches', label: 'Groepsfase', icon: <GalleryHorizontalEnd className='w-3 h-3' /> }]
      : []),
    ...(tournament.status !== 'upcoming'
      ? [{ value: 'knockout', label: 'Knockout', icon: <Network className='w-3 h-3' /> }]
      : []),
    ...(tournament.has_consolation_knockout && tournament.status !== 'upcoming'
      ? [{ value: 'consolation', label: 'Troost Knockout', icon: <Network className='w-3 h-3' /> }]
      : []),
    // Tablet tab: altijd zichtbaar als tablet_scoring aan staat
    ...(tournament.tablet_scoring
      ? [{ value: 'tablets', label: 'Tablets', icon: <Tablet className='w-3 h-3' /> }]
      : []),
    ...(tournament.status === 'completed'
      ? [{ value: 'results', label: 'Resultaten', icon: <Trophy className='w-3 h-3' /> }]
      : []),
  ];

  const showStartButton = tournament.status === 'upcoming';
  const isGroupTournament = tournament.has_group_stage;
  const canStartGroupStage = isGroupTournament && tournament.groups && tournament.groups.length > 0;
  const canStartDirectKnockout = !isGroupTournament;

  return (
    <div className={`p-6 space-y-6 mx-auto max-w-6xl`}>
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/tournaments')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug
        </Button>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between mb-2">
          <h1 className="text-4xl font-bold">{tournament.name}</h1>

          {showStartButton && (
            <>
              {canStartGroupStage && (
                <Button className='bg-green-600 hover:bg-green-700' onClick={handleStartGroupStage} disabled={isStarting}>
                  {isStarting ? 'Bezig...' : 'Start Groepsfase'}
                </Button>
              )}
              {canStartDirectKnockout && (
                <Button className='bg-green-600 hover:bg-green-700' onClick={() => setShowKnockoutDialog(true)} disabled={isStarting}>
                  Start Knockout
                </Button>
              )}
            </>
          )}
        </div>
        {tournament.description && (
          <p className="text-muted-foreground">{tournament.description}</p>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="hidden md:inline-flex">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
              {tab.icon}
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="md:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <SelectValue>
                <div className="flex items-center gap-2">
                  {tabs.find(t => t.value === activeTab)?.icon}
                  {tabs.find(t => t.value === activeTab)?.label}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {tabs.map((tab) => (
                <SelectItem key={tab.value} value={tab.value}>
                  <div className="flex items-center gap-2">
                    {tab.icon}
                    {tab.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator className='mt-2' />

        <TabsContent value="info">
          <TournamentInfo tournament={tournament} isOwner={true} />
        </TabsContent>
        <TabsContent value="players">
          <TournamentPlayers tournament={tournament} isOwner={true} onUpdate={onUpdate} />
        </TabsContent>
        <TabsContent value="groups">
          <TournamentGroups tournament={tournament} isOwner={true} onUpdate={onUpdate} />
        </TabsContent>

        {tournament.status !== 'upcoming' && (
          <>
            {tournament.has_group_stage && (
              <TabsContent value="matches">
                <TournamentMatches tournament={tournament} isOwner={true} onUpdate={onUpdate} />
              </TabsContent>
            )}
            <TabsContent value="knockout">
              <TournamentKnockout tournament={tournament} bracketType="main" isOwner={true} onUpdate={onUpdate} />
            </TabsContent>
            {tournament.has_consolation_knockout && (
              <TabsContent value="consolation">
                <TournamentConsolationKnockout tournament={tournament} isOwner={true} onUpdate={onUpdate} />
              </TabsContent>
            )}
          </>
        )}

        {/* Tablet tab */}
        {tournament.tablet_scoring && (
          <TabsContent value="tablets">
            <BlockManager tournament={tournament} onUpdate={onUpdate} />
          </TabsContent>
        )}

        {/* Resultaten tab */}
        {tournament.status === 'completed' && (
          <TabsContent value="results">
            <TournamentResults tournamentId={tournament.id} />
          </TabsContent>
        )}
      </Tabs>

      {/* ── Start Knockout Dialog ─────────────────────────────── */}
      <Dialog open={showKnockoutDialog} onOpenChange={setShowKnockoutDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Knockout instellingen</DialogTitle>
            <DialogDescription>
              Stel de legs en startscore in voor het knockout tornooi.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Startscore</Label>
              <Select
                value={String(knockoutSettings.start_score)}
                onValueChange={(v) => setKnockoutSettings(s => ({ ...s, start_score: Number(v) }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="170">170</SelectItem>
                  <SelectItem value="301">301</SelectItem>
                  <SelectItem value="501">501</SelectItem>
                  <SelectItem value="701">701</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />
            <p className="text-sm font-medium">Knockout</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Best of (rondes)</Label>
                <Input
                  type="number" min={1} step={2}
                  value={knockoutSettings.knockout_legs}
                  onChange={(e) => setKnockoutSettings(s => ({ ...s, knockout_legs: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Best of (finale)</Label>
                <Input
                  type="number" min={1} step={2}
                  value={knockoutSettings.knockout_final_legs}
                  onChange={(e) => setKnockoutSettings(s => ({ ...s, knockout_final_legs: Number(e.target.value) }))}
                />
              </div>
            </div>

            {tournament.has_consolation_knockout && (
              <>
                <Separator />
                <p className="text-sm font-medium">Troost Knockout</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Best of (rondes)</Label>
                    <Input
                      type="number" min={1} step={2}
                      value={knockoutSettings.consolation_legs}
                      onChange={(e) => setKnockoutSettings(s => ({ ...s, consolation_legs: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Best of (finale)</Label>
                    <Input
                      type="number" min={1} step={2}
                      value={knockoutSettings.consolation_final_legs}
                      onChange={(e) => setKnockoutSettings(s => ({ ...s, consolation_final_legs: Number(e.target.value) }))}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowKnockoutDialog(false)}>Annuleren</Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleStartKnockout} disabled={isStarting}>
              {isStarting ? 'Bezig...' : 'Start Knockout'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}