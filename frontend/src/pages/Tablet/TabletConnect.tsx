import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tabletService } from '@/services/tabletService';
import { Wifi, QrCode, AlertCircle, Loader2 } from 'lucide-react';

export default function TabletConnect() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const codeFromUrl = searchParams.get('code');
    if (codeFromUrl) {
      setCode(codeFromUrl.toUpperCase());
      // Auto-verbinden
      handleConnectWithCode(codeFromUrl.toUpperCase());
    }
  }, [searchParams]);

  const handleConnectWithCode = async (c: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await tabletService.connect(c.trim());
      localStorage.setItem('tablet_token', data.token);
      localStorage.setItem('tablet_block_id', String(data.block_id));
      localStorage.setItem('tablet_block_name', data.block_name);
      localStorage.setItem('tablet_tournament_id', String(data.tournament_id));
      localStorage.setItem('tablet_tournament_name', data.tournament_name);
      navigate('/tablet/block');
    } catch (e: any) {
      setError(e.response?.data?.message ?? 'Verbinding mislukt. Controleer de code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!code.trim()) {
      setError('Voer een code in.');
      return;
    }
    await handleConnectWithCode(code.trim());
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6">
      {/* Logo / header */}
      <div className="mb-10 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="bg-blue-600 rounded-xl p-3">
            <QrCode className="w-8 h-8 text-white" />
          </div>
          <span className="text-white text-3xl font-bold tracking-tight">DartsZone</span>
        </div>
        <p className="text-gray-400 text-lg">Tablet Scoring</p>
      </div>

      {/* Card */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
        <h2 className="text-white text-xl font-semibold mb-1">Blok koppelen</h2>
        <p className="text-gray-400 text-sm mb-6">
          Voer de code in die de organisator heeft gedeeld.
        </p>

        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
          placeholder="Bijv. A4F2B9C1..."
          className="w-full bg-gray-800 text-white text-xl text-center tracking-widest font-mono rounded-xl px-4 py-4 border border-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 mb-4 placeholder-gray-600"
          autoFocus
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
        />

        {error && (
          <div className="flex items-center gap-2 bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 mb-4">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        <button
          onClick={handleConnect}
          disabled={loading || !code.trim()}
          className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold text-lg rounded-xl py-4 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Verbinden...
            </>
          ) : (
            <>
              <Wifi className="w-5 h-5" />
              Verbinden
            </>
          )}
        </button>
      </div>

      <p className="text-gray-600 text-xs mt-8 text-center max-w-xs">
        Vraag de organisator om de code of QR-code van het blok dat aan deze tablet gekoppeld moet worden.
      </p>
    </div>
  );
}