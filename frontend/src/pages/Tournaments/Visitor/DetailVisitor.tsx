import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserPlus, Info } from 'lucide-react';
import { Tabs, TabsList, TabsContent, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import TournamentInfo from "./TournamentInfo";
import { tournamentAPI } from '@/services/tournamentService';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useState } from 'react';

interface Participant {
  id: number;
  name: string;
  user_id: number | null;
}

interface TournamentDetailVisitorProps {
  tournament: any;
}

export default function TournamentDetailVisitor({ tournament }: TournamentDetailVisitorProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  // Lokale tournament state
  const [localTournament, setLocalTournament] = useState(tournament);
  const [isRegistering, setIsRegistering] = useState(false);

  const participants: Participant[] = localTournament.participants || [];

  const isUserRegistered = participants.some(
    (p) => p.user_id === user?.id
  );

  const isRegistrationOpen =
    localTournament.allow_online_registration &&
    new Date(localTournament.registration_deadline_date + ' ' + localTournament.registration_deadline_time) > new Date();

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

  const handleRegister = async () => {
    if (!user) {
      toast({
        title: "Niet ingelogd",
        description: "Je moet ingelogd zijn om je in te schrijven",
        variant: "destructive",
      });
      navigate('/login');
      return;
    }

    setIsRegistering(true);

    try {
      const response = await tournamentAPI.addParticipant(localTournament.id, {
        user_id: user.id,
        name: user.name,
      });

      const createdParticipant = response.participant;

      toast({
        title: "Inschrijving geslaagd!",
        description: "Je bent succesvol ingeschreven voor dit toernooi.",
      });

      // UI direct updaten
      setLocalTournament((prev: any) => ({
        ...prev,
        participants: [...prev.participants, createdParticipant],
      }));

    } catch (error: any) {
      toast({
        title: "Inschrijving mislukt",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUnregister = async () => {
    if (!user) return;

    setIsRegistering(true);

    try {
      const userParticipant = participants.find((p) => p.user_id === user.id);

      if (userParticipant) {
        await tournamentAPI.removeParticipant(localTournament.id, userParticipant.id);

        toast({
          title: "Uitgeschreven!",
          description: "Je bent uitgeschreven voor dit toernooi.",
        });

        // UI direct updaten
        setLocalTournament((prev: any) => ({
          ...prev,
          participants: prev.participants.filter((p: Participant) => p.id !== userParticipant.id),
        }));
      }
    } catch (error: any) {
      toast({
        title: "Uitschrijving mislukt",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsRegistering(false);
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
          <h1 className="text-4xl font-bold mb-2">{localTournament.name}</h1>
          {localTournament.description && (
            <p className="text-muted-foreground">{localTournament.description}</p>
          )}
        </div>
        {getStatusBadge(localTournament.status)}
      </div>

      {/* Registration Banner */}
      {isRegistrationOpen && (
        <div className={`flex justify-between items-center p-4 rounded border
    ${isUserRegistered
            ? "bg-blue-100 border-blue-700 dark:bg-blue-950"
            : "bg-green-100 border-green-700 dark:bg-green-950"
          }
  `}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-md font-semibold">
              {isUserRegistered ? "Je bent ingeschreven!" : "De inschrijvingen zijn geopend"}
            </h2>
            <p className="text-sm">
              {isUserRegistered
                ? "Je bent succesvol ingeschreven voor dit toernooi"
                : "Je kunt je voor dit toernooi inschrijven tot:"}
            </p>
            {!isUserRegistered && (
              <p className="text-sm font-semibold">
                {new Date(localTournament.registration_deadline_date + ' ' + localTournament.registration_deadline_time).toLocaleString("nl-NL", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>

          {isUserRegistered ? (
            <Button onClick={handleUnregister} disabled={isRegistering}>
              {isRegistering ? "Bezig..." : "Uitschrijven"}
            </Button>
          ) : (
            <Button onClick={handleRegister} disabled={isRegistering}>
              <UserPlus className="mr-2 h-4 w-4" />
              {isRegistering ? "Bezig..." : "Inschrijven"}
            </Button>
          )}
        </div>
      )}

      {/* Tabs Section */}
      <Tabs defaultValue="info" className="w-full">
        <TabsList>
          <TabsTrigger value="info" className='gap-2'>
            <Info className='w-3 h-3' />
            Informatie
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <TournamentInfo tournament={localTournament} />
        </TabsContent>
      </Tabs>
    </div>
  );
}