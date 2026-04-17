import api from './api';

export const projectsService = {
  async getAll() {
    const response = await api.get('/projects');
    return response.data;
  },

  async getOne(id) {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  async create(project) {
    const response = await api.post('/projects', project);
    return response.data;
  },

  async update(id, project) {
    const response = await api.put(`/projects/${id}`, project);
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/projects/${id}`);
    return response.data;
  },

  async getWeeklySummary() {
    const response = await api.get('/projects/summary/weekly');
    return response.data;
  },
};
