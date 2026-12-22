import React, { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';

export type StaffRole = 'agent' | 'l2_manager' | 'l1_manager' | 'executive';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refetchUser: () => Promise<void>;
  setUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleHomePath(role: StaffRole): string {
  switch (role) {
    case 'agent':
      return '/agent';
    case 'l2_manager':
      return '/l2';
    case 'l1_manager':
      return '/l1';
    case 'executive':
      return '/executive';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        return res.user;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const logout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' });
    queryClient.setQueryData(['auth', 'me'], null);
    queryClient.clear();
  };

  const refetchUser = async () => {
    await refetch();
  };

  const setUser = (user: AuthUser) => {
    queryClient.setQueryData(['auth', 'me'], user);
  };

  return (
    <AuthContext.Provider value={{ user: data ?? null, isLoading, refetchUser, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
