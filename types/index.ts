// Tipos de Perfil de Acesso
export type UserRole = 'manager' | 'assistant' | 'barber';

// Usuário do Sistema
export interface User {
  id: string;
  name: string;
  role: UserRole;
  pin: string; // PIN de 4 dígitos para acesso
  barberId?: string; // vinculado ao barbeiro (se role === 'barber')
  isActive: boolean;
  createdAt: string;
}

// Especialidade do Barbeiro
export type BarberSpecialty = 'corte_masculino' | 'barba' | 'degrade' | 'navalhado' | 'coloracao' | 'tratamento_capilar' | 'design_sobrancelha' | 'infantil';

// Barbeiro
export interface Barber {
  id: string;
  name: string;
  phone: string;
  email?: string;
  photoUrl?: string; // URL da foto do barbeiro
  bio?: string; // Biografia/descricao do barbeiro
  specialties?: BarberSpecialty[]; // Especialidades do barbeiro
  yearsExperience?: number; // Anos de experiencia
  instagram?: string; // @usuario do Instagram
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
  photoUrl?: string; // URL da foto do cliente
  instagramHandle?: string; // @usuario do Instagram
  instagramPhotoUrl?: string; // foto do perfil do Instagram
  instagramAnalysis?: InstagramAnalysis; // análise do perfil por IA
  otherSocialMedia?: SocialMediaLink[]; // outras redes sociais
  notes?: string;
  loyaltyPoints?: number; // pontos de fidelidade acumulados
  referralCode?: string; // código único de indicação
  referredBy?: string; // ID do cliente que indicou
  birthdayBonusYear?: number; // ano em que recebeu o bônus de aniversário
  createdAt: string;
}

// Link de Rede Social
export interface SocialMediaLink {
  platform: 'facebook' | 'twitter' | 'tiktok' | 'youtube' | 'other';
  handle: string;
  url?: string;
}

// Análise do Perfil Instagram por IA
export interface InstagramAnalysis {
  analyzedAt: string;
  styles: string[]; // ex: ['moderno', 'clássico', 'ousado']
  suggestedHaircuts: string[]; // cortes sugeridos
  notes: string; // observações da análise
  confidence: number; // 0-1 confiança da análise
}

// Categoria de Corte
export type HaircutCategory = 'degradê' | 'undercut' | 'pompadour' | 'fade' | 'clássico' | 'moderno' | 'barba' | 'outro';

// Foto de Corte / Portfólio
export interface HaircutPhoto {
  id: string;
  photoUrl: string; // URL da foto em base64 ou arquivo local
  clientId?: string; // cliente associado (opcional)
  barberId: string; // barbeiro que fez o corte
  appointmentId?: string; // agendamento associado (opcional)
  category: HaircutCategory;
  tags: string[]; // tags adicionais
  description?: string; // descrição do corte
  isFeatured: boolean; // destaque no portfólio
  createdAt: string;
}

// Status do Agendamento
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

// Intervalo de Recorrência
export type RecurrenceInterval = 'weekly' | 'biweekly' | 'triweekly' | 'monthly';

// Agendamento Recorrente
export interface RecurringAppointment {
  id: string;
  clientId: string;
  barberId: string;
  serviceIds: string[];
  time: string; // HH:mm
  dayOfWeek: number; // 0-6 (domingo-sábado)
  interval: RecurrenceInterval;
  totalPrice: number;
  notes?: string;
  startDate: string; // data de início YYYY-MM-DD
  endDate?: string; // data de término opcional YYYY-MM-DD
  isActive: boolean;
  createdAt: string;
}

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
  recurringId?: string; // ID do agendamento recorrente (se fizer parte de uma série)
  createdAt: string;
}

// Tipo de Registro Financeiro
export type FinancialRecordType = 'income' | 'expense';

// Método de Pagamento
export type PaymentMethod = 'cash' | 'card' | 'pix' | 'stripe' | 'other';

// Registro Financeiro
// Tipo de Recorrência de Despesa
export type RecurrenceType = 'none' | 'weekly' | 'monthly' | 'yearly';

