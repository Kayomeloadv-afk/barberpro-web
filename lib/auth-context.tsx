import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserRole } from '@/types';
import { useData } from './data-context';

const AUTH_STORAGE_KEY = '@barberpro_current_user';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  isManager: boolean;
  isAssistant: boolean;
  isBarber: boolean;
}

// Permissões do sistema
export type Permission =
  | 'view_dashboard'
  | 'view_appointments'
  | 'create_appointment'
  | 'edit_appointment'
  | 'cancel_appointment'
  | 'view_clients'
  | 'create_client'
  | 'edit_client'
  | 'view_barbers'
  | 'manage_barbers'
  | 'view_services'
  | 'manage_services'
  | 'view_financial'
  | 'manage_financial'
  | 'view_commissions'
  | 'pay_commissions'
  | 'view_own_commissions'
  | 'view_reports'
  | 'manage_settings'
  | 'manage_users'
  | 'view_partners'
  | 'manage_partners'
  | 'distribute_profits';

// Mapeamento de permissões por perfil
const rolePermissions: Record<UserRole, Permission[]> = {
  manager: [
    'view_dashboard',
    'view_appointments',
    'create_appointment',
    'edit_appointment',
    'cancel_appointment',
    'view_clients',
    'create_client',
    'edit_client',
    'view_barbers',
    'manage_barbers',
    'view_services',
    'manage_services',
    'view_financial',
    'manage_financial',
    'view_commissions',
    'pay_commissions',
    'view_reports',
    'manage_settings',
    'manage_users',
    'view_partners',
    'manage_partners',
    'distribute_profits',
  ],
  assistant: [
    'view_dashboard',
    'view_appointments',
    'create_appointment',
    'edit_appointment',
    'cancel_appointment',
    'view_clients',
    'create_client',
    'edit_client',
    'view_barbers',
    'view_services',
  ],
  barber: [
    'view_dashboard',
    'view_appointments',
    'view_clients',
    'view_own_commissions',
  ],
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useData();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Carregar usuário salvo ao iniciar
  useEffect(() => {
    loadSavedUser();
  }, []);

  const loadSavedUser = async () => {
    try {
      const savedUserId = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (savedUserId && state.users.length > 0) {
        const user = state.users.find(u => u.id === savedUserId && u.isActive);
        if (user) {
          setCurrentUser(user);
          dispatch({ type: 'SET_CURRENT_USER', payload: user });
        }
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Recarregar quando os usuários mudarem
  useEffect(() => {
    if (state.users.length > 0 && !currentUser) {
      loadSavedUser();
    }
  }, [state.users]);

  const login = async (pin: string): Promise<{ success: boolean; error?: string }> => {
    // Buscar usuário pelo PIN
    const user = state.users.find(u => u.pin === pin && u.isActive);
    
    if (!user) {
      return { success: false, error: 'PIN inválido ou usuário inativo' };
    }

    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, user.id);
      setCurrentUser(user);
      dispatch({ type: 'SET_CURRENT_USER', payload: user });
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Erro ao fazer login' };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      setCurrentUser(null);
      dispatch({ type: 'SET_CURRENT_USER', payload: undefined });
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const hasPermission = (permission: Permission): boolean => {
    if (!currentUser) return false;
    return rolePermissions[currentUser.role].includes(permission);
  };

  const value: AuthContextType = {
    currentUser,
    isAuthenticated: !!currentUser,
    login,
    logout,
    hasPermission,
    isManager: currentUser?.role === 'manager',
    isAssistant: currentUser?.role === 'assistant',
    isBarber: currentUser?.role === 'barber',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Helper para obter nome do perfil em português
export function getRoleName(role: UserRole): string {
  const names: Record<UserRole, string> = {
    manager: 'Gestor',
    assistant: 'Assistente',
    barber: 'Barbeiro',
  };
  return names[role];
}

// Helper para obter cor do perfil
export function getRoleColor(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    manager: '#8B5CF6', // roxo
    assistant: '#3B82F6', // azul
    barber: '#10B981', // verde
  };
  return colors[role];
}
