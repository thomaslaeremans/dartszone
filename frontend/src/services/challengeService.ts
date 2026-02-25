import api from './api';

export const challengeAPI = {
  getAll: async () => {
    const response = await api.get('/challenges');
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/challenges/${id}`);
    return response.data;
  },

  create: async (opponentId: number, startScore: number, bestOf: number) => {
    const response = await api.post('/challenges', {
      opponent_id: opponentId,
      start_score: startScore,
      best_of: bestOf,
    });
    return response.data;
  },

  accept: async (challengeId: number) => {
    const response = await api.post(`/challenges/${challengeId}/accept`);
    return response.data;
  },

  decline: async (challengeId: number) => {
    const response = await api.post(`/challenges/${challengeId}/decline`);
    return response.data;
  },

  throw: async (challengeId: number, score: number) => {
    const response = await api.post(`/challenges/${challengeId}/throw`, { score });
    return response.data;
  },
};