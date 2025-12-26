import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  shouldRunAutoBackup,
  createBackupData,
  saveBackupToHistory,
  saveAutoBackupSettings,
  getAutoBackupSettings,
  cleanupOldAutoBackups,
  serializeBackup,
} from '@/lib/backup';
import {
  getDriveSettings,
  uploadBackupToDrive,
  isConnectedToGoogleDrive,
} from '@/lib/google-drive';
import {
  User,
  Barber,
  Service,
  Client,
  Appointment,
  FinancialRecord,
  Commission,
  Partner,
  ProfitDistribution,
  ShopSettings,
  AppState,
  LoyaltyReward,
  PointsTransaction,
  RewardRedemption,
  Referral,
  HaircutPhoto,
  ServiceReview,
  RecurringAppointment,
  WaitlistEntry,
} from '@/types';

const STORAGE_KEY = '@barberpro_data';

const initialSettings: ShopSettings = {
  barbershopName: 'Minha Barbearia',
  phone: '',
  address: '',
  openTime: '09:00',
  closeTime: '19:00',
  workDays: [1, 2, 3, 4, 5, 6], // Segunda a Sábado
  slotDuration: 30,
  currency: 'BRL',
  loyaltyEnabled: true,
  pointsPerReal: 1,
  referralEnabled: true,
  referralBonusPoints: 100,
  referredBonusPoints: 50,
};

const initialState: AppState = {
  users: [],
  currentUser: undefined,
  barbers: [],
  services: [],
  clients: [],
  appointments: [],
  recurringAppointments: [],
  financialRecords: [],
  commissions: [],
  partners: [],
  profitDistributions: [],
  loyaltyRewards: [],
  pointsTransactions: [],
  rewardRedemptions: [],
  referrals: [],
  haircutPhotos: [],
  serviceReviews: [],
  waitlist: [],
  settings: initialSettings,
};

