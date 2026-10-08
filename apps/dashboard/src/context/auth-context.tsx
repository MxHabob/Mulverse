import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  loginUser,
  getCurrentUser,
  acceptInvitation as sdkAcceptInvitation,
  type User,
  type LoginResponse,
} from '@mulverse/sdk';
import { client } from '../lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  acceptInvitation: (token: string, userId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'mulverse_auth_token';
const USER_KEY = 'mulverse_auth_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(USER_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync token to API client headers
  const setAuthHeader = useCallback((sessionToken: string | null) => {
    if (sessionToken) {
      client.setConfig({
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      });
    } else {
      client.setConfig({
        headers: {},
      });
    }
  }, []);

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        setAuthHeader(storedToken);
        try {
          const resp = await getCurrentUser({});
          if (resp.data) {
            setUser(resp.data);
            localStorage.setItem(USER_KEY, JSON.stringify(resp.data));
          }
        } catch {
          console.warn('Session expired or invalid token');
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, [setAuthHeader]);

  const login = async (email: string, password?: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const resp = await loginUser({
        body: {
          email,
          password: password || undefined,
        },
      });

      if (resp.data) {
        const loginData = resp.data as LoginResponse;
        setToken(loginData.session_token);
        setUser(loginData.user);
        localStorage.setItem(TOKEN_KEY, loginData.session_token);
        localStorage.setItem(USER_KEY, JSON.stringify(loginData.user));
        setAuthHeader(loginData.session_token);
        return true;
      } else {
        setError('Invalid credentials or response from server');
        return false;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setError(msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const acceptInvitation = async (tokenStr: string, userId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const resp = await sdkAcceptInvitation({
        body: {
          token: tokenStr,
          user_id: userId,
        },
      });
      return !!resp.data;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to accept invitation';
      setError(msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setAuthHeader(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user || !!token,
        isLoading,
        error,
        login,
        logout,
        acceptInvitation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
