import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add email header to all requests
api.interceptors.request.use((config) => {
  const email = localStorage.getItem('userEmail');
  if (email) {
    config.headers['x-user-email'] = email;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (email) => api.post('/api/auth/login', { email }),
};

// Forms API
export const formsAPI = {
  getAll: () => api.get('/api/forms'),
  getOne: (id) => api.get(`/api/forms/${id}`),
  create: (data) => api.post('/api/forms', data),
  update: (id, data) => api.put(`/api/forms/${id}`, data),
  delete: (id) => api.delete(`/api/forms/${id}`),
  togglePublish: (id) => api.post(`/api/forms/${id}/publish`),
  getSubmissions: (id, params) => api.get(`/api/forms/${id}/submissions`, { params }),
  exportCSV: (id) => api.get(`/api/forms/${id}/export`, { responseType: 'blob' }),
};

// Public API
export const publicAPI = {
  getForm: (slug) => api.get(`/api/public/forms/${slug}`),
  submitForm: (slug, data) => api.post(`/api/public/forms/${slug}/submit`, { data }),
};

export default api;
