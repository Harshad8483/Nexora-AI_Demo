import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthUser, OrganizationInfo } from '@/types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  organization: OrganizationInfo | null;
  setAuth: (token: string, user: AuthUser, organization: OrganizationInfo | null) => void;
  setOrganization: (organization: OrganizationInfo) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      organization: null,
      setAuth: (token, user, organization) => set({ token, user, organization }),
      setOrganization: (organization) => set({ organization }),
      logout: () => set({ token: null, user: null, organization: null }),
    }),
    { name: 'nexora-auth' }
  )
);
