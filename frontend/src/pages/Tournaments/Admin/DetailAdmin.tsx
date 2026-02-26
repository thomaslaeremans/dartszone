import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Settings, Users, GalleryHorizontalEnd, Network } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TournamentInfo from './TournamentInfo';
import TournamentPlayers from './TournamentPlayers';
import TournamentGroups from './TournamentGroups';
import TournamentMatches from './TournamentMatches';
import { Separator } from '@/components/ui/separator';
import { useState, useEffect } from 'react';
import { tournamentAPI } from '@/services/tournamentService';
import { useToast } from '@/hooks/use-toast';
import TournamentKnockout from './TournamentKnockout';
import TournamentConsolationKnockout from './TournamentconsolationKnockout';

interface TournamentDetailAdminProps {
  tournament: any;
  onUpdate?: () => void;
}

export default function TournamentDetailAdmin({ tournament, onUpdate }: TournamentDetailAdminProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("info");
  const [isStarting, setIsStarting] = useState(false);

  // ✅ Set default tab based on tournament status
  useEffect(() => {
    if (tournament.status === 'in_progress' || tournament.status === 'completed') {
      if (tournament.has_group_stage) {
        setActiveTab("matches");
      } else {
        setActiveTab("knockout");
      }
    }
  }, [tournament.status, tournament.has_group_stage]);

  const handleStartGroupStage = async () => {
    setIsStarting(true);
    try {
      const result = await tournamentAPI.startGroupStage(tournament.id);
      toast({
        title: "Groepsfase gestart!",
        description: `${result.matches_generated} wedstrijden aangemaakt.`,
      });

      if (onUpdate) {
        await onUpdate();
      }

      setActiveTab("matches");

    } catch (error: any) {
      toast({
        title: "Fout bij starten",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsStarting(false);
    }
  };

  const tabs = [
    ...(tournament.status === 'upcoming' ? [
      { value: "info", label: "Instellingen", icon: <Settings className='w-3 h-3' /> },
      { value: "players", label: "Deelnemers", icon: <Users className='w-3 h-3' /> },
    ] : []),
    ...(tournament.has_group_stage && tournament.status === 'upcoming' ? [{ value: "groups", label: "Groepsfase", icon: <GalleryHorizontalEnd className='w-3 h-3' /> }] : []),
    ...(tournament.status !== 'upcoming' && tournament.has_group_stage ? [{ value: "matches", label: "Groepsfase", icon: <GalleryHorizontalEnd className='w-3 h-3' /> }] : []),
    ...(tournament.status !== 'upcoming' ? [{ value: "knockout", label: "Knockout", icon: <Network className='w-3 h-3' /> }] : []),
    ...(tournament.has_consolation_knockout && tournament.status !== 'upcoming' ? [{ value: "consolation", label: "Troost Knockout", icon: <Network className='w-3 h-3' /> }] : []),
  ];

  return (
    <div className={`p-6 space-y-6 mx-auto ${activeTab === 'knockout' || activeTab === 'consolation' ? 'max-w-full' : 'max-w-6xl'}`}>
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/tournaments')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug
        </Button>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between mb-2">
          <h1 className="text-4xl font-bold">{tournament.name}</h1>
          {tournament.status === 'upcoming' && tournament.groups && tournament.groups.length > 0 && (
            <Button
              className='bg-green-600 hover:bg-green-700'
              onClick={handleStartGroupStage}
              disabled={isStarting}
            >
              {isStarting ? 'Bezig...' : 'Start Groepsfase'}
            </Button>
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
          <TournamentPlayers tournament={tournament} isOwner={true} />
        </TabsContent>
        <TabsContent value="groups">
          <TournamentGroups tournament={tournament} isOwner={true} onUpdate={onUpdate} />
        </TabsContent>
        {tournament.status !== 'upcoming' && (
          <>
            <TabsContent value="matches">
              <TournamentMatches tournament={tournament} isOwner={true} onUpdate={onUpdate} />
            </TabsContent>
            <TabsContent value="knockout">
              <TournamentKnockout tournament={tournament} bracketType="main" isOwner={true} onUpdate={onUpdate} />
            </TabsContent>
            <TabsContent value="consolation">
              <TournamentConsolationKnockout tournament={tournament} isOwner={true} onUpdate={onUpdate} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}