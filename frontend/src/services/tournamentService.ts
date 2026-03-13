import api from './api';

export interface TournamentData {
  name: string;
  description: string;
  tournament_type: string;
  gender: string;
  start_date: string;
  start_time: string;
  max_players: number;
  has_group_stage: boolean;
  has_consolation_knockout: boolean;
  allow_online_registration: boolean;
  registration_deadline_date: string;
  registration_deadline_time: string;
  registration_fee: number | null;
  tablet_scoring: boolean;
  money_in_out: boolean;
  street: string;
  house_number: string;
  bus_number: string;
  postal_code: string;
  city: string;
  country: string;
}

export const tournamentAPI = {
  create: async (data: TournamentData) => {
    const response = await api.post('/tournaments', data);
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/tournaments');
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/tournaments/${id}`);
    return response.data;
  },

  update: async (id: number, data: any) => {
    const response = await api.put(`/tournaments/${id}`, data);
    return response.data;
  },

  addParticipant: async (tournamentId: number, data: { user_id?: number | null; name: string }) => {
    const response = await api.post(`/tournaments/${tournamentId}/participants`, data);
    return response.data;
  },

  removeParticipant: async (tournamentId: number, participantId: number) => {
    const response = await api.delete(`/tournaments/${tournamentId}/participants/${participantId}`);
    return response.data;
  },

  saveGroups: async (tournamentId: number, data: { groups: any[]; settings: any }) => {
    const response = await api.post(`/tournaments/${tournamentId}/groups`, data);
    return response.data;
  },

  generateGroupMatches: async (tournamentId: number) => {
    const response = await api.post(`/tournaments/${tournamentId}/generate-matches`);
    return response.data;
  },

  startGroupStage: async (tournamentId: number) => {
    const response = await api.post(`/tournaments/${tournamentId}/start-group-stage`);
    return response.data;
  },

  startKnockout: async (tournamentId: number, settings: {
    knockout_legs: number;
    knockout_final_legs: number;
    consolation_legs?: number;
    consolation_final_legs?: number;
    start_score: number;
  }) => {
    const response = await api.post(`/tournaments/${tournamentId}/start-knockout`, settings);
    return response.data;
  },

  updateMatchScore: async (
    tournamentId: number,
    matchId: number,
    player1Legs: number,
    player2Legs: number,
    matchType: 'group' | 'knockout' = 'group'
  ) => {
    const response = await api.put(`/tournaments/${tournamentId}/matches/${matchId}/score`, {
      player1_legs_won: player1Legs,
      player2_legs_won: player2Legs,
      match_type: matchType,
    });
    return response.data;
  },

  endGroupStage: async (tournamentId: number) => {
    const response = await api.post(`/tournaments/${tournamentId}/end-group-stage`);
    return response.data;
  },

  getMatchDetail: async (tournamentId: number, matchId: number) => {
    const response = await api.get(`/tournaments/${tournamentId}/matches/${matchId}`);
    return response.data;
  },

  getTournamentResults: async (tournamentId: number) => {
    const response = await api.get(`/tournaments/${tournamentId}/results`);
    return response.data;
  },

  updateKnockoutRound: async (
    tournamentId: number,
    round: number,
    legs: number,
    bracketType: 'main' | 'consolation' = 'main'
  ) => {
    const response = await api.put(`/tournaments/${tournamentId}/knockout-round/${round}`, {
      legs,
      bracket_type: bracketType,
    });
    return response.data;
  },

  assignMatchBlock: async (tournamentId: number, matchId: number, blockId: number | null) => {
    const response = await api.patch(`/tournaments/${tournamentId}/matches/${matchId}/block`, {
      block_id: blockId,
    });
    return response.data;
  },

  assignGroupMatchBlock: async (tournamentId: number, matchId: number, blockId: number | null) => {
    const response = await api.patch(`/tournaments/${tournamentId}/group-matches/${matchId}/block`, {
      block_id: blockId,
    });
    return response.data;
  },
};