import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { RefreshCw, LogOut, WifiOff, Trophy, Clock, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';

export default function TabletBlock() {
  const [matches, setMatches] = useState<TabletMatch[]>([]);
  const [blockName, setBlockName] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const navigate = useNavigate();

  const fetchBlock = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const data = await tabletService.getBlock();
      setMatches(data.matches);
      setBlockName(data.block.name);
      setTournamentName(data.tournament.name);
      setOffline(false);
      setLastUpdated(new Date());
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBlock();
    // Polling elke 15 seconden
    const interval = setInterval(() => fetchBlock(true), 15000);
    // Heartbeat elke 30 seconden
    const heartbeat = setInterval(() => tabletService.heartbeat().catch(() => {}), 30000);
    return () => {
      clearInterval(interval);
      clearInterval(heartbeat);
    };
  }, [fetchBlock]);

  const handleDisconnect = async () => {
    if (!window.confirm('Tablet ontkoppelen van dit blok?')) return;
    await tabletService.disconnect().catch(() => {});
    localStorage.removeItem('tablet_token');
    localStorage.removeItem('tablet_block_id');
    localStorage.removeItem('tablet_block_name');
    localStorage.removeItem('tablet_tournament_id');
    localStorage.removeItem('tablet_tournament_name');
    navigate('/tablet');
  };

  const statusGroups = {
    in_progress: matches.filter(m => m.status === 'in_progress'),
    scheduled: matches.filter(m => m.status === 'scheduled' && m.player1 && m.player2),
    completed: matches.filter(m => m.status === 'completed'),
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Offline banner */}
      {offline && (
        <div className="bg-red-900 border-b border-red-700 px-4 py-2 flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-red-300" />
          <span className="text-red-200 text-sm font-medium">Geen verbinding — scores worden lokaal bewaard</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white font-bold text-xl leading-tight">{blockName}</h1>
            <p className="text-gray-400 text-sm">{tournamentName}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchBlock(true)}
              disabled={refreshing}
              className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
            >
              <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleDisconnect}
              className="p-2 rounded-lg bg-gray-800 hover:bg-red-900 text-gray-300 hover:text-red-300 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
        {lastUpdated && (
          <p className="text-gray-600 text-xs mt-1">
            Bijgewerkt om {lastUpdated.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        )}
      </div>

      {/* Match lijst */}
      <div className="flex-1 overflow-auto p-4 space-y-6">
        {matches.length === 0 && (
          <div className="text-center py-16">
            <Trophy className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">Geen wedstrijden gevonden voor dit blok.</p>
          </div>
        )}

        {statusGroups.in_progress.length > 0 && (
          <section>
            <h2 className="text-yellow-400 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              Bezig
            </h2>
            <div className="space-y-2">
              {statusGroups.in_progress.map(m => (
                <MatchCard key={m.id} match={m} onClick={() => navigate(`/tablet/dartboard/${m.id}`, { state: { match: m } })} />
              ))}
            </div>
          </section>
        )}

        {statusGroups.scheduled.length > 0 && (
          <section>
            <h2 className="text-blue-400 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              Gepland
            </h2>
            <div className="space-y-2">
              {statusGroups.scheduled.map(m => (
                <MatchCard key={m.id} match={m} onClick={() => navigate(`/tablet/dartboard/${m.id}`, { state: { match: m } })} />
              ))}
            </div>
          </section>
        )}

        {statusGroups.completed.length > 0 && (
          <section>
            <h2 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Afgerond
            </h2>
            <div className="space-y-2">
              {statusGroups.completed.map(m => (
                <MatchCard key={m.id} match={m} onClick={() => navigate(`/tablet/dartboard/${m.id}`, { state: { match: m } })} dimmed />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function MatchCard({ match, onClick, dimmed = false }: { match: TabletMatch; onClick: () => void; dimmed?: boolean }) {
  const statusColors: Record<string, string> = {
    scheduled: 'border-gray-700',
    in_progress: 'border-yellow-500/50',
    completed: 'border-gray-800',
  };

  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-gray-900 border ${statusColors[match.status]} rounded-xl p-4 hover:bg-gray-800 active:scale-98 transition-all flex items-center gap-3 ${dimmed ? 'opacity-50' : ''}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-gray-500 text-xs">{match.group_name} · #{match.match_number}</span>
          {match.status === 'in_progress' && (
            <span className="text-xs bg-yellow-900/50 text-yellow-300 px-1.5 py-0.5 rounded-full font-medium">Bezig</span>
          )}
          {match.status === 'completed' && (
            <span className="text-xs bg-green-900/50 text-green-300 px-1.5 py-0.5 rounded-full font-medium">Afgerond</span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5 flex-1 min-w-0">
            <p className={`font-semibold text-sm leading-tight truncate ${match.winner?.id === match.player1?.id ? 'text-green-400' : 'text-white'}`}>
              {match.player1?.name ?? '—'}
            </p>
            <p className={`font-semibold text-sm leading-tight truncate ${match.winner?.id === match.player2?.id ? 'text-green-400' : 'text-white'}`}>
              {match.player2?.name ?? '—'}
            </p>
          </div>
          <div className="text-right ml-4 shrink-0">
            <p className={`text-2xl font-bold tabular-nums leading-tight ${match.winner?.id === match.player1?.id ? 'text-green-400' : 'text-white'}`}>
              {match.player1_legs_won}
            </p>
            <p className={`text-2xl font-bold tabular-nums leading-tight ${match.winner?.id === match.player2?.id ? 'text-green-400' : 'text-white'}`}>
              {match.player2_legs_won}
            </p>
          </div>
        </div>
        <p className="text-gray-600 text-xs mt-1">Best of {match.legs}</p>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-600 shrink-0" />
    </button>
  );
}