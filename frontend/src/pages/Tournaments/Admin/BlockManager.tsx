import { useEffect, useState } from 'react';
import { tabletAdminService } from '@/services/tabletService';
import { useToast } from '@/hooks/use-toast';
import {
  Plus, QrCode, RefreshCw, Trash2, Wifi, WifiOff, Copy, Check, Loader2, Shield, GalleryHorizontalEnd
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';

interface Block {
  id: number;
  name: string;
  qr_code: string;
  is_active: boolean;
  groups: { id: number; name: string }[];
  knockout_count: number;
  linked_rounds: { round: number; bracket_type: string }[];
  has_active_session: boolean;
  active_session: {
    id: number;
    device_name: string | null;
    last_seen_at: string | null;
    expires_at: string;
  } | null;
}

interface KnockoutRound {
  round: number;
  bracket_type: string;
  label: string;
  match_count: number;
}

interface BlockManagerProps {
  tournament: { id: number; tablet_scoring: boolean; groups?: { id: number; name: string }[] };
  onUpdate?: () => void;
}

export default function BlockManager({ tournament, onUpdate }: BlockManagerProps) {
  const { toast } = useToast();
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showQr, setShowQr] = useState<Block | null>(null);
  const [showLinkGroups, setShowLinkGroups] = useState<Block | null>(null);
  const [linkingGroupIds, setLinkingGroupIds] = useState<number[]>([]);
  const [linking, setLinking] = useState(false);
  const [showLinkKnockout, setShowLinkKnockout] = useState<Block | null>(null);
  const [knockoutRounds, setKnockoutRounds] = useState<KnockoutRound[]>([]);
  const [linkingRounds, setLinkingRounds] = useState<string[]>([]);
  const [loadingRounds, setLoadingRounds] = useState(false);
  const [newBlockName, setNewBlockName] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fetchBlocks = async () => {
    try {
      const data = await tabletAdminService.getBlocks(tournament.id);
      setBlocks(data.blocks);
    } catch {
      toast({ title: 'Fout', description: 'Blokken konden niet geladen worden.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlocks();
    const interval = setInterval(fetchBlocks, 10000);
    return () => clearInterval(interval);
  }, [tournament.id]);

  const handleCreate = async () => {
    if (!newBlockName.trim()) return;
    setCreating(true);
    try {
      await tabletAdminService.createBlock(tournament.id, newBlockName.trim());
      toast({ title: 'Blok aangemaakt!' });
      setShowCreate(false);
      setNewBlockName('');
      await fetchBlocks();
      onUpdate?.();
    } catch (e: any) {
      toast({ title: 'Fout', description: e.response?.data?.message ?? 'Aanmaken mislukt.', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleLinkGroups = async () => {
    if (!showLinkGroups) return;
    setLinking(true);
    try {
      await tabletAdminService.updateBlock(showLinkGroups.id, { group_ids: linkingGroupIds });
      toast({ title: 'Groepen gekoppeld!' });
      setShowLinkGroups(null);
      await fetchBlocks();
      onUpdate?.();
    } catch {
      toast({ title: 'Fout', description: 'Koppelen mislukt.', variant: 'destructive' });
    } finally {
      setLinking(false);
    }
  };

  const handleOpenLinkKnockout = async (block: Block) => {
    setShowLinkKnockout(block);
    setLoadingRounds(true);
    try {
      const data = await tabletAdminService.getKnockoutRounds(tournament.id);
      setKnockoutRounds(data.rounds);
      // Bouw keys op als "round-bracket_type" vanuit de al gekoppelde rondes
      const linkedKeys = (block.linked_rounds ?? []).map(
        (r: { round: number; bracket_type: string }) => `${r.round}-${r.bracket_type}`
      );
      setLinkingRounds(linkedKeys);
    } catch {
      toast({ title: 'Fout', description: 'Rondes konden niet geladen worden.', variant: 'destructive' });
    } finally {
      setLoadingRounds(false);
    }
  };

  const handleLinkKnockout = async () => {
    if (!showLinkKnockout) return;
    setLinking(true);
    try {
      // Zet string keys "round-bracket_type" terug naar objecten
      const selected = linkingRounds.map(key => {
        const [round, ...bracketParts] = key.split('-');
        return { round: Number(round), bracket_type: bracketParts.join('-') };
      });
      await tabletAdminService.linkKnockoutRounds(showLinkKnockout.id, selected);
      toast({ title: 'Knockout rondes gekoppeld!' });
      setShowLinkKnockout(null);
      await fetchBlocks();
      onUpdate?.();
    } catch {
      toast({ title: 'Fout', description: 'Koppelen mislukt.', variant: 'destructive' });
    } finally {
      setLinking(false);
    }
  };

  const handleResetQr = async (block: Block) => {
    if (!window.confirm(`QR-code van "${block.name}" resetten? De actieve tablet-sessie wordt verbroken.`)) return;
    try {
      await tabletAdminService.resetQr(block.id);
      toast({ title: 'QR-code gereset', description: 'Actieve tablet-sessie is verbroken.' });
      await fetchBlocks();
    } catch {
      toast({ title: 'Fout', description: 'QR-code reset mislukt.', variant: 'destructive' });
    }
  };

  const handleForceDisconnect = async (sessionId: number) => {
    if (!window.confirm('Tablet-sessie forceren verbreken?')) return;
    try {
      await tabletAdminService.forceDisconnect(sessionId);
      toast({ title: 'Sessie verbroken' });
      await fetchBlocks();
    } catch {
      toast({ title: 'Fout', description: 'Sessie verbreken mislukt.', variant: 'destructive' });
    }
  };

  const handleCopyCode = (block: Block) => {
    navigator.clipboard.writeText(block.qr_code);
    setCopiedId(block.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({ title: 'Code gekopieerd!' });
  };

  if (!tournament.tablet_scoring) {
    return (
      <div className="text-center py-12">
        <Shield className="w-10 h-10 text-gray-600 mx-auto mb-3" />
        <p className="text-gray-500 font-medium">Tablet Scoring is niet ingeschakeld voor dit tornooi.</p>
        <p className="text-gray-600 text-sm mt-1">Schakel het in via de Instellingen-tab.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">Tablet Blokken</h3>
          <p className="text-muted-foreground text-sm">
            Koppel tablets aan blokken via QR-code of code.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} size="sm" className="gap-2">
          <Plus className="w-4 h-4" />
          Nieuw blok
        </Button>
      </div>

      {blocks.length === 0 ? (
        <div className="border border-dashed rounded-xl p-8 text-center">
          <QrCode className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Nog geen blokken aangemaakt.</p>
          <p className="text-gray-600 text-sm mt-1 mb-4">Maak blokken aan en koppel ze aan groepen of knockout-rondes.</p>
          <Button onClick={() => setShowCreate(true)} variant="outline" size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            Eerste blok aanmaken
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {blocks.map(block => (
            <BlockCard
              key={block.id}
              block={block}
              onShowQr={() => setShowQr(block)}
              onCopyCode={() => handleCopyCode(block)}
              onResetQr={() => handleResetQr(block)}
              onForceDisconnect={() => block.active_session && handleForceDisconnect(block.active_session.id)}
              onLinkGroups={() => {
                setShowLinkGroups(block);
                setLinkingGroupIds(block.groups.map(g => g.id));
              }}
              onLinkKnockout={() => handleOpenLinkKnockout(block)}
              copied={copiedId === block.id}
              showGroupLink={(tournament.groups ?? []).length > 0}
              showKnockoutLink={true}
            />
          ))}
        </div>
      )}

      {/* Aanmaken dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nieuw blok aanmaken</DialogTitle>
            <DialogDescription>
              Geef het blok een naam en kies het type.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Naam</Label>
              <Input
                value={newBlockName}
                onChange={e => setNewBlockName(e.target.value)}
                placeholder="Bijv. Baan 1, Tablet A..."
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Annuleren</Button>
            <Button onClick={handleCreate} disabled={creating || !newBlockName.trim()}>
              {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Aanmaken
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Groepen koppelen dialog */}
      {showLinkGroups && (
        <Dialog open onOpenChange={() => setShowLinkGroups(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Groepen koppelen — {showLinkGroups.name}</DialogTitle>
              <DialogDescription>
                Selecteer welke groepen via dit blok gescoord worden.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2 max-h-60 overflow-y-auto">
              {(tournament.groups ?? []).length === 0 && (
                <p className="text-muted-foreground text-sm">Geen groepen gevonden. Start eerst de groepsfase.</p>
              )}
              {(tournament.groups ?? []).map(group => {
                const checked = linkingGroupIds.includes(group.id);
                return (
                  <label key={group.id} className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted transition-colors">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setLinkingGroupIds(prev =>
                          checked ? prev.filter(id => id !== group.id) : [...prev, group.id]
                        );
                      }}
                      className="w-4 h-4 rounded"
                    />
                    <span className="font-medium text-sm">{group.name}</span>
                  </label>
                );
              })}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowLinkGroups(null)}>Annuleren</Button>
              <Button onClick={handleLinkGroups} disabled={linking}>
                {linking ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Opslaan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Knockout rondes koppelen dialog */}
      {showLinkKnockout && (
        <Dialog open onOpenChange={() => setShowLinkKnockout(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Knockout koppelen — {showLinkKnockout.name}</DialogTitle>
              <DialogDescription>
                Selecteer welke rondes via dit blok gescoord worden.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2 max-h-60 overflow-y-auto">
              {loadingRounds && (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                </div>
              )}
              {!loadingRounds && knockoutRounds.length === 0 && (
                <p className="text-muted-foreground text-sm">Geen knockout rondes gevonden. Start eerst de knockoutfase.</p>
              )}
              {!loadingRounds && knockoutRounds.map(round => {
                const key = `${round.round}-${round.bracket_type}`;
                const checked = linkingRounds.includes(key);
                return (
                  <label key={key} className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted transition-colors">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setLinkingRounds(prev =>
                          checked ? prev.filter(r => r !== key) : [...prev, key]
                        );
                      }}
                      className="w-4 h-4 rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-sm">{round.label}</span>
                      <span className="text-muted-foreground text-xs ml-2">({round.match_count} wedstrijden)</span>
                    </div>
                  </label>
                );
              })}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowLinkKnockout(null)}>Annuleren</Button>
              <Button onClick={handleLinkKnockout} disabled={linking || loadingRounds}>
                {linking ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Opslaan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* QR-code dialog */}
      {showQr && (
        <QrDialog
          block={showQr}
          onClose={() => setShowQr(null)}
          onCopy={() => handleCopyCode(showQr)}
          onReset={() => { handleResetQr(showQr); setShowQr(null); }}
          copied={copiedId === showQr.id}
        />
      )}
    </div>
  );
}

function BlockCard({
  block, onShowQr, onCopyCode, onResetQr, onForceDisconnect, onLinkGroups, onLinkKnockout, copied, showGroupLink, showKnockoutLink
}: {
  block: Block;
  onShowQr: () => void;
  onCopyCode: () => void;
  onResetQr: () => void;
  onForceDisconnect: () => void;
  onLinkGroups: () => void;
  onLinkKnockout: () => void;
  copied: boolean;
  showGroupLink: boolean;
  showKnockoutLink: boolean;
}) {
  const lastSeen = block.active_session?.last_seen_at
    ? new Date(block.active_session.last_seen_at).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="border rounded-xl p-4 space-y-3 hover:border-foreground/20 transition-colors">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-semibold truncate">{block.name}</h4>
          {block.groups.length > 0 && (
            <p className="text-muted-foreground text-xs mt-0.5 truncate">
              {block.groups.map(g => g.name).join(', ')}
            </p>
          )}
          {block.knockout_count > 0 && (
            <p className="text-muted-foreground text-xs mt-0.5">
              {block.knockout_count} knockout {block.knockout_count === 1 ? 'wedstrijd' : 'wedstrijden'}
            </p>
          )}
        </div>

        {/* Status indicator */}
        <div className="shrink-0 flex items-center gap-1.5">
          {block.has_active_session ? (
            <span className="flex items-center gap-1 text-green-500 text-xs font-medium">
              <Wifi className="w-3.5 h-3.5" />
              Actief
            </span>
          ) : (
            <span className="flex items-center gap-1 text-gray-500 text-xs">
              <WifiOff className="w-3.5 h-3.5" />
              Vrij
            </span>
          )}
        </div>
      </div>

      {/* Active session info */}
      {block.has_active_session && block.active_session && (
        <div className="bg-green-950/30 border border-green-900/50 rounded-lg px-3 py-2 flex items-center justify-between">
          <div>
            <p className="text-green-300 text-xs font-medium">
              {block.active_session.device_name ?? 'Tablet actief'}
            </p>
            {lastSeen && (
              <p className="text-green-600 text-xs">Laatste activiteit: {lastSeen}</p>
            )}
          </div>
          <button
            onClick={onForceDisconnect}
            className="text-red-400 hover:text-red-300 p-1 rounded transition-colors"
            title="Sessie verbreken"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Code display */}
      <div className="bg-muted rounded-lg px-3 py-2 flex items-center justify-between gap-2">
        <code className="text-xs font-mono text-muted-foreground tracking-wider truncate flex-1">
          {block.qr_code}
        </code>
        <button
          onClick={onCopyCode}
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
          title="Code kopiëren"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={onShowQr}>
          <QrCode className="w-4 h-4" />
          QR-code
        </Button>
        {showGroupLink && (
          <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={onLinkGroups}>
            <GalleryHorizontalEnd className="w-4 h-4" />
            Groepen
          </Button>
        )}
        {showKnockoutLink && (
          <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={onLinkKnockout}>
            <GalleryHorizontalEnd className="w-4 h-4" />
            Rondes
          </Button>
        )}
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={onResetQr} title="QR-code resetten">
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

function QrDialog({
  block, onClose, onCopy, onReset, copied
}: {
  block: Block;
  onClose: () => void;
  onCopy: () => void;
  onReset: () => void;
  copied: boolean;
}) {
  // Genereer QR met volledige URL zodat tablet direct verbindt na scannen
  const tabletUrl = `${window.location.origin}/tablet?code=${block.qr_code}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(tabletUrl)}`;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>QR-code — {block.name}</DialogTitle>
          <DialogDescription>
            Laat de tablet-operator deze code scannen of de tekst invoeren.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          <div className="bg-white p-4 rounded-xl">
            <img src={qrUrl} alt={`QR code ${block.qr_code}`} width={200} height={200} className="block" />
          </div>

          <div className="w-full bg-muted rounded-lg px-4 py-3 text-center">
            <p className="text-xs text-muted-foreground mb-1">Code</p>
            <p className="font-mono font-bold text-lg tracking-widest">{block.qr_code}</p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onReset} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Reset QR
          </Button>
          <Button onClick={onCopy} className="gap-2 flex-1">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Gekopieerd!' : 'Code kopiëren'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}