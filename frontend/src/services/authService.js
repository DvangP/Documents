import api from './api';

export const authService = {
  async getSettings() {
    const response = await api.get('/auth/settings');
    return response.data;
  },

  async register(username, password) {
    const response = await api.post('/auth/register', { username, password });
    return response.data;
  },

  async login(username, password) {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
  },

  async verifyToken() {
    try {
      // The backend returns the decoded user payload when the cookie/token is still valid.
      const response = await api.post('/auth/verify');
      return response.data.valid ? response.data.user : null;
    } catch (error) {
      // Treat verification failures as "not logged in" instead of surfacing noisy startup errors.
      return null;
    }
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};
