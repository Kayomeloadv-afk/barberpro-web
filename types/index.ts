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
  birthDate?: string; // data de nascimento YYYY-MM-DD
  notes?: string;
  loyaltyPoints?: number; // pontos de fidelidade acumulados
  referralCode?: string; // código único de indicação
  referredBy?: string; // ID do cliente que indicou
  birthdayBonusYear?: number; // ano em que recebeu o bônus de aniversário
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
  loyaltyEnabled?: boolean; // programa de fidelidade ativo
  pointsPerReal?: number; // pontos ganhos por R$1 gasto (padrão: 1)
  referralEnabled?: boolean; // programa de indicação ativo
  referralBonusPoints?: number; // pontos de bônus por indicação bem-sucedida (padrão: 100)
  referredBonusPoints?: number; // pontos de bônus para o indicado (padrão: 50)
  birthdayBonusEnabled?: boolean; // bônus de aniversário ativo
  birthdayBonusPoints?: number; // pontos de bônus no mês de aniversário (padrão: 200)
}

// Nível de Fidelidade
export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'diamond';

// Configuração de Nível de Fidelidade
export interface LoyaltyTierConfig {
  tier: LoyaltyTier;
  name: string;
  minPoints: number;
  color: string;
  icon: string;
  benefits: string[];
  pointsMultiplier: number; // multiplicador de pontos (ex: 1.5x para ouro)
}

// Recompensa de Fidelidade
export interface LoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  type: 'discount' | 'free_service' | 'gift';
  discountValue?: number; // valor do desconto em R$ ou %
  discountType?: 'fixed' | 'percentage';
  serviceId?: string; // serviço gratuito
  isActive: boolean;
}

// Tipo de Transação de Pontos
export type PointsTransactionType = 'earned' | 'redeemed' | 'expired' | 'bonus' | 'adjusted' | 'referral' | 'birthday';

// Transação de Pontos
export interface PointsTransaction {
  id: string;
  clientId: string;
  type: PointsTransactionType;
  points: number; // positivo para ganho, negativo para resgate
  description: string;
  appointmentId?: string;
  rewardId?: string;
  referralId?: string; // ID da indicação relacionada
  createdAt: string;
}

// Resgate de Recompensa
export interface RewardRedemption {
  id: string;
  clientId: string;
  rewardId: string;
  pointsUsed: number;
  status: 'pending' | 'used' | 'expired';
  usedAt?: string;
  expiresAt: string;
  createdAt: string;
}

// Status de Indicação
export type ReferralStatus = 'pending' | 'completed' | 'expired';

// Indicação
export interface Referral {
  id: string;
  referrerId: string; // cliente que indicou
  referredId: string; // cliente indicado
  status: ReferralStatus;
  referrerBonusAwarded: boolean; // bônus do indicador já foi dado
  referredBonusAwarded: boolean; // bônus do indicado já foi dado
  completedAt?: string; // quando o indicado fez o primeiro atendimento
  createdAt: string;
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
  loyaltyRewards: LoyaltyReward[];
  pointsTransactions: PointsTransaction[];
  rewardRedemptions: RewardRedemption[];
  referrals: Referral[];
  settings: ShopSettings;
}
