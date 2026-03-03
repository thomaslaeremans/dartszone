import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, X, Check, Clock, Loader2 } from "lucide-react";
import { useChallenges } from "@/context/ChallengeContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Progress } from "@/components/ui/progress";

interface ChallengeNotificationsProps {
  open: boolean;
  onClose: () => void;
}

export default function ChallengeNotifications({ open, onClose }: ChallengeNotificationsProps) {
  const { challenges, acceptChallenge, declineChallenge } = useChallenges();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [timers, setTimers] = useState<Record<number, number>>({});

  // ✅ Split challenges: received vs sent
  const receivedChallenges = challenges.filter(c =>
    c.status === 'pending' && c.opponent_id === user?.id
  );

  const sentChallenges = challenges.filter(c =>
    c.status === 'pending' && c.challenger_id === user?.id
  );

  // Initialize timers for new challenges
  useEffect(() => {
    const newTimers: Record<number, number> = {};

    receivedChallenges.forEach(challenge => {
      if (!(challenge.id in timers)) {
        const createdAt = new Date(challenge.created_at).getTime();
        const now = Date.now();
        const elapsed = (now - createdAt) / 1000;
        const remaining = Math.max(0, 30 - elapsed);
        newTimers[challenge.id] = Math.floor(remaining);
      }
    });

    if (Object.keys(newTimers).length > 0) {
      setTimers(prev => ({ ...prev, ...newTimers }));
    }
  }, [receivedChallenges.length]);

  // Countdown timer
  useEffect(() => {
    if (!open) return;

    const interval = setInterval(() => {
      setTimers(prev => {
        const updated = { ...prev };
        let hasChanges = false;

        Object.keys(updated).forEach(id => {
          const numId = Number(id);
          if (updated[numId] > 0) {
            updated[numId]--;
            hasChanges = true;
          } else if (updated[numId] === 0) {
            handleAutoDecline(numId);
            delete updated[numId];
            hasChanges = true;
          }
        });

        return hasChanges ? updated : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [open]);

  const handleAutoDecline = async (id: number) => {
    try {
      await declineChallenge(id);
      toast({
        title: "Uitdaging verlopen",
        description: "De uitdaging is automatisch geweigerd na 30 seconden.",
        variant: "destructive",
      });

      const remaining = receivedChallenges.filter(c => c.id !== id);
      if (remaining.length === 0 && sentChallenges.length === 0) {
        onClose();
      }
    } catch (error) {
      console.error('Error auto-declining:', error);
    }
  };

  const handleAccept = async (id: number) => {
    try {
      await acceptChallenge(id);
      toast({
        title: "Uitdaging geaccepteerd!",
        description: "Je wordt naar het dartboard gebracht...",
      });
      onClose();
      navigate(`/challenge/${id}`);
    } catch (error: any) {
      toast({
        title: "Fout bij accepteren",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  const handleDecline = async (id: number) => {
    try {
      await declineChallenge(id);
      toast({
        title: "Uitdaging geweigerd",
      });

      const remaining = receivedChallenges.filter(c => c.id !== id);
      if (remaining.length === 0 && sentChallenges.length === 0) {
        onClose();
      }
    } catch (error: any) {
      toast({
        title: "Fout bij weigeren",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  const totalChallenges = receivedChallenges.length + sentChallenges.length;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            Uitdagingen ({totalChallenges})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {totalChallenges === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Trophy className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Geen nieuwe uitdagingen</p>
            </div>
          ) : (
            <>
              {/* RECEIVED CHALLENGES */}
              {receivedChallenges.map((challenge) => {
                const timeLeft = timers[challenge.id] || 0;
                const progress = (timeLeft / 30) * 100;

                return (
                  <div key={challenge.id} className="space-y-3">
                    <div className="p-4 border rounded-lg space-y-3">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={`${import.meta.env.VITE_API_URL}/storage/${challenge.challenger.avatar}`} />
                          <AvatarFallback>{challenge.challenger.name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">{challenge.challenger.name}</p>
                          <p className="text-sm text-muted-foreground">
                            daagt je uit voor een game!
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 text-sm text-muted-foreground">
                        <span>Startscore: {challenge.start_score}</span>
                        <span>•</span>
                        <span>Best of {challenge.best_of}</span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            Verloopt over
                          </span>
                          <span className={`font-mono font-bold ${timeLeft <= 10 ? 'text-destructive' : 'text-foreground'}`}>
                            {timeLeft}s
                          </span>
                        </div>
                        <Progress
                          value={progress}
                          className={`h-2 ${timeLeft <= 10 ? '[&>div]:bg-destructive' : ''}`}
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => handleAccept(challenge.id)}
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Accepteren
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleDecline(challenge.id)}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Weigeren
                      </Button>
                    </div>
                  </div>
                );
              })}

              {/* SENT CHALLENGES - Waiting for response */}
              {sentChallenges.map((challenge) => {
                const createdAt = new Date(challenge.created_at).getTime();
                const now = Date.now();
                const elapsed = Math.floor((now - createdAt) / 1000);
                const timeLeft = Math.max(0, 30 - elapsed);
                const progress = (timeLeft / 30) * 100;

                return (
                  <div key={challenge.id} className="p-4 border rounded-lg space-y-3 bg-blue-50 dark:bg-blue-950/20">
                    <div className="flex items-center gap-3">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                      <div className="flex-1">
                        <p className="font-medium">Wachten op {challenge.challenger.name === user?.name ? 'opponent' : challenge.challenger.name}...</p>
                        <p className="text-sm text-muted-foreground">
                          Uitdaging verstuurd
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 text-sm text-muted-foreground">
                      <span>Startscore: {challenge.start_score}</span>
                      <span>•</span>
                      <span>Best of {challenge.best_of}</span>
                    </div>

                    {/* ✅ ADD PROGRESS BAR */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          Verloopt over
                        </span>
                        <span className={`font-mono font-bold ${timeLeft <= 10 ? 'text-destructive' : 'text-foreground'}`}>
                          {timeLeft}s
                        </span>
                      </div>
                      <Progress
                        value={progress}
                        className={`h-2 ${timeLeft <= 10 ? '[&>div]:bg-destructive' : '[&>div]:bg-blue-500'}`}
                      />
                    </div>
                  </div>

                );
              })}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}