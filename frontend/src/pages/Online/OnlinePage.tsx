import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lobbyAPI } from '@/services/lobbyService';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Target, TrendingUp, ChevronRight } from 'lucide-react';

interface Lobby {
  id: number;
  host_id: number;
  guest_id: number | null;
  host: {
    id: number;
    name: string;
    avatar?: string;
    stats?: { average_score: number | string };
  };
  guest?: { id: number; name: string };
  start_score: number;
  best_of: number;
  status: string;
}

export default function OnlinePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [myLobby, setMyLobby] = useState<Lobby | null>(null);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<number | null>(null);

  const isHost = myLobby?.host_id === user?.id;
  const isWaitingGuest = myLobby?.guest_id === user?.id && myLobby?.status === 'pending';

  const fetchData = async () => {
    try {
      const [allRes, myRes] = await Promise.all([
        lobbyAPI.getAll(),
        lobbyAPI.getMyLobby(),
      ]);
      setLobbies(allRes.lobbies);
      setMyLobby(myRes.lobby);

      if (myRes.lobby?.status === 'active') {
        navigate(`/online/${myRes.lobby.id}`);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  async function handleJoin(lobbyId: number) {
    setJoiningId(lobbyId);
    try {
      if (myLobby && myLobby.status === 'open') {
        await lobbyAPI.cancel(myLobby.id);
      }
      await lobbyAPI.join(lobbyId);
      toast({ title: 'Join request verstuurd!', description: 'Wachten op acceptatie van de host...' });
      fetchData();
    } catch (err: any) {
      toast({ title: 'Fout', description: err.response?.data?.message || 'Kan niet joinen', variant: 'destructive' });
    } finally {
      setJoiningId(null);
    }
  }

  async function handleAccept() {
    if (!myLobby) return;
    try {
      await lobbyAPI.accept(myLobby.id);
      navigate(`/online/${myLobby.id}`);
    } catch (err: any) {
      toast({ title: 'Fout', description: err.response?.data?.message, variant: 'destructive' });
    }
  }

  async function handleDecline() {
    if (!myLobby) return;
    try {
      await lobbyAPI.decline(myLobby.id);
      fetchData();
    } catch (err: any) {
      toast({ title: 'Fout', description: err.response?.data?.message, variant: 'destructive' });
    }
  }

  async function handleCancel() {
    if (!myLobby) return;
    try {
      await lobbyAPI.cancel(myLobby.id);
      setMyLobby(null);
    } catch (err: any) {
      toast({ title: 'Fout', description: err.response?.data?.message, variant: 'destructive' });
    }
  }

  if (loading) return <p className="text-center py-8">Laden...</p>;

  return (
    <div className="p-4 py-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center justify-between">
        <div className='flex flex-col gap-2'>
        <h1 className="text-3xl font-bold">Online spelen</h1>
        <p className='text-foreground/80'>Zoek een actieve lobby of daag een willekeurige tegenstander uit!</p>
        </div>
        {!myLobby && (
          <Button onClick={() => navigate('/online/create')}>
            + Lobby aanmaken
          </Button>
        )}
      </div>

      {/* Mijn lobby als HOST */}
      {myLobby && isHost && (
        <div className="border rounded-xl p-4 space-y-3 bg-secondary max-w-xl">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">Jouw lobby</h2>
            <Badge variant={myLobby.status === 'pending' ? 'default' : 'secondary'}>
              {myLobby.status === 'open' && 'Wachten op speler...'}
              {myLobby.status === 'pending' && 'Speler wil joinen!'}
              {myLobby.status === 'active' && 'Actief'}
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground">
            {myLobby.start_score} punten · Best of {myLobby.best_of}
          </p>

          {myLobby.status === 'pending' && myLobby.guest && (
            <div className="space-y-2">
              <p className="font-semibold">
                <span className="text-primary">{myLobby.guest.name}</span> wil joinen
              </p>
              <div className="flex gap-2">
                <Button onClick={handleAccept} className="w-full">
                  ✓ Accepteren
                </Button>
                <Button onClick={handleDecline} variant="destructive" className="w-full">
                  ✗ Weigeren
                </Button>
              </div>
            </div>
          )}

          <Button variant="outline" className="w-full" onClick={handleCancel}>
            Lobby annuleren
          </Button>
        </div>
      )}

      {/* Wachten op acceptatie als GAST */}
      {myLobby && isWaitingGuest && (
        <div className="border rounded-xl p-4 space-y-3 bg-secondary w-fit">
          <h2 className="font-bold text-lg">Wachten op acceptatie</h2>
          <p className="text-sm text-muted-foreground">
            Je hebt een join request gestuurd naar <span className="font-semibold text-foreground">{myLobby.host.name}</span>.
          </p>
          <p className="text-sm text-muted-foreground">
            {myLobby.start_score} punten · Best of {myLobby.best_of}
          </p>
          <Button variant="outline" className="w-auto" onClick={handleCancel}>
            Annuleren
          </Button>
        </div>
      )}

      {/* Beschikbare lobbies */}
      <div className="space-y-5">
        <div className='flex gap-2 items-center py-4 border-b'>
        <Target className="w-4 h-4 text-muted-foreground" />
        <h2 className="font-bold text-foreground/80 text-sm uppercase tracking-wide">
          Beschikbare lobbies
        </h2>
        </div>

        {lobbies.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">
            Geen open lobbies gevonden. Maak zelf een lobby aan!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {lobbies.map((lobby) => (
              <div
                key={lobby.id}
                className="shadow-sm rounded-xl overflow-hidden bg-background dark:bg-sidebar border-red-600"
              >
                <div className="bg-red-100 dark:bg-red-950 px-4 py-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-muted-foreground text-red-800 dark:text-red-500" />
                  <p className="font-bold text-xs text-foreground uppercase text-red-800 dark:text-red-500">
                    Best of {lobby.best_of} legs - {lobby.start_score}
                  </p>
                </div>
                <div className="px-4 py-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={lobby.host.avatar ?? `https://api.dicebear.com/7.x/initials/svg?seed=${lobby.host.name}&backgroundColor=b91c1c`}
                      alt={lobby.host.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-semibold text-lg">{lobby.host.name}</p>
                      <div className='flex gap-2 items center'>
                      <TrendingUp className="w-4 h-4 text-foreground/70" />
                      <p className="text-sm font-semibold text-muted-foreground">
                        Gem. {lobby.host.stats?.average_score
                          ? Number(lobby.host.stats.average_score).toFixed(2)
                          : '—'}
                      </p>
                      </div>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleJoin(lobby.id)}
                    disabled={joiningId === lobby.id || isWaitingGuest || (isHost && myLobby?.status !== 'open')}
                    size="sm"
                    className='bg-red-700 text-white font-bold p-5 items-center'
                  >
                    {joiningId === lobby.id ? 'Bezig...' : 'Speel nu!'}
                          <ChevronRight/>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}