import axios, { AxiosInstance } from 'axios';

const API_URL = import.meta.env.VITE_API_URL 
  ? `${import.meta.env.VITE_API_URL}/api` 
  : 'http://localhost:8000/api';

// Types
export interface UserProfile {
  country: string | null;
  dart_type: string | null;
  team: string | null;
  dartbond: string | null;
  division: string | null;
}

export interface UserStats {
  total_games: number;
  win_percentage: number;
  total_180s: number;
  highest_checkout: number;
  average_score: number;
  total_darts_thrown: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  email_verified_at?: string;
  created_at: string;
  updated_at: string;
  stats?: UserStats; // ✅ Correct
  profile?: UserProfile;
  discriminator?: string; // ✅ Toegevoegd voor Discord discriminator
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
  token_type: string;
}

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Add token to requests automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log('🔴 API Error:', {
      status: error.response?.status,
      url: error.config?.url,
      data: error.response?.data
    });
    
    if (error.response?.status === 401) {
      console.log('🔴 401 Unauthorized - Clearing localStorage and redirecting');
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/register', data);
    return response.data;
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/login', data);
    return response.data;
  },

  logout: async (): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/logout');
    return response.data;
  },

  getUser: async (): Promise<User> => {
    const response = await api.get<User>('/user'); // ✅ AANGEPAST: Direct User, niet UserResponse
    return response.data;
  },
};

export default api;