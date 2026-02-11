import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, User } from '@/services/api';
import axios from 'axios';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerUser: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: User) => void;
  refreshUser: () => Promise<void>; // ← ADDED
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user on refresh
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');

      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

        try {
          const response = await authAPI.getUser(); // backend returns the user directly
          setUser(response);
        } catch {
          localStorage.removeItem('token');
          setUser(null);
        }
      }

      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authAPI.login({ email, password });

    localStorage.setItem('token', response.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${response.token}`;

    setUser(response.user);
  };

  const registerUser = async (name: string, email: string, password: string) => {
    const response = await authAPI.register({
      name,
      email,
      password,
      password_confirmation: password,
    });

    localStorage.setItem('token', response.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${response.token}`;

    setUser(response.user);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {}

    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  // ← NEW FUNCTION: Refresh user data from backend
  const refreshUser = async () => {
    try {
      const response = await authAPI.getUser();
      setUser(response);
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        registerUser,
        logout,
        updateUser,
        refreshUser, // ← ADDED
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}