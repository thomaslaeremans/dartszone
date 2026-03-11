import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : 'http://localhost:8000/api';

// Tablet-specifieke axios instance met eigen token
const tabletApi = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

tabletApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('tablet_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

tabletApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('tablet_token');
      localStorage.removeItem('tablet_block_id');
      localStorage.removeItem('tablet_tournament_id');
      localStorage.removeItem('tablet_block_name');
      window.location.href = '/tablet';
    }
    return Promise.reject(error);
  }
);

export interface TabletMatch {
  id: number;
  match_type: 'group' | 'knockout';
  group_name: string;
  status: 'scheduled' | 'in_progress' | 'completed';
  player1: { id: number; name: string } | null;
  player2: { id: number; name: string } | null;
  winner: { id: number; name: string } | null;
  player1_legs_won: number;
  player2_legs_won: number;
  player1_average: number | null;
  player2_average: number | null;
  legs: number;
  start_score: number;
  match_number: number;
}

export interface BlockData {
  block: { id: number; name: string; type: string };
  tournament: { id: number; name: string };
  matches: TabletMatch[];
  session_expires: string;
}

export const tabletService = {
  connect: async (qrCode: string, deviceName?: string) => {
    const response = await tabletApi.post('/tablet/connect', {
      qr_code: qrCode,
      device_name: deviceName ?? null,
    });
    return response.data;
  },

  getBlock: async (): Promise<BlockData> => {
    const response = await tabletApi.get('/tablet/block');
    return response.data;
  },

  startMatch: (matchId: number, matchType: 'group' | 'knockout') =>
    tabletApi.post(`/tablet/matches/${matchId}/start`, { match_type: matchType }).then(r => r.data),

  updateScore: async (
    matchId: number,
    player1Legs: number,
    player2Legs: number,
    matchType: 'group' | 'knockout',
    player1Average?: number,
    player2Average?: number,
    matchData?: { history: any[]; legs_history: any[][]; checkout_darts: number },
  ) => {
    const response = await tabletApi.post(`/tablet/matches/${matchId}/score`, {
      player1_legs_won: player1Legs,
      player2_legs_won: player2Legs,
      match_type: matchType,
      player1_average: player1Average ?? null,
      player2_average: player2Average ?? null,
      match_data: matchData ?? null,
    });
    return response.data;
  },

  getTournamentAverages: async (): Promise<Record<number, number>> => {
    const response = await tabletApi.get('/tablet/tournament-averages');
    return response.data.averages;
  },

  heartbeat: async () => {
    const response = await tabletApi.post('/tablet/heartbeat');
    return response.data;
  },

  disconnect: async () => {
    const response = await tabletApi.delete('/tablet/disconnect');
    return response.data;
  },
};

// Admin tablet service (gebruikt de gewone api)
import api from './api';

export const tabletAdminService = {
  getBlocks: async (tournamentId: number) => {
    const response = await api.get(`/tournaments/${tournamentId}/blocks`);
    return response.data;
  },

  createBlock: async (tournamentId: number, name: string) => {
    const response = await api.post(`/tournaments/${tournamentId}/blocks`, { name });
    return response.data;
  },

  linkGroupToBlock: async (groupId: number, blockId: number | null) => {
    const response = await api.post(`/tournament-groups/${groupId}/link-block`, { block_id: blockId });
    return response.data;
  },

  updateBlock: async (blockId: number, data: Partial<{ name: string; type: string; is_active: boolean; group_ids: number[] }>) => {
    const response = await api.put(`/blocks/${blockId}`, data);
    return response.data;
  },

  resetQr: async (blockId: number) => {
    const response = await api.post(`/blocks/${blockId}/reset-qr`);
    return response.data;
  },

  forceDisconnect: async (sessionId: number) => {
    const response = await api.delete(`/tablet-sessions/${sessionId}`);
    return response.data;
  },

  getKnockoutRounds: async (tournamentId: number) => {
    const response = await api.get(`/tournaments/${tournamentId}/knockout-rounds`);
    return response.data;
  },

  linkKnockoutRounds: async (blockId: number, rounds: { round: number; bracket_type: string }[]) => {
    const response = await api.post(`/blocks/${blockId}/link-knockout-rounds`, { rounds });
    return response.data;
  },
};