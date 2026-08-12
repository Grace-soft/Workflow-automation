import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Organization, UserRole, PermissionAction } from '../types';

interface AuthContextType {
  user: User | null;
  organization: Organization | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (userDetails: any, orgDetails: any, initialSetup: any) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchDemoUser: (userId: string) => Promise<void>;
  hasPermission: (module: 'tasks' | 'workflows' | 'approvals' | 'users' | 'reports' | 'settings', action: PermissionAction) => boolean;
  reloadSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('gfx_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchSession = async (authToken?: string, customUserId?: string) => {
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      if (user?.organizationId) headers['x-organization-id'] = user.organizationId;
      if (customUserId) headers['x-user-id'] = customUserId;

      const res = await fetch('/api/auth/me', { headers });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setOrganization(data.organization);
      } else {
        localStorage.removeItem('gfx_token');
        setToken(null);
        setUser(null);
      }
    } catch (e) {
      console.error('Session verify failed', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession(token || undefined);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed.' };
      }

      localStorage.setItem('gfx_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setOrganization(data.organization);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: 'Network error during login.' };
    }
  };

  const register = async (userDetails: any, orgDetails: any, initialSetup: any) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userDetails, orgDetails, initialSetup }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed.' };
      }

      localStorage.setItem('gfx_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setOrganization(data.organization);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: 'Network error during registration.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('gfx_token');
    setToken(null);
    setUser(null);
    setOrganization(null);
  };

  const switchDemoUser = async (userId: string) => {
    setIsLoading(true);
    await fetchSession(token || undefined, userId);
  };

  const reloadSession = async () => {
    await fetchSession(token || undefined);
  };

  const hasPermission = (
    module: 'tasks' | 'workflows' | 'approvals' | 'users' | 'reports' | 'settings',
    action: PermissionAction
  ): boolean => {
    if (!user) return false;
    const role = user.role;

    if (role === 'Super Admin' || role === 'Organization Admin') return true;

    if (role === 'Viewer') {
      return action === 'View';
    }

    if (role === 'Manager') {
      if (module === 'settings' && (action === 'Delete' || action === 'Manage')) return false;
      return true;
    }

    if (role === 'Team Leader') {
      if (module === 'settings') return action === 'View';
      if (module === 'users') return action === 'View';
      return true;
    }

    if (role === 'Employee') {
      if (module === 'settings') return false;
      if (module === 'users') return action === 'View';
      if (module === 'workflows') return action === 'View';
      if (action === 'Delete') return false;
      return true;
    }

    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        switchDemoUser,
        hasPermission,
        reloadSession,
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