type Action =
  | { type: 'LOAD_DATA'; payload: AppState }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'SET_CURRENT_USER'; payload: User | undefined }
  | { type: 'ADD_BARBER'; payload: Barber }
  | { type: 'UPDATE_BARBER'; payload: Barber }
  | { type: 'DELETE_BARBER'; payload: string }
  | { type: 'ADD_SERVICE'; payload: Service }
  | { type: 'UPDATE_SERVICE'; payload: Service }
  | { type: 'DELETE_SERVICE'; payload: string }
  | { type: 'ADD_CLIENT'; payload: Client }
  | { type: 'UPDATE_CLIENT'; payload: Client }
  | { type: 'DELETE_CLIENT'; payload: string }
  | { type: 'ADD_APPOINTMENT'; payload: Appointment }
  | { type: 'UPDATE_APPOINTMENT'; payload: Appointment }
  | { type: 'DELETE_APPOINTMENT'; payload: string }
  | { type: 'ADD_FINANCIAL_RECORD'; payload: FinancialRecord }
  | { type: 'UPDATE_FINANCIAL_RECORD'; payload: FinancialRecord }
  | { type: 'DELETE_FINANCIAL_RECORD'; payload: string }
  | { type: 'ADD_COMMISSION'; payload: Commission }
  | { type: 'UPDATE_COMMISSION'; payload: Commission }
  | { type: 'ADD_PARTNER'; payload: Partner }
  | { type: 'UPDATE_PARTNER'; payload: Partner }
  | { type: 'DELETE_PARTNER'; payload: string }
  | { type: 'ADD_PROFIT_DISTRIBUTION'; payload: ProfitDistribution }
  | { type: 'UPDATE_PROFIT_DISTRIBUTION'; payload: ProfitDistribution }
  | { type: 'UPDATE_SETTINGS'; payload: ShopSettings }
  | { type: 'ADD_LOYALTY_REWARD'; payload: LoyaltyReward }
  | { type: 'UPDATE_LOYALTY_REWARD'; payload: LoyaltyReward }
  | { type: 'DELETE_LOYALTY_REWARD'; payload: string }
  | { type: 'ADD_POINTS_TRANSACTION'; payload: PointsTransaction }
  | { type: 'ADD_REWARD_REDEMPTION'; payload: RewardRedemption }
  | { type: 'UPDATE_REWARD_REDEMPTION'; payload: RewardRedemption }
  | { type: 'ADD_REFERRAL'; payload: Referral }
  | { type: 'UPDATE_REFERRAL'; payload: Referral }
  | { type: 'ADD_HAIRCUT_PHOTO'; payload: HaircutPhoto }
  | { type: 'UPDATE_HAIRCUT_PHOTO'; payload: HaircutPhoto }
  | { type: 'DELETE_HAIRCUT_PHOTO'; payload: string }
  | { type: 'ADD_SERVICE_REVIEW'; payload: ServiceReview }
  | { type: 'UPDATE_SERVICE_REVIEW'; payload: ServiceReview }
  | { type: 'DELETE_SERVICE_REVIEW'; payload: string }
  | { type: 'ADD_RECURRING_APPOINTMENT'; payload: RecurringAppointment }
  | { type: 'UPDATE_RECURRING_APPOINTMENT'; payload: RecurringAppointment }
  | { type: 'DELETE_RECURRING_APPOINTMENT'; payload: string }
  | { type: 'ADD_WAITLIST_ENTRY'; payload: WaitlistEntry }
  | { type: 'UPDATE_WAITLIST_ENTRY'; payload: WaitlistEntry }
  | { type: 'DELETE_WAITLIST_ENTRY'; payload: string }
  | { type: 'RESTORE_BACKUP'; payload: Partial<AppState> }
  | { type: 'CLEAR_ALL_DATA' };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD_DATA':
      return action.payload;
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.payload.id ? action.payload : u)),
      };
    case 'DELETE_USER':
      return { ...state, users: state.users.filter((u) => u.id !== action.payload) };
    case 'SET_CURRENT_USER':
      return { ...state, currentUser: action.payload };
    case 'ADD_BARBER':
      return { ...state, barbers: [...state.barbers, action.payload] };
    case 'UPDATE_BARBER':
      return {
        ...state,
        barbers: state.barbers.map((b) => (b.id === action.payload.id ? action.payload : b)),
      };
    case 'DELETE_BARBER':
      return { ...state, barbers: state.barbers.filter((b) => b.id !== action.payload) };
    case 'ADD_SERVICE':
      return { ...state, services: [...state.services, action.payload] };
    case 'UPDATE_SERVICE':
      return {
        ...state,
        services: state.services.map((s) => (s.id === action.payload.id ? action.payload : s)),
      };
    case 'DELETE_SERVICE':
      return { ...state, services: state.services.filter((s) => s.id !== action.payload) };
    case 'ADD_CLIENT':
      return { ...state, clients: [...state.clients, action.payload] };
    case 'UPDATE_CLIENT':
      return {
        ...state,
        clients: state.clients.map((c) => (c.id === action.payload.id ? action.payload : c)),
      };
    case 'DELETE_CLIENT':
      return { ...state, clients: state.clients.filter((c) => c.id !== action.payload) };
    case 'ADD_APPOINTMENT':
      return { ...state, appointments: [...state.appointments, action.payload] };
    case 'UPDATE_APPOINTMENT':
      return {
        ...state,
        appointments: state.appointments.map((a) =>
          a.id === action.payload.id ? action.payload : a
        ),
      };
    case 'DELETE_APPOINTMENT':
      return { ...state, appointments: state.appointments.filter((a) => a.id !== action.payload) };
    case 'ADD_FINANCIAL_RECORD':
      return { ...state, financialRecords: [...state.financialRecords, action.payload] };
    case 'UPDATE_FINANCIAL_RECORD':
      return {
        ...state,
        financialRecords: state.financialRecords.map((f) =>
          f.id === action.payload.id ? action.payload : f
        ),
      };
    case 'DELETE_FINANCIAL_RECORD':
      return {
        ...state,
        financialRecords: state.financialRecords.filter((f) => f.id !== action.payload),
      };
    case 'ADD_COMMISSION':
      return { ...state, commissions: [...state.commissions, action.payload] };
    case 'UPDATE_COMMISSION':
      return {
        ...state,
        commissions: state.commissions.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'ADD_PARTNER':
      return { ...state, partners: [...state.partners, action.payload] };
    case 'UPDATE_PARTNER':
      return {
        ...state,
        partners: state.partners.map((p) => (p.id === action.payload.id ? action.payload : p)),
      };
    case 'DELETE_PARTNER':
      return { ...state, partners: state.partners.filter((p) => p.id !== action.payload) };
    case 'ADD_PROFIT_DISTRIBUTION':
      return { ...state, profitDistributions: [...state.profitDistributions, action.payload] };
    case 'UPDATE_PROFIT_DISTRIBUTION':
      return {
        ...state,
        profitDistributions: state.profitDistributions.map((p) =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'ADD_LOYALTY_REWARD':
      return { ...state, loyaltyRewards: [...state.loyaltyRewards, action.payload] };
    case 'UPDATE_LOYALTY_REWARD':
      return {
        ...state,
        loyaltyRewards: state.loyaltyRewards.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'DELETE_LOYALTY_REWARD':
      return {
        ...state,
        loyaltyRewards: state.loyaltyRewards.filter((r) => r.id !== action.payload),
      };
    case 'ADD_POINTS_TRANSACTION':
      return {
        ...state,
        pointsTransactions: [...state.pointsTransactions, action.payload],
      };
    case 'ADD_REWARD_REDEMPTION':
      return {
        ...state,
        rewardRedemptions: [...state.rewardRedemptions, action.payload],
      };
    case 'UPDATE_REWARD_REDEMPTION':
      return {
        ...state,
        rewardRedemptions: state.rewardRedemptions.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'ADD_REFERRAL':
      return {
        ...state,
        referrals: [...state.referrals, action.payload],
      };
    case 'UPDATE_REFERRAL':
      return {
        ...state,
        referrals: state.referrals.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'ADD_HAIRCUT_PHOTO':
      return {
        ...state,
        haircutPhotos: [...state.haircutPhotos, action.payload],
      };
    case 'UPDATE_HAIRCUT_PHOTO':
      return {
        ...state,
        haircutPhotos: state.haircutPhotos.map((p) =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'DELETE_HAIRCUT_PHOTO':
      return {
        ...state,
        haircutPhotos: state.haircutPhotos.filter((p) => p.id !== action.payload),
      };
    case 'ADD_SERVICE_REVIEW':
      return {
        ...state,
        serviceReviews: [...state.serviceReviews, action.payload],
      };
    case 'UPDATE_SERVICE_REVIEW':
      return {
        ...state,
        serviceReviews: state.serviceReviews.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'DELETE_SERVICE_REVIEW':
      return {
        ...state,
        serviceReviews: state.serviceReviews.filter((r) => r.id !== action.payload),
      };
    case 'ADD_RECURRING_APPOINTMENT':
      return {
        ...state,
        recurringAppointments: [...state.recurringAppointments, action.payload],
      };
    case 'UPDATE_RECURRING_APPOINTMENT':
      return {
        ...state,
        recurringAppointments: state.recurringAppointments.map((r) =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'DELETE_RECURRING_APPOINTMENT':
      return {
        ...state,
        recurringAppointments: state.recurringAppointments.filter((r) => r.id !== action.payload),
      };
    case 'ADD_WAITLIST_ENTRY':
      return {
        ...state,
        waitlist: [...state.waitlist, action.payload],
      };
    case 'UPDATE_WAITLIST_ENTRY':
      return {
        ...state,
        waitlist: state.waitlist.map((w) =>
          w.id === action.payload.id ? action.payload : w
        ),
      };
    case 'DELETE_WAITLIST_ENTRY':
      return {
        ...state,
        waitlist: state.waitlist.filter((w) => w.id !== action.payload),
      };
    case 'RESTORE_BACKUP':
      return {
        ...initialState,
        ...action.payload,
        // Mapeia rewards para loyaltyRewards se necessário (compatibilidade de backup)
        loyaltyRewards: action.payload.loyaltyRewards || (action.payload as any).rewards || [],
        haircutPhotos: action.payload.haircutPhotos || [],
      };
    case 'CLEAR_ALL_DATA':
      return initialState;
    default:
      return state;
  }
}

interface DataContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  isLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [isLoading, setIsLoading] = React.useState(true);

  // Load data from AsyncStorage on mount
  useEffect(() => {
    loadData();
  }, []);

  // Check for automatic backup on mount
  useEffect(() => {
    if (!isLoading) {
      checkAutoBackup();
    }
  }, [isLoading]);

  const checkAutoBackup = async () => {
    try {
      const shouldBackup = await shouldRunAutoBackup();
      if (shouldBackup) {
        console.log('[AutoBackup] Iniciando backup automático...');
        const backupData = createBackupData(state);
        await saveBackupToHistory(backupData, 'Backup Automático', true);
        
        // Atualizar data do último backup
        const settings = await getAutoBackupSettings();
        await saveAutoBackupSettings({
          ...settings,
          lastBackupAt: new Date().toISOString(),
        });
        
        // Limpar backups antigos
        await cleanupOldAutoBackups(settings.keepBackups);
        
        // Sincronizar com Google Drive se habilitado
        const driveSettings = await getDriveSettings();
        const isConnected = await isConnectedToGoogleDrive();
        
        if (driveSettings.autoSync && isConnected) {
          console.log('[AutoBackup] Enviando para Google Drive...');
          const backupContent = serializeBackup(backupData);
          const fileName = `barberpro_auto_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
          await uploadBackupToDrive(backupContent, fileName);
          console.log('[AutoBackup] Backup enviado para o Drive!');
        }
        
        console.log('[AutoBackup] Backup automático concluído!');
      }
    } catch (error) {
      console.error('[AutoBackup] Erro ao executar backup automático:', error);
    }
  };

  // Save data to AsyncStorage whenever state changes
  useEffect(() => {
    if (!isLoading) {
      saveData(state);
    }
  }, [state, isLoading]);

  const loadData = async () => {
    try {
      const jsonData = await AsyncStorage.getItem(STORAGE_KEY);
      if (jsonData) {
        const data = JSON.parse(jsonData);
        dispatch({ type: 'LOAD_DATA', payload: { ...initialState, ...data } });
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveData = async (data: AppState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  return (
    <DataContext.Provider value={{ state, dispatch, isLoading }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

// Helper function to generate unique IDs
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Helper function to format currency
export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// Helper function to format date (DD/MM/AAAA)
export function formatDate(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00');
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

// Helper function to format date with day of week
export function formatDateWithDay(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00');
  const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${days[date.getDay()]}, ${day}/${month}/${year}`;
}

// Helper function to format time
export function formatTime(timeString: string): string {
  return timeString;
}
