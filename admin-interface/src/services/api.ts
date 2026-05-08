import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const storeId = localStorage.getItem('storeId');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (storeId) config.headers['X-Store-Id'] = storeId;
  return config;
});

export const auth = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
};

export const sales = {
  getStats: (period: string) => api.get(`/sales/stats/dashboard?period=${period}`),
};

export const suppliers = {
  getAll: () => api.get('/suppliers'),
  create: (data: any) => api.post('/suppliers', data),
};

export const purchaseOrders = {
  getAll: () => api.get('/purchase-orders'),
  create: (data: any) => api.post('/purchase-orders', data),
};