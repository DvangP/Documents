import api from './api';

export const notesService = {
  async getAll() {
    const response = await api.get('/notes');
    return response.data;
  },

  async getOne(id) {
    const response = await api.get(`/notes/${id}`);
    return response.data;
  },

  async create(title, content) {
    const response = await api.post('/notes', { title, content });
    return response.data;
  },

  async update(id, title, content) {
    const response = await api.put(`/notes/${id}`, { title, content });
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/notes/${id}`);
    return response.data;
  },
};
