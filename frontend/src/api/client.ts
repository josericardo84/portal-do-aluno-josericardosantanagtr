import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (email: string, password: string, name: string) => {
    const response = await api.post('/auth/register', { email, password, name });
    return response.data;
  },
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Canvas API
export const canvasAPI = {
  get: async () => {
    const response = await api.get('/canvas');
    return response.data;
  },
  update: async (data: any) => {
    const response = await api.put('/canvas', data);
    return response.data;
  },
};

// Songs API
export const songsAPI = {
  getAll: async () => {
    const response = await api.get('/songs');
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/songs', data);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.put(`/songs/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/songs/${id}`);
    return response.data;
  },
};

// Sessions API
export const sessionsAPI = {
  getAll: async () => {
    const response = await api.get('/sessions');
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/sessions', data);
    return response.data;
  },
  getStats: async () => {
    const response = await api.get('/sessions/stats');
    return response.data;
  },
};

// AI API
export const aiAPI = {
  getAdvice: async (message: string, context?: any) => {
    const response = await api.post('/ai/advice', { message, context });
    return response.data;
  },
};