export interface FinancialRecord {
  id: string;
  type: FinancialRecordType;
  category: string;
  amount: number;
  description: string;
  appointmentId?: string;
  barberId?: string;
  paymentMethod?: PaymentMethod;
  paymentLinkId?: string;
  date: string;
  createdAt: string;
  // Campos para despesas fixas/recorrentes
  isRecurring?: boolean;
  recurrenceType?: RecurrenceType;
  recurrenceEndDate?: string; // Data de término da recorrência (opcional)
  parentRecordId?: string; // ID do registro original (para registros gerados automaticamente)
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

// Horário de um dia específico
export interface DaySchedule {
  isOpen: boolean;
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  isHoliday?: boolean; // se é feriado/dia especial
}

// Configurações da Barbearia
export interface ShopSettings {
  barbershopName: string;
  logoUrl?: string; // URL da logomarca da barbearia
  phone?: string;
  address?: string;
  openTime: string; // HH:mm (horário padrão)
  closeTime: string; // HH:mm (horário padrão)
  workDays: number[]; // 0-6 (domingo-sábado)
  // Horários por dia da semana (0=domingo, 6=sábado)
  weekSchedule?: Record<number, DaySchedule>;
  slotDuration: number; // minutos
  currency: string; // BRL, USD, EUR
  loyaltyEnabled?: boolean; // programa de fidelidade ativo
  pointsPerReal?: number; // pontos ganhos por R$1 gasto (padrão: 1)
  referralEnabled?: boolean; // programa de indicação ativo
  referralBonusPoints?: number; // pontos de bônus por indicação bem-sucedida (padrão: 100)
  referredBonusPoints?: number; // pontos de bônus para o indicado (padrão: 50)
  birthdayBonusEnabled?: boolean; // bônus de aniversário ativo
  birthdayBonusPoints?: number; // pontos de bônus no mês de aniversário (padrão: 200)
  // Personalização de Cores
  customColors?: CustomColors;
}

// Cores Personalizadas do Tema
export interface CustomColors {
  primary?: string; // Cor principal/destaque
  accent?: string; // Cor de acento secundária
  success?: string; // Cor de sucesso
  warning?: string; // Cor de aviso
  error?: string; // Cor de erro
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

// Avaliação de Serviço
export interface ServiceReview {
  id: string;
  appointmentId: string;
  clientId: string;
  barberId: string;
  rating: number; // 1-5 estrelas
  comment?: string;
  serviceQuality: number; // 1-5
  punctuality: number; // 1-5
  cleanliness: number; // 1-5
  wouldRecommend: boolean;
  createdAt: string;
}

// Status da Lista de Espera
export type WaitlistStatus = 'waiting' | 'notified' | 'converted' | 'expired' | 'cancelled';

// Prioridade na Lista de Espera
export type WaitlistPriority = 'normal' | 'high' | 'vip';

// Entrada na Lista de Espera
export interface WaitlistEntry {
  id: string;
  clientId: string;
  barberId?: string; // barbeiro preferido (opcional)
  serviceIds: string[];
  preferredDate: string; // data preferida YYYY-MM-DD
  preferredTimeStart?: string; // horário inicial preferido HH:mm
  preferredTimeEnd?: string; // horário final preferido HH:mm
  flexibleDate?: boolean; // aceita outras datas próximas
  flexibleBarber?: boolean; // aceita outro barbeiro
  status: WaitlistStatus;
  priority: WaitlistPriority;
  notes?: string;
  notifiedAt?: string; // quando foi notificado
  convertedAppointmentId?: string; // ID do agendamento criado
  expiresAt: string; // data de expiração
  createdAt: string;
}

// Estado Global do App
export interface AppState {
  users: User[];
  currentUser?: User; // usuário logado atualmente
  barbers: Barber[];
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
  recurringAppointments: RecurringAppointment[];
  financialRecords: FinancialRecord[];
  commissions: Commission[];
  partners: Partner[];
  profitDistributions: ProfitDistribution[];
  loyaltyRewards: LoyaltyReward[];
  pointsTransactions: PointsTransaction[];
  rewardRedemptions: RewardRedemption[];
  referrals: Referral[];
  haircutPhotos: HaircutPhoto[];
  serviceReviews: ServiceReview[];
  waitlist: WaitlistEntry[];
  settings: ShopSettings;
}


// ==================== MÚLTIPLAS UNIDADES ====================

// Tipo de Unidade
export type UnitType = 'owned' | 'franchise';

// Status da Unidade
export type UnitStatus = 'active' | 'inactive' | 'pending';

// Unidade de Barbearia
export interface BarbershopUnit {
  id: string;
  name: string; // Nome da unidade (ex: "Barbearia Centro", "Barbearia Shopping")
  type: UnitType;
  status: UnitStatus;
  address: string;
  city: string;
  state: string;
  zipCode?: string;
  phone: string;
  email?: string;
  logoUrl?: string; // Logo específica da unidade (opcional)
  managerId?: string; // ID do gerente responsável pela unidade
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  workDays: number[]; // 0-6 (domingo-sábado)
  createdAt: string;
}

// Métricas de Unidade (para dashboard consolidado)
export interface UnitMetrics {
  unitId: string;
  period: string; // YYYY-MM
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  appointmentsCount: number;
  newClientsCount: number;
  averageTicket: number;
  occupancyRate: number; // taxa de ocupação 0-100
  topServices: { serviceId: string; count: number; revenue: number }[];
  topBarbers: { barberId: string; revenue: number; appointmentsCount: number }[];
}

// Configurações do Proprietário (multi-unidades)
export interface OwnerSettings {
  ownerId: string;
  defaultUnitId?: string; // unidade padrão ao abrir o app
  showConsolidatedDashboard: boolean; // mostrar dashboard consolidado por padrão
  notifyAllUnits: boolean; // receber notificações de todas as unidades
  currency: string;
  createdAt: string;
}

// Permissão de Acesso à Unidade
export interface UnitAccess {
  userId: string;
  unitId: string;
  role: UserRole;
  canViewFinancials: boolean;
  canEditSettings: boolean;
  canManageStaff: boolean;
  grantedAt: string;
}

// Estado Global Estendido para Multi-Unidades
export interface MultiUnitAppState extends AppState {
  units: BarbershopUnit[];
  currentUnitId?: string; // unidade ativa no momento
  unitMetrics: UnitMetrics[];
  ownerSettings?: OwnerSettings;
  unitAccess: UnitAccess[];
  isMultiUnitMode: boolean; // se o usuário tem acesso a múltiplas unidades
}


// ==================== METAS POR UNIDADE ====================

// Tipo de Meta
export type GoalType = 'revenue' | 'appointments' | 'new_clients' | 'average_ticket';

// Status da Meta
export type GoalStatus = 'not_started' | 'in_progress' | 'achieved' | 'failed';

// Meta de Unidade
export interface UnitGoal {
  id: string;
  unitId: string;
  type: GoalType;
  period: string; // YYYY-MM
  targetValue: number;
  currentValue: number;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

// Progresso da Meta
export interface GoalProgress {
  goalId: string;
  unitId: string;
  period: string;
  type: GoalType;
  targetValue: number;
  currentValue: number;
  percentageComplete: number;
  remainingValue: number;
  daysRemaining: number;
  dailyTarget: number; // Meta diária para atingir o objetivo
  projectedValue: number; // Projeção baseada no ritmo atual
  isOnTrack: boolean; // Se está no ritmo para atingir a meta
  status: GoalStatus;
}

// Configurações de Metas
export interface GoalSettings {
  unitId: string;
  autoCreateMonthlyGoals: boolean;
  defaultRevenueGoal?: number;
  defaultAppointmentsGoal?: number;
  defaultNewClientsGoal?: number;
  notifyOnMilestones: boolean; // Notificar em 50%, 75%, 100%
  notifyWhenBehind: boolean; // Notificar quando estiver abaixo do esperado
}

// Histórico de Metas
export interface GoalHistory {
  unitId: string;
  period: string;
  goals: {
    type: GoalType;
    targetValue: number;
    finalValue: number;
    percentageAchieved: number;
    status: GoalStatus;
  }[];
}

// Resumo de Metas Consolidado
export interface ConsolidatedGoalsSummary {
  period: string;
  totalRevenueTarget: number;
  totalRevenueCurrent: number;
  totalRevenuePercentage: number;
  totalAppointmentsTarget: number;
  totalAppointmentsCurrent: number;
  totalAppointmentsPercentage: number;
  unitsOnTrack: number;
  unitsBehind: number;
  unitsAchieved: number;
  unitBreakdown: {
    unitId: string;
    unitName: string;
    revenueTarget: number;
    revenueCurrent: number;
    revenuePercentage: number;
    isOnTrack: boolean;
  }[];
}


// ==================== CONTROLE DE ESTOQUE ====================

// Categoria de Produto
export type ProductCategory = 
  | 'pomade'      // Pomadas
  | 'shampoo'     // Shampoos
  | 'conditioner' // Condicionadores
  | 'beard'       // Produtos para barba
  | 'aftershave'  // Pós-barba
  | 'accessories' // Acessórios (pentes, escovas)
  | 'other';      // Outros

// Status do Produto
export type ProductStatus = 'active' | 'inactive' | 'discontinued';

// Produto
export interface Product {
  id: string;
  unitId?: string; // Se vazio, produto é global (todas unidades)
  name: string;
  description?: string;
  category: ProductCategory;
  brand?: string;
  sku?: string; // Código de barras ou SKU
  costPrice: number; // Preço de custo
  salePrice: number; // Preço de venda
  currentStock: number;
  minStock: number; // Estoque mínimo para alerta
  maxStock?: number; // Estoque máximo
  status: ProductStatus;
  imageUrl?: string;
  supplier?: string;
  createdAt: string;
  updatedAt: string;
}

// Tipo de Movimentação
export type MovementType = 
  | 'purchase'    // Compra/Entrada
  | 'sale'        // Venda
  | 'adjustment'  // Ajuste de inventário
  | 'transfer_in' // Transferência entrada
  | 'transfer_out'// Transferência saída
  | 'loss'        // Perda/Avaria
  | 'return';     // Devolução

// Movimentação de Estoque
export interface StockMovement {
  id: string;
  productId: string;
  unitId: string;
  type: MovementType;
  quantity: number; // Positivo para entrada, negativo para saída
  previousStock: number;
  newStock: number;
  unitCost?: number; // Custo unitário na movimentação
  totalCost?: number;
  reason?: string;
  referenceId?: string; // ID do agendamento, pedido, etc.
  referenceType?: 'appointment' | 'order' | 'transfer';
  transferToUnitId?: string; // Para transferências
  createdBy?: string;
  createdAt: string;
}

// Alerta de Estoque
export interface StockAlert {
  id: string;
  productId: string;
  unitId: string;
  type: 'low_stock' | 'out_of_stock' | 'overstock';
  currentStock: number;
  threshold: number;
  isRead: boolean;
  createdAt: string;
}

// Resumo de Estoque por Unidade
export interface UnitStockSummary {
  unitId: string;
  totalProducts: number;
  totalValue: number; // Valor total em estoque (custo)
  totalSaleValue: number; // Valor total em estoque (venda)
  lowStockCount: number;
  outOfStockCount: number;
  recentMovements: number; // Movimentações nos últimos 7 dias
}

// Resumo de Estoque Consolidado
export interface ConsolidatedStockSummary {
  totalProducts: number;
  totalUnits: number;
  totalStockValue: number;
  totalSaleValue: number;
  lowStockAlerts: number;
  outOfStockAlerts: number;
  topSellingProducts: {
    productId: string;
    productName: string;
    totalSold: number;
    revenue: number;
  }[];
  unitBreakdown: UnitStockSummary[];
}

// Filtros de Produtos
export interface ProductFilters {
  category?: ProductCategory;
  status?: ProductStatus;
  unitId?: string;
  lowStockOnly?: boolean;
  searchQuery?: string;
}

// Pedido de Compra (para reposição)
export interface PurchaseOrder {
  id: string;
  unitId: string;
  supplier?: string;
  status: 'draft' | 'pending' | 'ordered' | 'received' | 'cancelled';
  items: {
    productId: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
  }[];
  totalAmount: number;
  notes?: string;
  expectedDate?: string;
  receivedDate?: string;
  createdAt: string;
  updatedAt: string;
}

// Configurações de Estoque
export interface InventorySettings {
  unitId: string;
  lowStockAlertEnabled: boolean;
  lowStockEmailNotification: boolean;
  autoReorderEnabled: boolean;
  defaultMinStock: number;
  trackCostPrice: boolean;
}



// ==================== RASTREAMENTO DE CONVERSÕES ====================

/**
 * Fonte/origem do agendamento
 */
export type BookingSource = 
  | 'direct'        // Agendamento direto no app
  | 'online_link'   // Link de agendamento online
  | 'whatsapp'      // Via WhatsApp
  | 'referral'      // Via código de indicação
  | 'qr_code'       // Via QR Code
  | 'social_media'  // Redes sociais
  | 'instagram'     // Instagram
  | 'facebook'      // Facebook
  | 'google'        // Google Meu Negócio
  | 'other';        // Outras fontes

/**
 * Tipo de evento de rastreamento
 */
export type TrackingEventType = 
  | 'page_view'
  | 'link_click'
  | 'booking_started'
  | 'booking_completed'
  | 'referral_used'
  | 'link_shared';

/**
 * Evento de rastreamento
 */
export interface TrackingEvent {
  id: string;
  type: TrackingEventType;
  source: BookingSource;
  timestamp: string;
  sessionId: string;
  userId?: string;
  unitId?: string;
  metadata?: {
    referralCode?: string;
    campaignId?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    linkId?: string;
    barberId?: string;
    serviceIds?: string[];
    appointmentId?: string;
    revenue?: number;
  };
}

/**
 * Link rastreável
 */
export interface TrackedLink {
  id: string;
  name: string;
  shortCode: string;
  fullUrl: string;
  source: BookingSource;
  unitId?: string;
  campaignId?: string;
  clicks: number;
  uniqueClicks: number;
  conversions: number;
  revenue: number;
  isActive: boolean;
  expiresAt?: string;
  createdAt: string;
}

/**
 * Campanha de marketing
 */
export interface MarketingCampaign {
  id: string;
  name: string;
  description?: string;
  source: BookingSource;
  unitId?: string;
  startDate: string;
  endDate?: string;
  budget?: number;
  spent?: number;
  isActive: boolean;
  links: string[];
  createdAt: string;
}

/**
 * Métricas de conversão
 */
export interface ConversionMetrics {
  totalVisits: number;
  uniqueVisitors: number;
  bookingsStarted: number;
  bookingsCompleted: number;
  conversionRate: number;
  averageTimeToConvert: number;
  revenueGenerated: number;
  costPerAcquisition?: number;
}

/**
 * Métricas por fonte
 */
export interface SourceMetrics {
  source: BookingSource;
  sourceName: string;
  metrics: ConversionMetrics;
  trend: 'up' | 'down' | 'stable';
  percentChange: number;
}

/**
 * Relatório de conversões
 */
export interface ConversionReport {
  period: {
    start: string;
    end: string;
  };
  overall: ConversionMetrics;
  bySource: SourceMetrics[];
  topReferrers: {
    clientId: string;
    clientName: string;
    conversions: number;
    revenue: number;
  }[];
  topCampaigns: {
    campaignId: string;
    campaignName: string;
    conversions: number;
    revenue: number;
    roi?: number;
  }[];
  dailyTrend: {
    date: string;
    visits: number;
    conversions: number;
    revenue: number;
  }[];
}

/**
 * Sessão de visitante
 */
export interface VisitorSession {
  id: string;
  startedAt: string;
  lastActivityAt: string;
  source: BookingSource;
  referralCode?: string;
  linkId?: string;
  utmParams?: {
    source?: string;
    medium?: string;
    campaign?: string;
    term?: string;
    content?: string;
  };
  events: string[];
  convertedToBooking: boolean;
  bookingId?: string;
  revenue?: number;
}

/**
 * Configurações de Analytics
 */
export interface AnalyticsSettings {
  trackingEnabled: boolean;
  sessionTimeout: number; // Em minutos
  excludeInternalTraffic: boolean;
  retentionDays: number;
  notifyOnConversion: boolean;
  dailyReportEnabled: boolean;
  weeklyReportEnabled: boolean;
}


// ==================== TESTES A/B ====================

/**
 * Variante de um teste A/B
 */
export interface ABVariant {
  id: string;
  name: string; // Ex: "Variante A", "Variante B"
  // Configurações de aparência
  buttonText: string; // Texto do botão de agendamento
  buttonColor: string; // Cor do botão
  headlineText: string; // Título principal
  subheadlineText: string; // Subtítulo
  backgroundColor?: string; // Cor de fundo
  accentColor?: string; // Cor de destaque
  // Métricas
  impressions: number; // Visualizações
  clicks: number; // Cliques no link
  conversions: number; // Agendamentos concluídos
  revenue: number; // Receita gerada
  // Distribuição
  weight: number; // Peso para distribuição (0-100)
}

/**
 * Status do teste A/B
 */
export type ABTestStatus = 'draft' | 'running' | 'paused' | 'completed';

/**
 * Teste A/B completo
 */
export interface ABTest {
  id: string;
  name: string;
  description?: string;
  status: ABTestStatus;
  // Variantes
  variants: ABVariant[];
  // Configurações
  targetSampleSize?: number; // Tamanho da amostra desejado
  confidenceLevel: number; // Nível de confiança (ex: 95)
  // Resultados
  winningVariantId?: string; // ID da variante vencedora
  // Datas
  startedAt?: string;
  endedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Resultado estatístico de um teste A/B
 */
export interface ABTestResult {
  testId: string;
  // Métricas por variante
  variantResults: {
    variantId: string;
    conversionRate: number; // Taxa de conversão (%)
    confidenceInterval: [number, number]; // Intervalo de confiança
    improvement?: number; // Melhoria em relação ao controle (%)
    isWinner: boolean;
    isStatisticallySignificant: boolean;
  }[];
  // Métricas gerais
  totalImpressions: number;
  totalConversions: number;
  overallConversionRate: number;
  // Significância
  pValue?: number;
  isSignificant: boolean;
  recommendedAction: 'continue' | 'declare_winner' | 'no_difference';
}

/**
 * Sessão de usuário em teste A/B
 */
export interface ABSession {
  id: string;
  testId: string;
  variantId: string;
  deviceId: string;
  // Eventos
  impressionAt: string;
  clickedAt?: string;
  convertedAt?: string;
  // Dados
  appointmentId?: string;
  revenue?: number;
}


/**
 * Configurações de notificações para testes A/B
 */
export interface ABTestNotificationSettings {
  enabled: boolean; // Notificações ativadas
  notifyOnSignificance: boolean; // Notificar quando atingir significância
  notifyOnMilestone: boolean; // Notificar em marcos (100, 500, 1000 impressões)
  notifyOnCompletion: boolean; // Notificar quando teste for concluído
  significanceThreshold: number; // Limiar de p-value (padrão: 0.05)
  minimumSampleSize: number; // Tamanho mínimo de amostra antes de notificar
}

/**
 * Tipo de notificação de teste A/B
 */
export type ABTestNotificationType = 
  | 'significance_reached' // Significância estatística atingida
  | 'milestone_reached' // Marco de impressões atingido
  | 'test_completed' // Teste concluído
  | 'winner_declared' // Vencedor declarado
  | 'no_difference'; // Sem diferença significativa

/**
 * Notificação de teste A/B
 */
export interface ABTestNotification {
  id: string;
  testId: string;
  testName: string;
  type: ABTestNotificationType;
  title: string;
  body: string;
  // Dados do resultado
  winningVariantName?: string;
  conversionRateImprovement?: number; // Melhoria percentual
  pValue?: number;
  confidenceLevel?: number;
  // Status
  read: boolean;
  sentAt: string;
  readAt?: string;
}
