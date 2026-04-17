import api from './api';

export const calendarService = {
  async getAll() {
    const response = await api.get('/calendar');
    return response.data;
  },

  async getRange(startDate, endDate) {
    // The calendar widget uses a date-bounded query to keep month navigation lightweight.
    const response = await api.get(`/calendar/range/${startDate}/${endDate}`);
    return response.data;
  },

  async getOne(id) {
    const response = await api.get(`/calendar/${id}`);
    return response.data;
  },

  async create(title, description, date, time, duration_minutes) {
    const response = await api.post('/calendar', {
      title,
      description,
      date,
      time,
      duration_minutes,
    });
    return response.data;
  },

  async update(id, data) {
    const response = await api.put(`/calendar/${id}`, data);
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/calendar/${id}`);
    return response.data;
  },
};
