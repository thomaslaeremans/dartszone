import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { tabletService, TabletMatch } from '@/services/tabletService';
import { ArrowLeft, Minus, Plus, Check, Loader2, WifiOff, AlertCircle, RotateCcw } from 'lucide-react';

export default function TabletScoring() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const [match, setMatch] = useState<TabletMatch | null>(location.state?.match ?? null);
  const [p1Legs, setP1Legs] = useState(0);
  const [p2Legs, setP2Legs] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (match) {
      setP1Legs(match.player1_legs_won);
      setP2Legs(match.player2_legs_won);
    } else {
      // Laad match opnieuw via block data als state ontbreekt
      tabletService.getBlock().then(data => {
        const found = data.matches.find(m => m.id === Number(id));
        if (found) {
          setMatch(found);
          setP1Legs(found.player1_legs_won);
          setP2Legs(found.player2_legs_won);
        }
      }).catch(() => navigate('/tablet/block'));
    }
  }, [id, match, navigate]);

  if (!match) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  const legsToWin = Math.ceil(match.legs / 2);
  const isComplete = p1Legs >= legsToWin || p2Legs >= legsToWin;
  const p1Wins = p1Legs > p2Legs;
  const p2Wins = p2Legs > p1Legs;

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await tabletService.updateScore(match.id, p1Legs, p2Legs, match.match_type);
      setSaved(true);
      setOffline(false);
      setShowConfirm(false);
      // Update local match state
      setMatch(prev => prev ? { ...prev, player1_legs_won: p1Legs, player2_legs_won: p2Legs, status: isComplete ? 'completed' : 'in_progress' } : prev);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      if (!navigator.onLine || e.code === 'ERR_NETWORK') {
        setOffline(true);
        setError('Geen verbinding. Score wordt bewaard zodra verbinding hersteld is.');
      } else {
        setError(e.response?.data?.message ?? 'Score opslaan mislukt.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setP1Legs(match.player1_legs_won);
    setP2Legs(match.player2_legs_won);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Offline banner */}
      {offline && (
        <div className="bg-red-900/80 border-b border-red-800 px-4 py-2 flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-red-300 shrink-0" />
          <span className="text-red-200 text-sm">Geen verbinding — score bewaard lokaal</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/tablet/block')} className="p-2 -ml-1 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-gray-400 text-xs truncate">{match.group_name} · Wedstrijd #{match.match_number}</p>
          <p className="text-white font-semibold text-sm">Best of {match.legs} · Winnen bij {legsToWin} legs</p>
        </div>
        {match.status === 'completed' && (
          <span className="text-xs bg-green-900/50 text-green-300 px-2 py-1 rounded-full font-medium shrink-0">Afgerond</span>
        )}
      </div>

      {/* Scorebord */}
      <div className="flex-1 flex flex-col p-4 gap-4">

        {/* Speler 1 */}
        <PlayerScorePanel
          name={match.player1?.name ?? 'Speler 1'}
          legs={p1Legs}
          legsToWin={legsToWin}
          isWinner={isComplete && p1Wins}
          onAdd={() => setP1Legs(v => Math.min(v + 1, match.legs))}
          onSub={() => setP1Legs(v => Math.max(v - 1, 0))}
          highlight={isComplete && p1Wins}
          disabled={match.status === 'completed'}
        />

        {/* VS divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-gray-800" />
          <span className="text-gray-600 text-xs font-bold tracking-widest">VS</span>
          <div className="flex-1 h-px bg-gray-800" />
        </div>

        {/* Speler 2 */}
        <PlayerScorePanel
          name={match.player2?.name ?? 'Speler 2'}
          legs={p2Legs}
          legsToWin={legsToWin}
          isWinner={isComplete && p2Wins}
          onAdd={() => setP2Legs(v => Math.min(v + 1, match.legs))}
          onSub={() => setP2Legs(v => Math.max(v - 1, 0))}
          highlight={isComplete && p2Wins}
          disabled={match.status === 'completed'}
        />

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 bg-red-900/30 border border-red-800 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Win banner */}
        {isComplete && (
          <div className="bg-green-900/30 border border-green-800/50 rounded-xl px-4 py-3 text-center">
            <p className="text-green-300 font-bold text-lg">
              🏆 {p1Wins ? match.player1?.name : match.player2?.name} wint!
            </p>
          </div>
        )}

        {/* Acties */}
        <div className="mt-auto space-y-3 pb-2">
          {match.status !== 'completed' && (
            <>
              {isComplete && !showConfirm ? (
                <button
                  onClick={() => setShowConfirm(true)}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-bold text-lg rounded-xl py-5 transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="w-6 h-6" />
                  Wedstrijd afsluiten
                </button>
              ) : showConfirm ? (
                <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 space-y-3">
                  <p className="text-white text-center font-semibold">Definitieve score bevestigen?</p>
                  <p className="text-gray-400 text-center text-sm">
                    {match.player1?.name}: {p1Legs} — {match.player2?.name}: {p2Legs}
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setShowConfirm(false)} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold rounded-lg py-3 transition-colors">
                      Annuleren
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 text-white font-semibold rounded-lg py-3 transition-colors flex items-center justify-center gap-2"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      Bevestigen
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleSave}
                  disabled={saving || saved}
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white font-bold text-lg rounded-xl py-5 transition-colors flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Opslaan...</>
                  ) : saved ? (
                    <><Check className="w-5 h-5" /> Opgeslagen!</>
                  ) : (
                    'Score opslaan'
                  )}
                </button>
              )}

              <button
                onClick={handleReset}
                disabled={saving}
                className="w-full bg-transparent border border-gray-800 hover:border-gray-700 text-gray-500 hover:text-gray-300 font-medium rounded-xl py-3 transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Score herstellen
              </button>
            </>
          )}

          {match.status === 'completed' && (
            <button
              onClick={() => navigate('/tablet/block')}
              className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold rounded-xl py-4 transition-colors"
            >
              Terug naar overzicht
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlayerScorePanel({
  name, legs, legsToWin, isWinner, onAdd, onSub, highlight, disabled
}: {
  name: string;
  legs: number;
  legsToWin: number;
  isWinner: boolean;
  onAdd: () => void;
  onSub: () => void;
  highlight: boolean;
  disabled: boolean;
}) {
  return (
    <div className={`bg-gray-900 border rounded-2xl p-5 transition-colors ${highlight ? 'border-green-500/50 bg-green-950/20' : 'border-gray-800'}`}>
      <div className="flex items-center justify-between gap-4">
        {/* Minus */}
        <button
          onClick={onSub}
          disabled={legs <= 0 || disabled}
          className="w-16 h-16 rounded-2xl bg-gray-800 hover:bg-gray-700 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-2xl flex items-center justify-center transition-all shrink-0"
        >
          <Minus className="w-6 h-6" />
        </button>

        {/* Score */}
        <div className="flex-1 text-center">
          <p className={`text-5xl font-black tabular-nums leading-none mb-1 ${highlight ? 'text-green-400' : 'text-white'}`}>
            {legs}
          </p>
          <p className={`font-semibold text-base leading-tight truncate ${highlight ? 'text-green-300' : 'text-gray-200'}`}>
            {name}
          </p>
          {/* Leg indicators */}
          <div className="flex justify-center gap-1.5 mt-2">
            {Array.from({ length: legsToWin }).map((_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full transition-colors ${
                  i < legs
                    ? highlight ? 'bg-green-400' : 'bg-blue-500'
                    : 'bg-gray-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Plus */}
        <button
          onClick={onAdd}
          disabled={legs >= legsToWin || disabled}
          className="w-16 h-16 rounded-2xl bg-blue-700 hover:bg-blue-600 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center transition-all shrink-0"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
