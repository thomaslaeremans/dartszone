import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { RefreshCw, LogOut, WifiOff, Trophy, Clock, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import logo from '@/assets/logo.png';

export default function TabletBlock() {
  const [matches, setMatches] = useState<TabletMatch[]>([]);
  const [blockName, setBlockName] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tournamentAverages, setTournamentAverages] = useState<Record<number, number>>({});
  const navigate = useNavigate();

  const fetchBlock = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const [data, avgs] = await Promise.all([
        tabletService.getBlock(),
        tabletService.getTournamentAverages().catch(() => ({})),
      ]);
      setMatches(data.matches);
      setBlockName(data.block.name);
      setTournamentName(data.tournament.name);
      setTournamentAverages(avgs);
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
    const interval = setInterval(() => fetchBlock(true), 15000);
    const heartbeat = setInterval(() => tabletService.heartbeat().catch(() => {}), 30000);
    return () => { clearInterval(interval); clearInterval(heartbeat); };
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
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(ellipse at 60% 40%, #f0f0f0 0%, #e2e2e2 100%)' }}>
        <Loader2 className="w-10 h-10 text-red-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'radial-gradient(ellipse at 60% 40%, #f0f0f0 0%, #e2e2e2 100%)' }}>

      {/* Offline banner */}
      {offline && (
        <div className="bg-red-100 border-b border-red-200 px-4 py-2 flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-red-500" />
          <span className="text-red-600 text-sm font-medium">Geen verbinding — laatste data wordt getoond</span>
        </div>
      )}

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4">
        <img src={logo} alt="DartsZone Logo" className="h-16" />
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchBlock(true)}
            disabled={refreshing}
            className="p-2 rounded-lg hover:bg-black/10 text-gray-500 transition-colors"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleDisconnect}
            className="p-2 rounded-lg hover:bg-red-100 text-gray-500 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Block + tournament info */}
      <div className="px-6 pb-4 text-center">
        <h1 className="text-2xl font-black text-gray-900">{blockName}</h1>
        <p className="text-sm text-gray-400 mt-0.5">{tournamentName}</p>
        {lastUpdated && (
          <p className="text-xs text-gray-400 mt-1">
            Bijgewerkt om {lastUpdated.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        )}
      </div>

      {/* Match lijst */}
      <div className="flex-1 overflow-auto px-4 pb-6 space-y-5">

        {matches.length === 0 && (
          <div className="bg-white rounded-3xl p-12 text-center" style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.08)' }}>
            <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">Geen wedstrijden gevonden voor dit blok.</p>
          </div>
        )}

        {statusGroups.in_progress.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3 px-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-amber-600">Bezig</h2>
            </div>
            <div className="space-y-2">
              {statusGroups.in_progress.map(m => (
                <MatchCard key={m.id} match={m} tournamentAverages={tournamentAverages} onClick={() => navigate(`/tablet/dartboard/${m.id}`, { state: { match: m } })} />
              ))}
            </div>
          </section>
        )}

        {statusGroups.scheduled.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3 px-1">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500">Gepland</h2>
            </div>
            <div className="space-y-2">
              {statusGroups.scheduled.map(m => (
                <MatchCard key={m.id} match={m} tournamentAverages={tournamentAverages} onClick={() => navigate(`/tablet/dartboard/${m.id}`, { state: { match: m } })} />
              ))}
            </div>
          </section>
        )}

        {statusGroups.completed.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3 px-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-gray-400" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Afgerond</h2>
            </div>
            <div className="space-y-2">
              {statusGroups.completed.map(m => (
                <MatchCard key={m.id} match={m} tournamentAverages={tournamentAverages} onClick={() => {/* afgeronde wedstrijden zijn niet klikbaar */}} dimmed />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Bottom bar */}
      <div className="py-4 text-center">
        <p className="text-xs text-gray-400">© 2024 DartsZone. Precision and sportsmanship.</p>
      </div>
    </div>
  );
}

function MatchCard({ match, onClick, dimmed = false, tournamentAverages = {} }: {
  match: TabletMatch;
  onClick: () => void;
  dimmed?: boolean;
  tournamentAverages?: Record<number, number>;
}) {
  const isInProgress = match.status === 'in_progress';
  const isCompleted = match.status === 'completed';

  const p1TournAvg = match.player1?.id ? tournamentAverages[match.player1.id] : null;
  const p2TournAvg = match.player2?.id ? tournamentAverages[match.player2.id] : null;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white rounded-2xl p-4 transition-all active:scale-[0.98] flex items-center gap-3 ${dimmed ? 'opacity-50' : ''} ${isInProgress ? 'ring-2 ring-amber-400' : ''}`}
      style={{ boxShadow: isInProgress ? '0 4px 20px rgba(251,191,36,0.15)' : '0 2px 12px rgba(0,0,0,0.07)' }}
    >
      <div className="flex-1 min-w-0">
        {/* Match meta */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-gray-400 text-xs">{match.group_name}</span>
          {match.match_number != null && (
            <span className="text-gray-300 text-xs">· #{match.match_number}</span>
          )}
          {isInProgress && (
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">Bezig</span>
          )}
          {isCompleted && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">Afgerond</span>
          )}
        </div>

        {/* Players + scores */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1">
            {/* Player 1 */}
            <div className="flex items-center gap-2">
              <p className={`font-black text-base leading-tight truncate ${isCompleted && match.winner?.id === match.player1?.id ? 'text-red-600' : 'text-gray-900'}`}>
                {match.player1?.name ?? '—'}
              </p>
              <div className="flex items-center gap-1 shrink-0">
                {isCompleted && match.player1_average != null && (
                  <span className="text-xs font-semibold text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
                    {Number(match.player1_average).toFixed(2)}
                  </span>
                )}
              </div>
            </div>
            {/* Player 2 */}
            <div className="flex items-center gap-2">
              <p className={`font-black text-base leading-tight truncate ${isCompleted && match.winner?.id === match.player2?.id ? 'text-red-600' : 'text-gray-900'}`}>
                {match.player2?.name ?? '—'}
              </p>
              <div className="flex items-center gap-1 shrink-0">
                {isCompleted && match.player2_average != null && (
                  <span className="text-xs font-semibold text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
                    {Number(match.player2_average).toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {isCompleted && (
            <div className="text-right shrink-0">
              <p className={`text-2xl font-black tabular-nums leading-tight ${match.winner?.id === match.player1?.id ? 'text-red-600' : 'text-gray-300'}`}>
                {match.player1_legs_won}
              </p>
              <p className={`text-2xl font-black tabular-nums leading-tight ${match.winner?.id === match.player2?.id ? 'text-red-600' : 'text-gray-300'}`}>
                {match.player2_legs_won}
              </p>
            </div>
          )}
        </div>

        <p className="text-gray-400 text-xs mt-1.5">Best of {match.legs}</p>
      </div>

      <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
    </button>
  );
}