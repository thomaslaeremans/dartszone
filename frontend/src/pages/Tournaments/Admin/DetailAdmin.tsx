import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Settings, Users, GalleryHorizontalEnd, Network} from 'lucide-react';

import TournamentInfo from './TournamentInfo';
import TournamentPlayers from './TournamentPlayers';
import { Separator } from '@/components/ui/separator';

interface TournamentDetailAdminProps {
  tournament: any;
}

export default function TournamentDetailAdmin({ tournament }: TournamentDetailAdminProps) {
  const navigate = useNavigate();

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
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-4xl font-bold">{tournament.name}</h1>
          <Badge className="bg-blue-500">Admin weergave</Badge>
        </div>
        {tournament.description && (
          <p className="text-muted-foreground">{tournament.description}</p>
        )}
      </div>

      {/* Tabs Section */}
      <Tabs defaultValue="info" className="w-full">
        <TabsList>
          <TabsTrigger value="info" className='gap-2'><Settings className='w-3 h-3' />Instellingen</TabsTrigger>
          <TabsTrigger value='players' className='gap-2'><Users className='w-3 h-3'/>Deelnemers</TabsTrigger>
          {tournament.has_group_stage && (<TabsTrigger value="groups" className="gap-2"><GalleryHorizontalEnd className='w-3 h-3'/>Groepsfase</TabsTrigger>)}
          <TabsTrigger value='knockout' className='gap-2'><Network className='w-3 h-3'/>Knockout</TabsTrigger>
          {tournament.has_consolation_knockout && (<TabsTrigger value="consolation" className="gap-2"><Network className='w-3 h-3'/>Troost Knockout</TabsTrigger>)}


        </TabsList>
        <Separator className='mt-2'/>
        <TabsContent value="info"><TournamentInfo tournament={tournament} isOwner={true}/></TabsContent>
        <TabsContent value='players'><TournamentPlayers tournament={tournament} isOwner={true}/></TabsContent>
        <TabsContent value="groups">Groepsfase</TabsContent>
        <TabsContent value="knockout">Knockout</TabsContent>
        <TabsContent value="consolation">Troost knockout</TabsContent>
      </Tabs>

      </div>
  );
}