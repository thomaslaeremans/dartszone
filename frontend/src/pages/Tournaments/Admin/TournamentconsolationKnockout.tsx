import TournamentKnockout from './TournamentKnockout';

interface TournamentConsolationKnockoutProps {
  tournament: any;
  isOwner?: boolean;
  onUpdate?: () => void;
}

export default function TournamentConsolationKnockout({ tournament, isOwner, onUpdate }: TournamentConsolationKnockoutProps) {
  return (
    <TournamentKnockout 
      tournament={tournament} 
      bracketType="consolation" 
      isOwner={isOwner}
      onUpdate={onUpdate}
    />
  );
}