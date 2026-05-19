import React, { createContext, useContext, useCallback, ReactNode, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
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

const POLL_INTERVAL = 5000; // 5 seconds polling for real-time sync

const initialSettings: ShopSettings = {
  barbershopName: 'Minha Barbearia',
  phone: '',
  address: '',
  openTime: '09:00',
  closeTime: '19:00',
  workDays: [1, 2, 3, 4, 5, 6],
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

// Helper to convert DB row (with numeric id) to app format (with string id)
function toStringId<T extends { id: number }>(row: T): Omit<T, 'id'> & { id: string } {
  return { ...row, id: String(row.id) };
}

function toStringIds<T extends { id: number }>(rows: T[]): (Omit<T, 'id'> & { id: string })[] {
  return rows.map(toStringId);
}

// Convert DB settings to app ShopSettings format
function dbSettingsToApp(dbSettings: any): ShopSettings {
  if (!dbSettings) return initialSettings;
  return {
    barbershopName: dbSettings.barbershopName ?? 'Minha Barbearia',
    logoUrl: dbSettings.logoUrl ?? undefined,
    phone: dbSettings.phone ?? '',
    address: dbSettings.address ?? '',
    openTime: dbSettings.openTime ?? '09:00',
    closeTime: dbSettings.closeTime ?? '19:00',
    workDays: dbSettings.workDays ?? [1, 2, 3, 4, 5, 6],
    weekSchedule: dbSettings.weekSchedule ?? undefined,
    slotDuration: dbSettings.slotDuration ?? 30,
    currency: dbSettings.currency ?? 'BRL',
    loyaltyEnabled: dbSettings.loyaltyEnabled ?? true,
    pointsPerReal: dbSettings.pointsPerReal ?? 1,
    referralEnabled: dbSettings.referralEnabled ?? true,
    referralBonusPoints: dbSettings.referralBonusPoints ?? 100,
    referredBonusPoints: dbSettings.referredBonusPoints ?? 50,
    birthdayBonusEnabled: dbSettings.birthdayBonusEnabled ?? true,
    birthdayBonusPoints: dbSettings.birthdayBonusPoints ?? 200,
    customColors: dbSettings.customColors ?? undefined,
  };
}

// Convert DB barber to app Barber format
function dbBarberToApp(row: any): Barber {
  return {
    id: String(row.id),
    name: row.name,
    phone: row.phone,
    email: row.email ?? '',
    photoUrl: row.photoUrl ?? undefined,
    bio: row.bio ?? undefined,
    specialties: row.specialties ?? [],
    yearsExperience: row.yearsExperience ?? undefined,
    instagram: row.instagram ?? undefined,
    commissionRate: Number(row.commissionRate ?? 0),
    isActive: row.isActive ?? true,
    createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

// Convert DB service to app Service format
function dbServiceToApp(row: any): Service {
  return {
    id: String(row.id),
    name: row.name,
    price: Number(row.price),
    duration: row.duration,
    isActive: row.isActive ?? true,
  };
}

// Convert DB client to app Client format
function dbClientToApp(row: any): Client {
  return {
    id: String(row.id),
    name: row.name,
    phone: row.phone,
    email: row.email ?? '',
    birthDate: row.birthDate ?? undefined,
    photoUrl: row.photoUrl ?? undefined,
    instagramHandle: row.instagramHandle ?? undefined,
    instagramPhotoUrl: row.instagramPhotoUrl ?? undefined,
    instagramAnalysis: row.instagramAnalysis ?? undefined,
    otherSocialMedia: row.otherSocialMedia ?? undefined,
    notes: row.notes ?? '',
    loyaltyPoints: row.loyaltyPoints ?? 0,
    referralCode: row.referralCode ?? undefined,
    referredBy: row.referredBy ? String(row.referredBy) : undefined,
    birthdayBonusYear: row.birthdayBonusYear ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

// Convert DB appointment to app Appointment format
function dbAppointmentToApp(row: any): Appointment {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    barberId: String(row.barberId),
    serviceIds: (row.serviceIds ?? []).map(String),
    date: row.date,
    time: row.time,
    status: row.status,
    totalPrice: Number(row.totalPrice),
    notes: row.notes ?? undefined,
    recurringId: row.recurringId ? String(row.recurringId) : undefined,
    createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

// Convert DB financial record to app FinancialRecord format
function dbFinancialToApp(row: any): FinancialRecord {
  return {
    id: String(row.id),
    type: row.type,
    category: row.category,
    amount: Number(row.amount),
    description: row.description ?? '',
    appointmentId: row.appointmentId ? String(row.appointmentId) : undefined,
    barberId: row.barberId ? String(row.barberId) : undefined,
    paymentMethod: row.paymentMethod ?? undefined,
    paymentLinkId: row.paymentLinkId ?? undefined,
    date: row.date,
    isRecurring: row.isRecurring ?? false,
    recurrenceType: row.recurrenceType ?? 'none',
    recurrenceEndDate: row.recurrenceEndDate ?? undefined,
    parentRecordId: row.parentRecordId ? String(row.parentRecordId) : undefined,
    createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

// Convert DB commission to app Commission format
function dbCommissionToApp(row: any): Commission {
  return {
    id: String(row.id),
    barberId: String(row.barberId),
    period: row.period,
    totalSales: Number(row.totalSales),
    commissionRate: Number(row.commissionRate),
    commissionAmount: Number(row.commissionAmount),
    status: row.status,
    paidAt: row.paidAt?.toISOString?.() ?? undefined,
  };
}

// Generic converter for simple entities
function dbGenericToApp(row: any): any {
  const result: any = { ...row, id: String(row.id) };
  // Convert numeric foreign keys to strings
  for (const key of Object.keys(result)) {
    if (key.endsWith('Id') && typeof result[key] === 'number') {
      result[key] = String(result[key]);
    }
    // Convert dates
    if (result[key] instanceof Date) {
      result[key] = result[key].toISOString();
    }
    // Convert decimals
    if (typeof result[key] === 'string' && key.match(/amount|price|value|percentage|cost|sales|rate|revenue|expenses|commissions|profit/i)) {
      result[key] = Number(result[key]);
    }
  }
  return result;
}

type Action =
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
  | { type: 'CLEAR_ALL_DATA' }
  | { type: 'LOAD_DATA'; payload: AppState };

interface DataContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  isLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const utils = trpc.useUtils();

  // Fetch all data from server with polling
  const barbersQuery = trpc.barbers.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const servicesQuery = trpc.services.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const clientsQuery = trpc.clients.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const appointmentsQuery = trpc.appointments.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const recurringQuery = trpc.recurringAppointments.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const financialQuery = trpc.financial.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const commissionsQuery = trpc.commissions.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const partnersQuery = trpc.partners.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const profitDistQuery = trpc.profitDistributions.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const loyaltyQuery = trpc.loyalty.rewards.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const transactionsQuery = trpc.loyalty.transactions.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const redemptionsQuery = trpc.loyalty.redemptions.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const referralsQuery = trpc.referrals.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const photosQuery = trpc.photos.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const reviewsQuery = trpc.reviews.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const waitlistQuery = trpc.waitlist.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const settingsQuery = trpc.settings.get.useQuery(undefined, { refetchInterval: POLL_INTERVAL });
  const appUsersQuery = trpc.appUsers.list.useQuery(undefined, { refetchInterval: POLL_INTERVAL });

  // Mutations
  const createBarber = trpc.barbers.create.useMutation({ onSuccess: () => utils.barbers.list.invalidate() });
  const updateBarber = trpc.barbers.update.useMutation({ onSuccess: () => utils.barbers.list.invalidate() });
  const deleteBarber = trpc.barbers.delete.useMutation({ onSuccess: () => utils.barbers.list.invalidate() });

  const createService = trpc.services.create.useMutation({ onSuccess: () => utils.services.list.invalidate() });
  const updateService = trpc.services.update.useMutation({ onSuccess: () => utils.services.list.invalidate() });
  const deleteService = trpc.services.delete.useMutation({ onSuccess: () => utils.services.list.invalidate() });

  const createClient = trpc.clients.create.useMutation({ onSuccess: () => utils.clients.list.invalidate() });
  const updateClient = trpc.clients.update.useMutation({ onSuccess: () => utils.clients.list.invalidate() });
  const deleteClient = trpc.clients.delete.useMutation({ onSuccess: () => utils.clients.list.invalidate() });

  const createAppointment = trpc.appointments.create.useMutation({ onSuccess: () => utils.appointments.list.invalidate() });
  const updateAppointment = trpc.appointments.update.useMutation({ onSuccess: () => utils.appointments.list.invalidate() });
  const deleteAppointment = trpc.appointments.delete.useMutation({ onSuccess: () => utils.appointments.list.invalidate() });

  const createRecurring = trpc.recurringAppointments.create.useMutation({ onSuccess: () => utils.recurringAppointments.list.invalidate() });
  const updateRecurring = trpc.recurringAppointments.update.useMutation({ onSuccess: () => utils.recurringAppointments.list.invalidate() });
  const deleteRecurring = trpc.recurringAppointments.delete.useMutation({ onSuccess: () => utils.recurringAppointments.list.invalidate() });

  const createFinancial = trpc.financial.create.useMutation({ onSuccess: () => utils.financial.list.invalidate() });
  const updateFinancial = trpc.financial.update.useMutation({ onSuccess: () => utils.financial.list.invalidate() });
  const deleteFinancial = trpc.financial.delete.useMutation({ onSuccess: () => utils.financial.list.invalidate() });

  const createCommission = trpc.commissions.create.useMutation({ onSuccess: () => utils.commissions.list.invalidate() });
  const updateCommission = trpc.commissions.update.useMutation({ onSuccess: () => utils.commissions.list.invalidate() });

  const createPartner = trpc.partners.create.useMutation({ onSuccess: () => utils.partners.list.invalidate() });
  const updatePartner = trpc.partners.update.useMutation({ onSuccess: () => utils.partners.list.invalidate() });
  const deletePartner = trpc.partners.delete.useMutation({ onSuccess: () => utils.partners.list.invalidate() });

  const createProfitDist = trpc.profitDistributions.create.useMutation({ onSuccess: () => utils.profitDistributions.list.invalidate() });
  const updateProfitDist = trpc.profitDistributions.update.useMutation({ onSuccess: () => utils.profitDistributions.list.invalidate() });

  const createReward = trpc.loyalty.rewards.create.useMutation({ onSuccess: () => utils.loyalty.rewards.list.invalidate() });
  const updateReward = trpc.loyalty.rewards.update.useMutation({ onSuccess: () => utils.loyalty.rewards.list.invalidate() });
  const deleteReward = trpc.loyalty.rewards.delete.useMutation({ onSuccess: () => utils.loyalty.rewards.list.invalidate() });

  const createTransaction = trpc.loyalty.transactions.create.useMutation({ onSuccess: () => { utils.loyalty.transactions.list.invalidate(); utils.clients.list.invalidate(); } });

  const createRedemption = trpc.loyalty.redemptions.create.useMutation({ onSuccess: () => utils.loyalty.redemptions.list.invalidate() });
  const updateRedemption = trpc.loyalty.redemptions.update.useMutation({ onSuccess: () => utils.loyalty.redemptions.list.invalidate() });

  const createReferral = trpc.referrals.create.useMutation({ onSuccess: () => utils.referrals.list.invalidate() });
  const updateReferral = trpc.referrals.update.useMutation({ onSuccess: () => utils.referrals.list.invalidate() });

  const createPhoto = trpc.photos.create.useMutation({ onSuccess: () => utils.photos.list.invalidate() });
  const deletePhoto = trpc.photos.delete.useMutation({ onSuccess: () => utils.photos.list.invalidate() });

  const createReview = trpc.reviews.create.useMutation({ onSuccess: () => utils.reviews.list.invalidate() });

  const createWaitlist = trpc.waitlist.create.useMutation({ onSuccess: () => utils.waitlist.list.invalidate() });
  const updateWaitlist = trpc.waitlist.update.useMutation({ onSuccess: () => utils.waitlist.list.invalidate() });
  const deleteWaitlist = trpc.waitlist.delete.useMutation({ onSuccess: () => utils.waitlist.list.invalidate() });

  const updateSettings = trpc.settings.update.useMutation({ onSuccess: () => utils.settings.get.invalidate() });

  const createAppUser = trpc.appUsers.create.useMutation({ onSuccess: () => utils.appUsers.list.invalidate() });
  const updateAppUser = trpc.appUsers.update.useMutation({ onSuccess: () => utils.appUsers.list.invalidate() });
  const deleteAppUser = trpc.appUsers.delete.useMutation({ onSuccess: () => utils.appUsers.list.invalidate() });

  // Build state from server data
  const state: AppState = useMemo(() => {
    return {
      users: (appUsersQuery.data ?? []).map((u: any) => ({
        id: String(u.id),
        name: u.name,
        role: u.role ?? u.appRole,
        pin: u.pin,
        barberId: u.barberId ? String(u.barberId) : undefined,
        isActive: u.isActive ?? true,
        createdAt: u.createdAt?.toISOString?.() ?? new Date().toISOString(),
      })),
      currentUser: undefined,
      barbers: (barbersQuery.data ?? []).map(dbBarberToApp),
      services: (servicesQuery.data ?? []).map(dbServiceToApp),
      clients: (clientsQuery.data ?? []).map(dbClientToApp),
      appointments: (appointmentsQuery.data ?? []).map(dbAppointmentToApp),
      recurringAppointments: (recurringQuery.data ?? []).map(dbGenericToApp),
      financialRecords: (financialQuery.data ?? []).map(dbFinancialToApp),
      commissions: (commissionsQuery.data ?? []).map(dbCommissionToApp),
      partners: (partnersQuery.data ?? []).map(dbGenericToApp),
      profitDistributions: (profitDistQuery.data ?? []).map(dbGenericToApp),
      loyaltyRewards: (loyaltyQuery.data ?? []).map(dbGenericToApp),
      pointsTransactions: (transactionsQuery.data ?? []).map(dbGenericToApp),
      rewardRedemptions: (redemptionsQuery.data ?? []).map(dbGenericToApp),
      referrals: (referralsQuery.data ?? []).map(dbGenericToApp),
      haircutPhotos: (photosQuery.data ?? []).map(dbGenericToApp),
      serviceReviews: (reviewsQuery.data ?? []).map(dbGenericToApp),
      waitlist: (waitlistQuery.data ?? []).map(dbGenericToApp),
      settings: dbSettingsToApp(settingsQuery.data),
    };
  }, [
    appUsersQuery.data, barbersQuery.data, servicesQuery.data, clientsQuery.data,
    appointmentsQuery.data, recurringQuery.data, financialQuery.data, commissionsQuery.data,
    partnersQuery.data, profitDistQuery.data, loyaltyQuery.data, transactionsQuery.data,
    redemptionsQuery.data, referralsQuery.data, photosQuery.data, reviewsQuery.data,
    waitlistQuery.data, settingsQuery.data,
  ]);

  const isLoading = barbersQuery.isLoading || servicesQuery.isLoading || clientsQuery.isLoading || settingsQuery.isLoading;

  // Dispatch function that calls server mutations
  const dispatch = useCallback((action: Action) => {
    const p = (action as any).payload as any;
    const numId = (id: string | number) => Number(id);

    try {
      switch (action.type) {
        // Users
        case 'ADD_USER':
          createAppUser.mutate({ name: p.name, role: p.role ?? 'barber', pin: p.pin ?? '0000', barberId: p.barberId ? numId(p.barberId) : undefined });
          break;
        case 'UPDATE_USER':
          updateAppUser.mutate({ id: numId(p.id), data: { name: p.name, role: p.role, pin: p.pin, barberId: p.barberId ? numId(p.barberId) : undefined, isActive: p.isActive } });
          break;
        case 'DELETE_USER':
          deleteAppUser.mutate({ id: numId(p) });
          break;
        case 'SET_CURRENT_USER':
          // Handled locally, no server call needed
          break;

        // Barbers
        case 'ADD_BARBER':
          createBarber.mutate({ name: p.name, phone: p.phone, email: p.email, photoUrl: p.photoUrl, bio: p.bio, specialties: p.specialties, yearsExperience: p.yearsExperience, instagram: p.instagram, commissionRate: String(p.commissionRate ?? 0), isActive: p.isActive ?? true });
          break;
        case 'UPDATE_BARBER':
          updateBarber.mutate({ id: numId(p.id), data: { name: p.name, phone: p.phone, email: p.email, photoUrl: p.photoUrl, bio: p.bio, specialties: p.specialties, yearsExperience: p.yearsExperience, instagram: p.instagram, commissionRate: p.commissionRate != null ? String(p.commissionRate) : undefined, isActive: p.isActive } });
          break;
        case 'DELETE_BARBER':
          deleteBarber.mutate({ id: numId(p) });
          break;

        // Services
        case 'ADD_SERVICE':
          createService.mutate({ name: p.name, price: String(p.price), duration: p.duration, isActive: p.isActive ?? true });
          break;
        case 'UPDATE_SERVICE':
          updateService.mutate({ id: numId(p.id), data: { name: p.name, price: p.price != null ? String(p.price) : undefined, duration: p.duration, isActive: p.isActive } });
          break;
        case 'DELETE_SERVICE':
          deleteService.mutate({ id: numId(p) });
          break;

        // Clients
        case 'ADD_CLIENT':
          createClient.mutate({ name: p.name, phone: p.phone, email: p.email, birthDate: p.birthDate, photoUrl: p.photoUrl, instagramHandle: p.instagramHandle, instagramPhotoUrl: p.instagramPhotoUrl, instagramAnalysis: p.instagramAnalysis, otherSocialMedia: p.otherSocialMedia, notes: p.notes, loyaltyPoints: p.loyaltyPoints ?? 0, referralCode: p.referralCode, referredBy: p.referredBy ? numId(p.referredBy) : undefined });
          break;
        case 'UPDATE_CLIENT':
          updateClient.mutate({ id: numId(p.id), data: { name: p.name, phone: p.phone, email: p.email, birthDate: p.birthDate, photoUrl: p.photoUrl, instagramHandle: p.instagramHandle, instagramPhotoUrl: p.instagramPhotoUrl, instagramAnalysis: p.instagramAnalysis, otherSocialMedia: p.otherSocialMedia, notes: p.notes, loyaltyPoints: p.loyaltyPoints, referralCode: p.referralCode, referredBy: p.referredBy ? numId(p.referredBy) : undefined, birthdayBonusYear: p.birthdayBonusYear } });
          break;
        case 'DELETE_CLIENT':
          deleteClient.mutate({ id: numId(p) });
          break;

        // Appointments
        case 'ADD_APPOINTMENT':
          createAppointment.mutate({ clientId: numId(p.clientId), barberId: numId(p.barberId), serviceIds: (p.serviceIds ?? []).map(numId), date: p.date, time: p.time, status: p.status ?? 'scheduled', totalPrice: String(p.totalPrice), notes: p.notes, recurringId: p.recurringId ? numId(p.recurringId) : undefined });
          break;
        case 'UPDATE_APPOINTMENT':
          updateAppointment.mutate({ id: numId(p.id), data: { clientId: p.clientId ? numId(p.clientId) : undefined, barberId: p.barberId ? numId(p.barberId) : undefined, serviceIds: p.serviceIds ? p.serviceIds.map(numId) : undefined, date: p.date, time: p.time, status: p.status, totalPrice: p.totalPrice != null ? String(p.totalPrice) : undefined, notes: p.notes } });
          break;
        case 'DELETE_APPOINTMENT':
          deleteAppointment.mutate({ id: numId(p) });
          break;

        // Recurring Appointments
        case 'ADD_RECURRING_APPOINTMENT':
          createRecurring.mutate({ clientId: numId(p.clientId), barberId: numId(p.barberId), serviceIds: (p.serviceIds ?? []).map(numId), time: p.time, dayOfWeek: p.dayOfWeek, interval: p.interval, totalPrice: String(p.totalPrice), notes: p.notes, startDate: p.startDate, endDate: p.endDate, isActive: p.isActive ?? true });
          break;
        case 'UPDATE_RECURRING_APPOINTMENT':
          updateRecurring.mutate({ id: numId(p.id), data: { isActive: p.isActive, endDate: p.endDate } });
          break;
        case 'DELETE_RECURRING_APPOINTMENT':
          deleteRecurring.mutate({ id: numId(p) });
          break;

        // Financial Records
        case 'ADD_FINANCIAL_RECORD':
          createFinancial.mutate({ type: p.type, category: p.category, amount: String(p.amount), description: p.description, appointmentId: p.appointmentId ? numId(p.appointmentId) : undefined, barberId: p.barberId ? numId(p.barberId) : undefined, paymentMethod: p.paymentMethod, paymentLinkId: p.paymentLinkId, date: p.date, isRecurring: p.isRecurring ?? false, recurrenceType: p.recurrenceType, recurrenceEndDate: p.recurrenceEndDate, parentRecordId: p.parentRecordId ? numId(p.parentRecordId) : undefined });
          break;
        case 'UPDATE_FINANCIAL_RECORD':
          updateFinancial.mutate({ id: numId(p.id), data: { type: p.type, category: p.category, amount: p.amount != null ? String(p.amount) : undefined, description: p.description, paymentMethod: p.paymentMethod, date: p.date, isRecurring: p.isRecurring, recurrenceType: p.recurrenceType, recurrenceEndDate: p.recurrenceEndDate } });
          break;
        case 'DELETE_FINANCIAL_RECORD':
          deleteFinancial.mutate({ id: numId(p) });
          break;

        // Commissions
        case 'ADD_COMMISSION':
          createCommission.mutate({ barberId: numId(p.barberId), period: p.period, totalSales: String(p.totalSales), commissionRate: String(p.commissionRate), commissionAmount: String(p.commissionAmount), status: p.status ?? 'pending', paidAt: p.paidAt || undefined });
          break;
        case 'UPDATE_COMMISSION':
          updateCommission.mutate({ id: numId(p.id), data: { status: p.status, paidAt: p.paidAt || undefined } });
          break;

        // Partners
        case 'ADD_PARTNER':
          createPartner.mutate({ name: p.name, sharePercentage: String(p.sharePercentage), isActive: p.isActive ?? true });
          break;
        case 'UPDATE_PARTNER':
          updatePartner.mutate({ id: numId(p.id), data: { name: p.name, sharePercentage: p.sharePercentage != null ? String(p.sharePercentage) : undefined, isActive: p.isActive } });
          break;
        case 'DELETE_PARTNER':
          deletePartner.mutate({ id: numId(p) });
          break;

        // Profit Distributions
        case 'ADD_PROFIT_DISTRIBUTION':
          createProfitDist.mutate({ period: p.period, totalRevenue: String(p.totalRevenue), totalExpenses: String(p.totalExpenses), totalCommissions: String(p.totalCommissions), netProfit: String(p.netProfit), distributions: (p.distributions ?? []).map((d: any) => ({ partnerId: numId(d.partnerId), amount: Number(d.amount) })), status: p.status ?? 'distributed', distributedAt: p.distributedAt || new Date().toISOString() });
          break;
        case 'UPDATE_PROFIT_DISTRIBUTION':
          updateProfitDist.mutate({ id: numId(p.id), data: { status: p.status, distributedAt: p.distributedAt || undefined } });
          break;

        // Settings
        case 'UPDATE_SETTINGS':
          updateSettings.mutate({ barbershopName: p.barbershopName, logoUrl: p.logoUrl, phone: p.phone, address: p.address, openTime: p.openTime, closeTime: p.closeTime, workDays: p.workDays, weekSchedule: p.weekSchedule, slotDuration: p.slotDuration, currency: p.currency, loyaltyEnabled: p.loyaltyEnabled, pointsPerReal: p.pointsPerReal, referralEnabled: p.referralEnabled, referralBonusPoints: p.referralBonusPoints, referredBonusPoints: p.referredBonusPoints, birthdayBonusEnabled: p.birthdayBonusEnabled, birthdayBonusPoints: p.birthdayBonusPoints, customColors: p.customColors });
          break;

        // Loyalty Rewards
        case 'ADD_LOYALTY_REWARD':
          createReward.mutate({ name: p.name, description: p.description, pointsCost: p.pointsCost, type: p.type, discountValue: p.discountValue != null ? String(p.discountValue) : undefined, discountType: p.discountType, serviceId: p.serviceId ? numId(p.serviceId) : undefined, isActive: p.isActive ?? true });
          break;
        case 'UPDATE_LOYALTY_REWARD':
          updateReward.mutate({ id: numId(p.id), data: { name: p.name, description: p.description, pointsCost: p.pointsCost, isActive: p.isActive } });
          break;
        case 'DELETE_LOYALTY_REWARD':
          deleteReward.mutate({ id: numId(p) });
          break;

        // Points Transactions
        case 'ADD_POINTS_TRANSACTION':
          createTransaction.mutate({ clientId: numId(p.clientId), type: p.type, points: p.points, description: p.description, appointmentId: p.appointmentId ? numId(p.appointmentId) : undefined, rewardId: p.rewardId ? numId(p.rewardId) : undefined, referralId: p.referralId ? numId(p.referralId) : undefined });
          break;

        // Reward Redemptions
        case 'ADD_REWARD_REDEMPTION':
          createRedemption.mutate({ clientId: numId(p.clientId), rewardId: numId(p.rewardId), pointsUsed: p.pointsUsed, expiresAt: p.expiresAt || new Date().toISOString() });
          break;
        case 'UPDATE_REWARD_REDEMPTION':
          updateRedemption.mutate({ id: numId(p.id), data: { status: p.status, usedAt: p.usedAt || undefined } });
          break;

        // Referrals
        case 'ADD_REFERRAL':
          createReferral.mutate({ referrerId: numId(p.referrerId), referredId: numId(p.referredId) });
          break;
        case 'UPDATE_REFERRAL':
          updateReferral.mutate({ id: numId(p.id), data: { status: p.status, referrerBonusAwarded: p.referrerBonusAwarded, referredBonusAwarded: p.referredBonusAwarded, completedAt: p.completedAt || undefined } });
          break;

        // Haircut Photos
        case 'ADD_HAIRCUT_PHOTO':
          createPhoto.mutate({ photoUrl: p.photoUrl ?? p.uri, clientId: p.clientId ? numId(p.clientId) : undefined, barberId: numId(p.barberId), appointmentId: p.appointmentId ? numId(p.appointmentId) : undefined, category: p.category ?? 'general', tags: p.tags, description: p.description, isFeatured: p.isFeatured ?? false });
          break;
        case 'UPDATE_HAIRCUT_PHOTO':
          // Photos are immutable, only delete and re-create
          break;
        case 'DELETE_HAIRCUT_PHOTO':
          deletePhoto.mutate({ id: numId(p) });
          break;

        // Service Reviews
        case 'ADD_SERVICE_REVIEW':
          createReview.mutate({ appointmentId: numId(p.appointmentId), clientId: numId(p.clientId), barberId: numId(p.barberId), rating: p.rating, comment: p.comment, serviceQuality: p.serviceQuality, punctuality: p.punctuality, cleanliness: p.cleanliness, wouldRecommend: p.wouldRecommend ?? true });
          break;
        case 'UPDATE_SERVICE_REVIEW':
        case 'DELETE_SERVICE_REVIEW':
          // Reviews are immutable
          break;

        // Waitlist
        case 'ADD_WAITLIST_ENTRY':
          createWaitlist.mutate({ clientId: numId(p.clientId), barberId: p.barberId ? numId(p.barberId) : undefined, serviceIds: (p.serviceIds ?? []).map(numId), preferredDate: p.preferredDate, preferredTimeStart: p.preferredTimeStart, preferredTimeEnd: p.preferredTimeEnd, flexibleDate: p.flexibleDate, flexibleBarber: p.flexibleBarber, priority: p.priority ?? 'normal', notes: p.notes, expiresAt: p.expiresAt || new Date().toISOString() });
          break;
        case 'UPDATE_WAITLIST_ENTRY':
          updateWaitlist.mutate({ id: numId(p.id), data: { status: p.status, notifiedAt: p.notifiedAt || undefined, convertedAppointmentId: p.convertedAppointmentId ? numId(p.convertedAppointmentId) : undefined } });
          break;
        case 'DELETE_WAITLIST_ENTRY':
          deleteWaitlist.mutate({ id: numId(p) });
          break;

        // Backup/Clear - no-op in server mode
        case 'RESTORE_BACKUP':
        case 'CLEAR_ALL_DATA':
        case 'LOAD_DATA':
          break;
      }
    } catch (error) {
      console.error('[DataContext] Error dispatching action:', action.type, error);
    }
  }, [
    createBarber, updateBarber, deleteBarber,
    createService, updateService, deleteService,
    createClient, updateClient, deleteClient,
    createAppointment, updateAppointment, deleteAppointment,
    createRecurring, updateRecurring, deleteRecurring,
    createFinancial, updateFinancial, deleteFinancial,
    createCommission, updateCommission,
    createPartner, updatePartner, deletePartner,
    createProfitDist, updateProfitDist,
    createReward, updateReward, deleteReward,
    createTransaction, createRedemption, updateRedemption,
    createReferral, updateReferral,
    createPhoto, deletePhoto, createReview,
    createWaitlist, updateWaitlist, deleteWaitlist,
    updateSettings, createAppUser, updateAppUser, deleteAppUser,
  ]);

  // Auto-generate recurring expenses for the current month
  const recurringGenerated = React.useRef(false);
  React.useEffect(() => {
    if (recurringGenerated.current || isLoading || !state.financialRecords.length) return;
    
    const recurringRecords = state.financialRecords.filter(r => r.isRecurring && r.recurrenceType && r.recurrenceType !== 'none');
    if (recurringRecords.length === 0) {
      recurringGenerated.current = true;
      return;
    }

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    
    recurringRecords.forEach(record => {
      if (record.recurrenceEndDate && new Date(record.recurrenceEndDate) < now) return;
      const existsThisMonth = state.financialRecords.some(r => 
        r.parentRecordId === record.id && r.date.startsWith(currentMonth)
      );
      if (!existsThisMonth && !record.date.startsWith(currentMonth)) {
        const dayPart = record.date.split('-')[2] || '01';
        const newDate = `${currentMonth}-${dayPart}`;
        dispatch({
          type: 'ADD_FINANCIAL_RECORD',
          payload: {
            id: generateId(),
            type: record.type,
            category: record.category,
            amount: record.amount,
            description: `${record.description} (Recorrente)`,
            date: newDate,
            isRecurring: false,
            parentRecordId: record.id,
            createdAt: new Date().toISOString(),
          },
        });
      }
    });
    recurringGenerated.current = true;
  }, [state.financialRecords, isLoading, dispatch]);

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

// Helper function to generate unique IDs (still needed for local operations)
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
