import api from './api';

export const friendAPI = {
  // Get all friends
  getAll: async () => {
    const response = await api.get('/friends');
    return response.data;
  },

  // Search users
  searchUsers: async (query: string) => {
    const response = await api.get(`/users/search?query=${query}`);
    return response.data;
  },

  // Add friend
  add: async (friendId: number) => {
    const response = await api.post('/friends/add', { friend_id: friendId });
    return response.data;
  },

  // Accept friend request
  accept: async (friendId: number) => {
    const response = await api.post(`/friends/${friendId}/accept`);
    return response.data;
  },

  // Remove friend
  remove: async (friendId: number) => {
    const response = await api.delete(`/friends/${friendId}`);
    return response.data;
  },
};