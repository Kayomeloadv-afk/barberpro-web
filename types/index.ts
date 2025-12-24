// Barbeiro
export interface Barber {
  id: string;
  name: string;
  phone: string;
  email?: string;
  commissionRate: number; // percentual 0-100
  isActive: boolean;
  createdAt: string;
}

// Serviço
export interface Service {
  id: string;
  name: string;
  price: number;
  duration: number; // minutos
  isActive: boolean;
}

// Cliente
export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  createdAt: string;
}

// Status do Agendamento
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

// Agendamento
export interface Appointment {
  id: string;
  clientId: string;
  barberId: string;
  serviceIds: string[];
  date: string; // ISO date YYYY-MM-DD
  time: string; // HH:mm
  status: AppointmentStatus;
  totalPrice: number;
  notes?: string;
  createdAt: string;
}

// Tipo de Registro Financeiro
export type FinancialRecordType = 'income' | 'expense';

// Registro Financeiro
export interface FinancialRecord {
  id: string;
  type: FinancialRecordType;
  category: string;
  amount: number;
  description: string;
  appointmentId?: string;
  barberId?: string;
  date: string;
  createdAt: string;
}

// Status de Comissão
export type CommissionStatus = 'pending' | 'paid';

// Comissão
export interface Commission {
  id: string;
  barberId: string;
  period: string; // YYYY-MM
  totalSales: number;
  commissionRate: number;
  commissionAmount: number;
  status: CommissionStatus;
  paidAt?: string;
}

// Sócio (para distribuição de lucros)
export interface Partner {
  id: string;
  name: string;
  sharePercentage: number; // percentual 0-100
  isActive: boolean;
}

// Status de Distribuição
export type DistributionStatus = 'calculated' | 'distributed';

// Distribuição de Lucros
export interface ProfitDistribution {
  id: string;
  period: string; // YYYY-MM
  totalRevenue: number;
  totalExpenses: number;
  totalCommissions: number;
  netProfit: number;
  distributions: {
    partnerId: string;
    amount: number;
  }[];
  status: DistributionStatus;
  distributedAt?: string;
}

// Configurações da Barbearia
export interface ShopSettings {
  barbershopName: string;
  phone?: string;
  address?: string;
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  workDays: number[]; // 0-6 (domingo-sábado)
  slotDuration: number; // minutos
  currency: string; // BRL, USD, EUR
}

// Estado Global do App
export interface AppState {
  barbers: Barber[];
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
  financialRecords: FinancialRecord[];
  commissions: Commission[];
  partners: Partner[];
  profitDistributions: ProfitDistribution[];
  settings: ShopSettings;
}
