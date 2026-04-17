import api from './api';

export const todosService = {
  async getAll() {
    const response = await api.get('/todos');
    return response.data;
  },

  async getOne(id) {
    const response = await api.get(`/todos/${id}`);
    return response.data;
  },

  async create(title, description, priority, due_date) {
    const response = await api.post('/todos', { title, description, priority, due_date });
    return response.data;
  },

  async update(id, data) {
    // Todos support partial updates, so callers can send only the fields they changed.
    const response = await api.put(`/todos/${id}`, data);
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/todos/${id}`);
    return response.data;
  },
};
