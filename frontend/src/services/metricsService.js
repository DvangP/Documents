import api from './api';

export const metricsService = {
  async getAll() {
    // The widget mainly uses this aggregate endpoint so all metrics share one polling request.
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
};
