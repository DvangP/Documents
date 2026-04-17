import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  // Send cookies with every request so the browser session works across the API surface.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
