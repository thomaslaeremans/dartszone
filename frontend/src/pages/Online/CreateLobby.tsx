import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lobbyAPI } from '@/services/lobbyService';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CreateLobby() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [startScore, setStartScore] = useState(501);
  const [bestOf, setBestOf] = useState(3);
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    setLoading(true);
    try {
      await lobbyAPI.create(startScore, bestOf);
      navigate('/online');
    } catch (err: any) {
      toast({
        title: 'Fout',
        description: err.response?.data?.message || 'Kan lobby niet aanmaken',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Lobby aanmaken</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">

          {/* Start score */}
          <div className="space-y-2">
            <label className="text-sm font-semibold">Start score</label>
            <div className="flex gap-2">
              {[301, 501, 701].map((score) => (
                <button
                  key={score}
                  onClick={() => setStartScore(score)}
                  className={`flex-1 py-3 rounded-lg font-bold border transition-all ${
                    startScore === score
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-secondary border-transparent'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          {/* Best of */}
          <div className="space-y-2">
            <label className="text-sm font-semibold">Best of</label>
            <div className="flex gap-2">
              {[1, 3, 5, 7].map((bo) => (
                <button
                  key={bo}
                  onClick={() => setBestOf(bo)}
                  className={`flex-1 py-3 rounded-lg font-bold border transition-all ${
                    bestOf === bo
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-secondary border-transparent'
                  }`}
                >
                  {bo}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <Button className="w-full" onClick={handleCreate} disabled={loading}>
              {loading ? 'Aanmaken...' : 'Lobby aanmaken'}
            </Button>
            <Button variant="outline" className="w-full" onClick={() => navigate('/online')}>
              Annuleren
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
