import { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { challengeAPI } from '@/services/challengeService';
import { useAuth } from './AuthContext';

interface Challenge {
  id: number;
  challenger_id: number;
  opponent_id: number;
  challenger: {
    id: number;
    name: string;
    avatar?: string;
  };
  start_score: number;
  best_of: number;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  created_at: string;
}

interface ChallengeResponse {
  challenges: Challenge[];
}

interface ChallengeContextType {
  challenges: Challenge[];
  fetchChallenges: () => Promise<void>;
  acceptChallenge: (id: number) => Promise<void>;
  declineChallenge: (id: number) => Promise<void>;
  pendingCount: number;
  showNotification: boolean;
  setShowNotification: (show: boolean) => void;
}

const ChallengeContext = createContext<ChallengeContextType | undefined>(undefined);

export function ChallengeProvider({ children }: { children: ReactNode }) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  const { user } = useAuth();

  const previousChallengesRef = useRef<Challenge[]>([]);

  const fetchChallenges = async () => {
  try {
    const data: ChallengeResponse = await challengeAPI.getAll();
    const newChallenges: Challenge[] = data.challenges || [];

    const newPending = newChallenges.filter(c => c.status === 'pending');
    const oldPending = previousChallengesRef.current.filter(c => c.status === 'pending');

    newChallenges.forEach(challenge => {
      const prev = previousChallengesRef.current.find(c => c.id === challenge.id);

      if (prev?.status === 'pending' && challenge.status === 'accepted') {
        window.location.href = `/challenge/${challenge.id}`;
      }
      
      // ✅ Close modal if challenge was declined
      if (prev?.status === 'pending' && challenge.status === 'declined') {
        setShowNotification(false);
      }
    });

    if (newPending.length > oldPending.length) {
      setShowNotification(true);
    }

    previousChallengesRef.current = newChallenges;
    setChallenges(newChallenges);

  } catch (error) {
    console.error('Error fetching challenges:', error);
  }
};

  const acceptChallenge = async (id: number) => {
    try {
      await challengeAPI.accept(id);
      await fetchChallenges();
    } catch (error) {
      console.error('Error accepting challenge:', error);
      throw error;
    }
  };

  const declineChallenge = async (id: number) => {
    try {
      await challengeAPI.decline(id);
      await fetchChallenges();
    } catch (error) {
      console.error('Error declining challenge:', error);
      throw error;
    }
  };

  useEffect(() => {
  if (!user) return;

  let cancelled = false;

  const init = async () => {
    if (cancelled) return;
    try {
      const data: ChallengeResponse = await challengeAPI.getAll();
      const initialChallenges: Challenge[] = data.challenges || [];
      previousChallengesRef.current = initialChallenges;
      setChallenges(initialChallenges);
      if (initialChallenges.some(c => c.status === 'pending')) {
        setShowNotification(true);
      }
    } catch (error) {
      console.error('Error initializing challenges:', error);
    }
  };

  init();

  const interval = setInterval(() => {
    if (!cancelled) fetchChallenges();
  }, 5000);

  return () => {
    cancelled = true;        // ✅ stopt lopende async calls
    clearInterval(interval); // ✅ stopt de polling
    setChallenges([]);        // ✅ reset state bij uitloggen
    setShowNotification(false);
    previousChallengesRef.current = [];
  };
}, [user]); // ✅ herstart bij login, stopt bij logout

  const pendingCount = challenges.filter(c => c.status === 'pending').length;

  return (
    <ChallengeContext.Provider
      value={{
        challenges,
        fetchChallenges,
        acceptChallenge,
        declineChallenge,
        pendingCount,
        showNotification,
        setShowNotification,
      }}
    >
      {children}
    </ChallengeContext.Provider>
  );
}

export function useChallenges() {
  const context = useContext(ChallengeContext);
  if (!context) {
    throw new Error('useChallenges must be used within ChallengeProvider');
  }
  return context;
}