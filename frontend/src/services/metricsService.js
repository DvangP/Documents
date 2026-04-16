import api from './api';

export const metricsService = {
  async getAll() {
    const response = await api.get('/metrics');
    return response.data;
  },

  async getCPU() {
    const response = await api.get('/metrics/cpu');
    return response.data;
  },

  async getMemory() {
    const response = await api.get('/metrics/memory');
    return response.data;
  },

  async getDisk() {
    const response = await api.get('/metrics/disk');
    return response.data;
  },

  async getNetwork() {
    const response = await api.get('/metrics/network');
    return response.data;
  },
};
