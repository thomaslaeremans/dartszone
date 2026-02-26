import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { challengeAPI } from "@/services/challengeService";
import { useToast } from "@/hooks/use-toast";
import { useChallenges } from "@/context/ChallengeContext";

interface ChallengeModalProps {
  open: boolean;
  onClose: () => void;
  opponent: {
    id: number;
    name: string;
  };
}

export default function ChallengeModal({ open, onClose, opponent }: ChallengeModalProps) {
  const { toast } = useToast();
  const { fetchChallenges, setShowNotification } = useChallenges();
  const [startScore, setStartScore] = useState("501");
  const [customStartScore, setCustomStartScore] = useState("");
  const [bestOf, setBestOf] = useState("3");
  const [customBestOf, setCustomBestOf] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChallenge = async () => {
    const finalStartScore = startScore === "custom" ? Number(customStartScore) : Number(startScore);
    const finalBestOf = bestOf === "custom" ? Number(customBestOf) : Number(bestOf);

    if (finalStartScore < 101) {
      toast({
        title: "Ongeldige startscore",
        description: "Startscore moet minimaal 101 zijn",
        variant: "destructive",
      });
      return;
    }

    if (finalBestOf < 1) {
      toast({
        title: "Ongeldige best of",
        description: "Best of moet minimaal 1 zijn",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await challengeAPI.create(opponent.id, finalStartScore, finalBestOf);
      toast({
        title: "Uitdaging verstuurd!",
        description: `${opponent.name} heeft je uitdaging ontvangen.`,
      });
      
      // ✅ Fetch challenges immediately and open notification modal
      await fetchChallenges();
      setShowNotification(true);
      
      onClose();
    } catch (error: any) {
      toast({
        title: "Fout bij uitdagen",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Daag {opponent.name} uit</DialogTitle>
          <DialogDescription>
            Kies de instellingen voor jullie wedstrijd
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Startscore */}
          <div className="space-y-2">
            <Label>Startscore</Label>
            <Select value={startScore} onValueChange={setStartScore}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="301">301</SelectItem>
                <SelectItem value="501">501</SelectItem>
                <SelectItem value="701">701</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>

            {startScore === "custom" && (
              <Input
                type="number"
                placeholder="Bijv. 450"
                value={customStartScore}
                onChange={(e) => setCustomStartScore(e.target.value)}
              />
            )}
          </div>

          {/* Best of */}
          <div className="space-y-2">
            <Label>Best of</Label>
            <Select value={bestOf} onValueChange={setBestOf}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">Best of 3</SelectItem>
                <SelectItem value="5">Best of 5</SelectItem>
                <SelectItem value="7">Best of 7</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>

            {bestOf === "custom" && (
              <Input
                type="number"
                placeholder="Bijv. 9"
                value={customBestOf}
                onChange={(e) => setCustomBestOf(e.target.value)}
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuleren
          </Button>
          <Button onClick={handleChallenge} disabled={isSubmitting}>
            {isSubmitting ? "Uitdagen..." : "Uitdagen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}