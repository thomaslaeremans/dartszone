import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import TournamentDetailAdmin from '@/pages/Tournaments/Admin/DetailAdmin';
import TournamentDetailVisitor from '@/pages/Tournaments/Visitor/DetailVisitor';

export default function TournamentDetail() {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<any>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTournament() {
      try {
        const data = await tournamentAPI.getById(Number(id));
        setTournament(data.tournament);
        setIsOwner(data.isOwner);
      } catch (error) {
        console.error('Failed to fetch tournament:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchTournament();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Laden...</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Toernooi niet gevonden</p>
      </div>
    );
  }

  // Toon admin of visitor view
  return isOwner ? (
    <TournamentDetailAdmin tournament={tournament} />
  ) : (
    <TournamentDetailVisitor tournament={tournament} />
  );
}