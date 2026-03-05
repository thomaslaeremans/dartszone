import api from './api';

export const lobbyAPI = {
  getAll: async () => {
    const response = await api.get('/lobbies');
    return response.data;
  },

  getMyLobby: async () => {
    const response = await api.get('/lobbies/my');
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/lobbies/${id}`);
    return response.data;
  },

  create: async (startScore: number, bestOf: number) => {
    const response = await api.post('/lobbies', {
      start_score: startScore,
      best_of: bestOf,
    });
    return response.data;
  },

  join: async (lobbyId: number) => {
    const response = await api.post(`/lobbies/${lobbyId}/join`);
    return response.data;
  },

  accept: async (lobbyId: number) => {
    const response = await api.post(`/lobbies/${lobbyId}/accept`);
    return response.data;
  },

  decline: async (lobbyId: number) => {
    const response = await api.post(`/lobbies/${lobbyId}/decline`);
    return response.data;
  },

  cancel: async (lobbyId: number) => {
    const response = await api.post(`/lobbies/${lobbyId}/cancel`);
    return response.data;
  },

  throw: async (lobbyId: number, score: number) => {
    const response = await api.post(`/lobbies/${lobbyId}/throw`, { score });
    return response.data;
  },
};
