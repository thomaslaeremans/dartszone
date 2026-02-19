import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Settings, Users, GalleryHorizontalEnd, Network, Trophy } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TournamentInfo from './TournamentInfo';
import TournamentPlayers from './TournamentPlayers';
import TournamentGroups from './TournamentGroups';
import TournamentMatches from './TournamentMatches';
import { Separator } from '@/components/ui/separator';
import { useState } from 'react';
import { tournamentAPI } from '@/services/tournamentService';
import { useToast } from '@/hooks/use-toast';

interface TournamentDetailAdminProps {
  tournament: any;
  onUpdate?: () => void;
}

export default function TournamentDetailAdmin({ tournament, onUpdate }: TournamentDetailAdminProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("info");
  const [isStarting, setIsStarting] = useState(false);

const handleStartGroupStage = async () => {
  setIsStarting(true);
  try {
    const result = await tournamentAPI.startGroupStage(tournament.id);
    toast({
      title: "Groepsfase gestart!",
      description: `${result.matches_generated} wedstrijden aangemaakt.`,
    });
    
    // Refresh tournament data
    if (onUpdate) {
      await onUpdate();
    }
    
    // Ga naar matches tab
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
};;

  // Bouw beschikbare tabs dynamisch op
const tabs = [
  ...(tournament.status === 'upcoming' ? [
    { value: "info", label: "Instellingen", icon: <Settings className='w-3 h-3' /> },
    { value: "players", label: "Deelnemers", icon: <Users className='w-3 h-3' /> },
  ] : []),
  // Groepsfase tab alleen tonen als tournament nog upcoming is
  ...(tournament.has_group_stage && tournament.status === 'upcoming' ? [{ value: "groups", label: "Groepsfase", icon: <GalleryHorizontalEnd className='w-3 h-3' /> }] : []),
  // Wedstrijden tab alleen tonen als tournament gestart is
  ...(tournament.status !== 'upcoming' && tournament.has_group_stage ? [{ value: "matches", label: "Groepsfase", icon: <GalleryHorizontalEnd className='w-3 h-3' /> }] : []),
  // knockout enkel tonen als tornooi bezig is en knockout bestaat
  ...(tournament.status !== 'upcoming' ?[{ value: "knockout", label: "Knockout", icon: <Network className='w-3 h-3' /> }] : []),
  ...(tournament.has_consolation_knockout && tournament.status !== 'upcoming' ? [{ value: "consolation", label: "Troost Knockout", icon: <Network className='w-3 h-3' /> }] : []),
];

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/tournaments')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug
        </Button>
      </div>

      {/* Tournament Info */}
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

      {/* Tabs Section */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        {/* Desktop: normale tabs */}
        <TabsList className="hidden md:inline-flex">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
              {tab.icon}
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Mobile: dropdown */}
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
          <TournamentGroups tournament={tournament} isOwner={true} onUpdate={onUpdate}/>
        </TabsContent>
        {tournament.status !== 'upcoming' && (
          <TabsContent value="matches">
            <TournamentMatches tournament={tournament} isOwner={true} onUpdate={onUpdate} />
          </TabsContent>
        )}
        <TabsContent value="knockout">Knockout</TabsContent>
        <TabsContent value="consolation">Troost knockout</TabsContent>
      </Tabs>
    </div>
  );
}