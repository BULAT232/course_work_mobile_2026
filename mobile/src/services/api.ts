import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  User,
  BloodLossParameters,
  Calculation,
  Statistics,
} from '../types';

// Production URL - replace YOUR_APP_NAME with your actual Render app name
const PRODUCTION_URL = 'https://bloodloss-api.onrender.com/api';
const DEV_URL = 'http://localhost:8000/api';

// Use production URL always (Render deployment)
export const API_URL = PRODUCTION_URL;

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds timeout for slow cold starts on Render free tier
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: async (data: RegisterData): Promise<User> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Calculator API
export const calculatorAPI = {
  calculate: async (parameters: BloodLossParameters): Promise<Calculation> => {
    const response = await api.post('/calculations', { parameters });
    return response.data;
  },

  getHistory: async (skip = 0, limit = 100): Promise<{ calculations: Calculation[]; total: number }> => {
    const response = await api.get('/calculations', {
      params: { skip, limit },
    });
    return response.data;
  },

  getCalculation: async (id: string): Promise<Calculation> => {
    const response = await api.get(`/calculations/${id}`);
    return response.data;
  },

  deleteCalculation: async (id: string): Promise<void> => {
    await api.delete(`/calculations/${id}`);
  },

  getStatistics: async (): Promise<Statistics> => {
    const response = await api.get('/calculations/statistics');
    return response.data;
  },
};

export default api;
