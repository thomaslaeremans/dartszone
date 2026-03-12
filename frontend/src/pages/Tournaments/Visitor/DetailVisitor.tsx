import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserPlus, Info, GalleryHorizontalEnd, Network, Trophy } from 'lucide-react';
import { Tabs, TabsList, TabsContent, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import TournamentInfo from "./TournamentInfo";
import VisitorGroups from "./VisitorGroups";
import VisitorKnockout from "./VisitorKnockout";
import TournamentResults from "@/pages/Tournaments/TournamentResults";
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

  const [localTournament, setLocalTournament] = useState(tournament);
  const [isRegistering, setIsRegistering] = useState(false);

  const participants: Participant[] = localTournament.participants || [];
  const isUserRegistered = participants.some(p => p.user_id === user?.id);
  const isRegistrationOpen =
    localTournament.allow_online_registration &&
    new Date(localTournament.registration_deadline_date + ' ' + localTournament.registration_deadline_time) > new Date();

  const isOngoing = localTournament.status === 'ongoing' || localTournament.status === 'completed';

  const getDefaultTab = () => {
    if (isOngoing) {
      if (localTournament.has_group_stage) return 'groups';
      return 'knockout';
    }
    return 'info';
  };

  const [activeTab, setActiveTab] = useState(getDefaultTab);

  const tabs = [
    { value: 'info', label: 'Informatie', icon: <Info className="w-3 h-3" /> },
    ...(isOngoing && localTournament.has_group_stage
      ? [{ value: 'groups', label: 'Groepsfase', icon: <GalleryHorizontalEnd className="w-3 h-3" /> }]
      : []),
    ...(isOngoing
      ? [{ value: 'knockout', label: 'Knockout', icon: <Network className="w-3 h-3" /> }]
      : []),
    ...(isOngoing && localTournament.has_consolation_knockout
      ? [{ value: 'consolation', label: 'Troost Knockout', icon: <Network className="w-3 h-3" /> }]
      : []),
    ...(localTournament.status === 'completed'
      ? [{ value: 'results', label: 'Resultaten', icon: <Trophy className="w-3 h-3" /> }]
      : []),
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':  return <Badge className="bg-blue-500">Aankomend</Badge>;
      case 'ongoing':   return <Badge className="bg-green-500">Bezig</Badge>;
      case 'completed': return <Badge className="bg-gray-500">Afgelopen</Badge>;
      case 'cancelled': return <Badge variant="destructive">Geannuleerd</Badge>;
      default:          return <Badge>{status}</Badge>;
    }
  };

  const handleRegister = async () => {
    if (!user) {
      toast({ title: "Niet ingelogd", description: "Je moet ingelogd zijn om je in te schrijven", variant: "destructive" });
      navigate('/login');
      return;
    }
    setIsRegistering(true);
    try {
      const response = await tournamentAPI.addParticipant(localTournament.id, { user_id: user.id, name: user.name });
      toast({ title: "Inschrijving geslaagd!", description: "Je bent succesvol ingeschreven voor dit toernooi." });
      setLocalTournament((prev: any) => ({ ...prev, participants: [...prev.participants, response.participant] }));
    } catch (error: any) {
      toast({ title: "Inschrijving mislukt", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUnregister = async () => {
    if (!user) return;
    setIsRegistering(true);
    try {
      const userParticipant = participants.find(p => p.user_id === user.id);
      if (userParticipant) {
        await tournamentAPI.removeParticipant(localTournament.id, userParticipant.id);
        toast({ title: "Uitgeschreven!", description: "Je bent uitgeschreven voor dit toernooi." });
        setLocalTournament((prev: any) => ({ ...prev, participants: prev.participants.filter((p: Participant) => p.id !== userParticipant.id) }));
      }
    } catch (error: any) {
      toast({ title: "Uitschrijving mislukt", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <Tabs value={activeTab} onValueChange={setActiveTab}>

        {/* White header */}
        <div className="bg-background shadow-sm">
          <div className="max-w-6xl mx-auto px-6 pt-6 pb-4 space-y-4">

            <Button variant="ghost" onClick={() => navigate('/tournaments')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Terug
            </Button>

            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-4xl font-bold mb-1">{localTournament.name}</h1>
                {localTournament.description && (
                  <p className="text-muted-foreground">{localTournament.description}</p>
                )}
              </div>
              {getStatusBadge(localTournament.status)}
            </div>

            {isRegistrationOpen && (
              <div className={`flex justify-between items-center p-4 rounded border ${
                isUserRegistered
                  ? 'bg-blue-100 border-blue-700 dark:bg-blue-950'
                  : 'bg-green-100 border-green-700 dark:bg-green-950'
              }`}>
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
                        day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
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

            {/* Tabs — desktop */}
            <TabsList className="hidden md:inline-flex">
              {tabs.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
                  {tab.icon}
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Tabs — mobile */}
            <div className="md:hidden">
              <Select value={activeTab} onValueChange={setActiveTab}>
                <SelectTrigger className="w-full [&>span]:whitespace-normal [&>span]:truncate">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      {tabs.find(t => t.value === activeTab)?.icon}
                      {tabs.find(t => t.value === activeTab)?.label}
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {tabs.map(tab => (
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

          </div>
        </div>

        {/* Grey content area */}
        <div className="bg-sidebar/30 dark:bg-sidebar/80 min-h-screen">
          <div className="max-w-6xl mx-auto px-6 py-6">

            <TabsContent value="info">
              <TournamentInfo tournament={localTournament} />
            </TabsContent>

            {isOngoing && localTournament.has_group_stage && (
              <TabsContent value="groups">
                <VisitorGroups tournament={localTournament} />
              </TabsContent>
            )}

            {isOngoing && (
              <TabsContent value="knockout" className="mt-0 px-0">
                <VisitorKnockout tournament={localTournament} bracketType="main" />
              </TabsContent>
            )}

            {isOngoing && localTournament.has_consolation_knockout && (
              <TabsContent value="consolation" className="mt-0 px-0">
                <VisitorKnockout tournament={localTournament} bracketType="consolation" />
              </TabsContent>
            )}

            {localTournament.status === 'completed' && (
              <TabsContent value="results">
                <TournamentResults tournamentId={localTournament.id} />
              </TabsContent>
            )}

          </div>
        </div>

      </Tabs>
    </div>
  );
}