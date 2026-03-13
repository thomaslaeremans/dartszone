import api from './api';

// Types
export interface MatchData {
  settings: {
    players: string[];
    startScore: number;
    bestOf: number;
  };
  winner: string;
  legsWon: number[];
  matchHistory: any[];
  legsHistory: any[][];
  stats: {
    averages: number[];
    first9: number[];
    dartsThrown: number[];
    "180s": number[];
    "140s": number[];
  };
  players: {
    userId: number | null;
    index: number;
  }[];
}

export interface MatchPlayer {
  id: number;
  match_id: number;
  user_id: number | null;
  player_index: number;
  legs_won: number;
  darts_thrown: number;
  score_180s: number;
  score_140s: number;
  average: number;
  first9: number;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: number;
  settings: MatchData['settings'];
  winner: string;
  winner_user_id: number | null;
  legs_won: number[];
  match_history: any[];
  legs_history: any[][];
  stats: MatchData['stats'];
  created_at: string;
  updated_at: string;
  players?: MatchPlayer[];
}

export interface MatchResponse {
  match: Match;
}

// Match API calls
export const matchAPI = {
  save: async (data: MatchData): Promise<MatchResponse> => {
    const response = await api.post<MatchResponse>('/matches', data);
    return response.data;
  },
  
  getUserMatches: async (page = 1, perPage = 10): Promise<{ matches: Match[]; total: number; has_more: boolean }> => {
    const response = await api.get<{ matches: Match[]; total: number; has_more: boolean }>('/matches', {
      params: { page, per_page: perPage },
    });
    return response.data;
  },

   getMatchById: async (id: number): Promise<{ match: Match }> => {
    const response = await api.get<{ match: Match }>(`/matches/${id}`);
    return response.data;
  }
};

// Backwards compatibility
export const SaveMatch = matchAPI.save;

export default matchAPI;