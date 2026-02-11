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
};