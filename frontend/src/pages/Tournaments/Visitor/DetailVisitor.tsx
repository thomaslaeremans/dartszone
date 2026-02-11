import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserPlus, Info } from 'lucide-react';
import { Tabs, TabsList, TabsContent, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import TournamentInfo from "./TournamentInfo";

interface TournamentDetailVisitorProps {
  tournament: any;
}

export default function TournamentDetailVisitor({ tournament }: TournamentDetailVisitorProps) {
  const navigate = useNavigate();

  const getStatusBadge = (status: string) => {
        switch (status) {
            case 'upcoming':
                return <Badge className="bg-blue-500">Aankomend</Badge>;
            case 'ongoing':
                return <Badge className="bg-green-500">Bezig</Badge>;
            case 'completed':
                return <Badge className="bg-gray-500">Afgelopen</Badge>;
            case 'cancelled':
                return <Badge variant="destructive">Geannuleerd</Badge>;
            default:
                return <Badge>{status}</Badge>;
        }
    };

  return (
    <div className="p-6 space-y-6 mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/tournaments')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug
        </Button>
      </div>

      {/* Tournament Info */}
      <div className='flex justify-between items-center'>
        <div>
        <h1 className="text-4xl font-bold mb-2">{tournament.name}</h1>
        {tournament.description && (
          <p className="text-muted-foreground">{tournament.description}</p>
        )}
        </div>
        {getStatusBadge(tournament.status)}
      </div>

      {tournament.allow_online_registration &&
  new Date(tournament.registration_deadline_time) > new Date() && (
    <div className="flex justify-between items-center bg-green-100 p-4 rounded border border-green-700">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">De inschrijvingen zijn geopend</h2>
        <p className="text-sm">Je kunt je voor dit toernooi inschrijven tot:</p>
        <p className="text-sm font-semibold">
          {new Date(tournament.registration_deadline_time).toLocaleString("nl-NL", {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
      <Button>Inschrijven</Button>
    </div>
)}

      {/* Tabs Section */}
      <Tabs defaultValue="info" className="w-full">
        <TabsList>
          <TabsTrigger value="info" className='gap-2'><Info className='w-3 h-3' />Informatie</TabsTrigger>
          {tournament.status !== "upcoming" && (
            <TabsTrigger value="groups" className="gap-2">
              Groepsfase
            </TabsTrigger>
          )}

        </TabsList>
        <TabsContent value="info"><TournamentInfo tournament={tournament} /></TabsContent>
        <TabsContent value="groups"></TabsContent>
      </Tabs>




    </div>
  );
}