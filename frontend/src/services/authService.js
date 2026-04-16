import api from './api';

export const authService = {
  async register(username, password) {
    const response = await api.post('/auth/register', { username, password });
    return response.data;
  },

  async login(username, password) {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
  },

  async verifyToken(token) {
    try {
      const response = await api.post('/auth/verify', {}, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data.valid ? response.data.user : null;
    } catch (error) {
      return null;
    }
  },
};
