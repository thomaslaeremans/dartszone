import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Settings, Users, GalleryHorizontalEnd, Network } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TournamentInfo from './TournamentInfo';
import TournamentPlayers from './TournamentPlayers';
import { Separator } from '@/components/ui/separator';
import { useState } from 'react';
import TournamentGroups from './TournamentGroups';

interface TournamentDetailAdminProps {
  tournament: any;
  onUpdate?: () => void;
}

export default function TournamentDetailAdmin({ tournament, onUpdate }: TournamentDetailAdminProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("info");

  // Bouw beschikbare tabs dynamisch op
  const tabs = [
    { value: "info", label: "Instellingen", icon: <Settings className='w-3 h-3' /> },
    { value: "players", label: "Deelnemers", icon: <Users className='w-3 h-3' /> },
    ...(tournament.has_group_stage ? [{ value: "groups", label: "Groepsfase", icon: <GalleryHorizontalEnd className='w-3 h-3' /> }] : []),
    { value: "knockout", label: "Knockout", icon: <Network className='w-3 h-3' /> },
    ...(tournament.has_consolation_knockout ? [{ value: "consolation", label: "Troost Knockout", icon: <Network className='w-3 h-3' /> }] : []),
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
          <Badge className="bg-blue-500">Admin weergave</Badge>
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
          <TournamentInfo tournament={tournament} isOwner={true}/>
        </TabsContent>
        <TabsContent value="players">
          <TournamentPlayers tournament={tournament} isOwner={true} />
        </TabsContent>
        <TabsContent value="groups"><TournamentGroups tournament={tournament} isOwner={true}/></TabsContent>
        <TabsContent value="knockout">Knockout</TabsContent>
        <TabsContent value="consolation">Troost knockout</TabsContent>
      </Tabs>
    </div>
  );
}