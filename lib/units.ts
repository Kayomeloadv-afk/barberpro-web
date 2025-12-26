import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BarbershopUnit,
  UnitMetrics,
  OwnerSettings,
  UnitAccess,
  UnitStatus,
  UnitType,
  UserRole,
  AppState,
} from '@/types';

// Chaves de armazenamento
const UNITS_KEY = '@barberpro_units';
const CURRENT_UNIT_KEY = '@barberpro_current_unit';
const OWNER_SETTINGS_KEY = '@barberpro_owner_settings';
const UNIT_ACCESS_KEY = '@barberpro_unit_access';
const UNIT_METRICS_KEY = '@barberpro_unit_metrics';

// ==================== GERENCIAMENTO DE UNIDADES ====================

/**
 * Obtém todas as unidades cadastradas
 */
export async function getUnits(): Promise<BarbershopUnit[]> {
  try {
    const unitsJson = await AsyncStorage.getItem(UNITS_KEY);
    if (unitsJson) {
      return JSON.parse(unitsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar unidades:', error);
  }
  return [];
}

/**
 * Salva todas as unidades
 */
export async function saveUnits(units: BarbershopUnit[]): Promise<void> {
  await AsyncStorage.setItem(UNITS_KEY, JSON.stringify(units));
}

/**
 * Obtém uma unidade pelo ID
 */
export async function getUnitById(unitId: string): Promise<BarbershopUnit | null> {
  const units = await getUnits();
  return units.find((u) => u.id === unitId) || null;
}

/**
 * Cria uma nova unidade
 */
export async function createUnit(
  unit: Omit<BarbershopUnit, 'id' | 'createdAt'>
): Promise<BarbershopUnit> {
  const units = await getUnits();
  const newUnit: BarbershopUnit = {
    ...unit,
    id: `unit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    createdAt: new Date().toISOString(),
  };
  units.push(newUnit);
  await saveUnits(units);
  return newUnit;
}

/**
 * Atualiza uma unidade existente
 */
export async function updateUnit(
  unitId: string,
  updates: Partial<BarbershopUnit>
): Promise<BarbershopUnit | null> {
  const units = await getUnits();
  const index = units.findIndex((u) => u.id === unitId);
  if (index === -1) return null;

  units[index] = { ...units[index], ...updates };
  await saveUnits(units);
  return units[index];
}

/**
 * Remove uma unidade
 */
export async function deleteUnit(unitId: string): Promise<boolean> {
  const units = await getUnits();
  const filtered = units.filter((u) => u.id !== unitId);
  if (filtered.length === units.length) return false;

  await saveUnits(filtered);
  
  // Limpar dados relacionados
  await removeUnitAccess(unitId);
  await removeUnitMetrics(unitId);
  
  return true;
}

/**
 * Altera o status de uma unidade
 */
export async function setUnitStatus(
  unitId: string,
  status: UnitStatus
): Promise<BarbershopUnit | null> {
  return updateUnit(unitId, { status });
}

// ==================== UNIDADE ATUAL ====================

/**
 * Obtém a unidade atualmente selecionada
 */
export async function getCurrentUnitId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(CURRENT_UNIT_KEY);
  } catch (error) {
    console.error('Erro ao obter unidade atual:', error);
    return null;
  }
}

/**
 * Define a unidade atual
 */
export async function setCurrentUnitId(unitId: string): Promise<void> {
  await AsyncStorage.setItem(CURRENT_UNIT_KEY, unitId);
}

/**
 * Limpa a unidade atual (volta para modo consolidado)
 */
export async function clearCurrentUnit(): Promise<void> {
  await AsyncStorage.removeItem(CURRENT_UNIT_KEY);
}

// ==================== CONFIGURAÇÕES DO PROPRIETÁRIO ====================

/**
 * Obtém configurações do proprietário
 */
export async function getOwnerSettings(): Promise<OwnerSettings | null> {
  try {
    const settingsJson = await AsyncStorage.getItem(OWNER_SETTINGS_KEY);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar configurações do proprietário:', error);
  }
  return null;
}

/**
 * Salva configurações do proprietário
 */
export async function saveOwnerSettings(settings: OwnerSettings): Promise<void> {
  await AsyncStorage.setItem(OWNER_SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Cria configurações padrão do proprietário
 */
export async function createDefaultOwnerSettings(ownerId: string): Promise<OwnerSettings> {
  const settings: OwnerSettings = {
    ownerId,
    showConsolidatedDashboard: true,
    notifyAllUnits: true,
    currency: 'BRL',
    createdAt: new Date().toISOString(),
  };
  await saveOwnerSettings(settings);
  return settings;
}

// ==================== CONTROLE DE ACESSO ====================

/**
 * Obtém todos os acessos de unidades
 */
export async function getUnitAccess(): Promise<UnitAccess[]> {
  try {
    const accessJson = await AsyncStorage.getItem(UNIT_ACCESS_KEY);
    if (accessJson) {
      return JSON.parse(accessJson);
    }
  } catch (error) {
    console.error('Erro ao carregar acessos:', error);
  }
  return [];
}

/**
 * Salva acessos de unidades
 */
export async function saveUnitAccess(access: UnitAccess[]): Promise<void> {
  await AsyncStorage.setItem(UNIT_ACCESS_KEY, JSON.stringify(access));
}

/**
 * Concede acesso a uma unidade para um usuário
 */
export async function grantUnitAccess(
  userId: string,
  unitId: string,
  role: UserRole,
  permissions: {
    canViewFinancials?: boolean;
    canEditSettings?: boolean;
    canManageStaff?: boolean;
  } = {}
): Promise<UnitAccess> {
  const allAccess = await getUnitAccess();
  
  // Remove acesso anterior se existir
  const filtered = allAccess.filter(
    (a) => !(a.userId === userId && a.unitId === unitId)
  );
  
  const newAccess: UnitAccess = {
    userId,
    unitId,
    role,
    canViewFinancials: permissions.canViewFinancials ?? role === 'manager',
    canEditSettings: permissions.canEditSettings ?? role === 'manager',
    canManageStaff: permissions.canManageStaff ?? role === 'manager',
    grantedAt: new Date().toISOString(),
  };
  
  filtered.push(newAccess);
  await saveUnitAccess(filtered);
  return newAccess;
}

/**
 * Revoga acesso de um usuário a uma unidade
 */
export async function revokeUnitAccess(
  userId: string,
  unitId: string
): Promise<boolean> {
  const allAccess = await getUnitAccess();
  const filtered = allAccess.filter(
    (a) => !(a.userId === userId && a.unitId === unitId)
  );
  if (filtered.length === allAccess.length) return false;
  
  await saveUnitAccess(filtered);
  return true;
}

/**
 * Obtém unidades que um usuário tem acesso
 */
export async function getUserUnits(userId: string): Promise<BarbershopUnit[]> {
  const allAccess = await getUnitAccess();
  const userAccess = allAccess.filter((a) => a.userId === userId);
  const unitIds = userAccess.map((a) => a.unitId);
  
  const units = await getUnits();
  return units.filter((u) => unitIds.includes(u.id));
}

/**
 * Verifica se um usuário tem acesso a uma unidade
 */
export async function hasUnitAccess(
  userId: string,
  unitId: string
): Promise<boolean> {
  const allAccess = await getUnitAccess();
  return allAccess.some((a) => a.userId === userId && a.unitId === unitId);
}

/**
 * Obtém as permissões de um usuário em uma unidade
 */
export async function getUserUnitPermissions(
  userId: string,
  unitId: string
): Promise<UnitAccess | null> {
  const allAccess = await getUnitAccess();
  return allAccess.find((a) => a.userId === userId && a.unitId === unitId) || null;
}

/**
 * Remove todos os acessos de uma unidade
 */
async function removeUnitAccess(unitId: string): Promise<void> {
  const allAccess = await getUnitAccess();
  const filtered = allAccess.filter((a) => a.unitId !== unitId);
  await saveUnitAccess(filtered);
}

// ==================== MÉTRICAS DE UNIDADES ====================

/**
 * Obtém todas as métricas de unidades
 */
export async function getUnitMetrics(): Promise<UnitMetrics[]> {
  try {
    const metricsJson = await AsyncStorage.getItem(UNIT_METRICS_KEY);
    if (metricsJson) {
      return JSON.parse(metricsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar métricas:', error);
  }
  return [];
}

/**
 * Salva métricas de unidades
 */
export async function saveUnitMetrics(metrics: UnitMetrics[]): Promise<void> {
  await AsyncStorage.setItem(UNIT_METRICS_KEY, JSON.stringify(metrics));
}

/**
 * Calcula métricas de uma unidade para um período
 */
export function calculateUnitMetrics(
  unitId: string,
  period: string,
  state: AppState
): UnitMetrics {
  const [year, month] = period.split('-').map(Number);
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  // Filtrar registros do período
  const periodAppointments = state.appointments.filter((a) => {
    const date = new Date(a.date);
    return date >= startDate && date <= endDate && a.status === 'completed';
  });

  const periodRecords = state.financialRecords.filter((r) => {
    const date = new Date(r.date);
    return date >= startDate && date <= endDate;
  });

  // Calcular métricas
  const totalRevenue = periodRecords
    .filter((r) => r.type === 'income')
    .reduce((sum, r) => sum + r.amount, 0);

  const totalExpenses = periodRecords
    .filter((r) => r.type === 'expense')
    .reduce((sum, r) => sum + r.amount, 0);

  const netProfit = totalRevenue - totalExpenses;

  const appointmentsCount = periodAppointments.length;

  // Novos clientes no período
  const newClientsCount = state.clients.filter((c) => {
    const date = new Date(c.createdAt);
    return date >= startDate && date <= endDate;
  }).length;

  // Ticket médio
  const averageTicket = appointmentsCount > 0
    ? periodAppointments.reduce((sum, a) => sum + a.totalPrice, 0) / appointmentsCount
    : 0;

  // Taxa de ocupação (simplificada)
  const workDays = state.settings.workDays.length;
  const daysInMonth = endDate.getDate();
  const workDaysInMonth = Math.floor((daysInMonth / 7) * workDays);
  const slotsPerDay = Math.floor(
    (parseInt(state.settings.closeTime) - parseInt(state.settings.openTime)) /
    (state.settings.slotDuration / 60)
  );
  const totalSlots = workDaysInMonth * slotsPerDay * state.barbers.length;
  const occupancyRate = totalSlots > 0 ? (appointmentsCount / totalSlots) * 100 : 0;

  // Top serviços
  const serviceCount: Record<string, { count: number; revenue: number }> = {};
  periodAppointments.forEach((a) => {
    a.serviceIds.forEach((sid) => {
      if (!serviceCount[sid]) {
        serviceCount[sid] = { count: 0, revenue: 0 };
      }
      serviceCount[sid].count++;
      const service = state.services.find((s) => s.id === sid);
      if (service) {
        serviceCount[sid].revenue += service.price;
      }
    });
  });
  const topServices = Object.entries(serviceCount)
    .map(([serviceId, data]) => ({ serviceId, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Top barbeiros
  const barberStats: Record<string, { revenue: number; appointmentsCount: number }> = {};
  periodAppointments.forEach((a) => {
    if (!barberStats[a.barberId]) {
      barberStats[a.barberId] = { revenue: 0, appointmentsCount: 0 };
    }
    barberStats[a.barberId].revenue += a.totalPrice;
    barberStats[a.barberId].appointmentsCount++;
  });
  const topBarbers = Object.entries(barberStats)
    .map(([barberId, data]) => ({ barberId, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    unitId,
    period,
    totalRevenue,
    totalExpenses,
    netProfit,
    appointmentsCount,
    newClientsCount,
    averageTicket,
    occupancyRate: Math.min(occupancyRate, 100),
    topServices,
    topBarbers,
  };
}

/**
 * Atualiza métricas de uma unidade
 */
export async function updateUnitMetrics(
  unitId: string,
  period: string,
  state: AppState
): Promise<UnitMetrics> {
  const metrics = await getUnitMetrics();
  const newMetrics = calculateUnitMetrics(unitId, period, state);
  
  // Remove métricas antigas do mesmo período/unidade
  const filtered = metrics.filter(
    (m) => !(m.unitId === unitId && m.period === period)
  );
  filtered.push(newMetrics);
  
  await saveUnitMetrics(filtered);
  return newMetrics;
}

/**
 * Obtém métricas consolidadas de todas as unidades
 */
export async function getConsolidatedMetrics(
  period: string
): Promise<{
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  totalAppointments: number;
  totalNewClients: number;
  averageTicket: number;
  unitBreakdown: { unitId: string; unitName: string; revenue: number; profit: number }[];
}> {
  const metrics = await getUnitMetrics();
  const units = await getUnits();
  const periodMetrics = metrics.filter((m) => m.period === period);

  const totalRevenue = periodMetrics.reduce((sum, m) => sum + m.totalRevenue, 0);
  const totalExpenses = periodMetrics.reduce((sum, m) => sum + m.totalExpenses, 0);
  const netProfit = totalRevenue - totalExpenses;
  const totalAppointments = periodMetrics.reduce((sum, m) => sum + m.appointmentsCount, 0);
  const totalNewClients = periodMetrics.reduce((sum, m) => sum + m.newClientsCount, 0);
  const averageTicket = totalAppointments > 0
    ? periodMetrics.reduce((sum, m) => sum + m.averageTicket * m.appointmentsCount, 0) / totalAppointments
    : 0;

  const unitBreakdown = periodMetrics.map((m) => {
    const unit = units.find((u) => u.id === m.unitId);
    return {
      unitId: m.unitId,
      unitName: unit?.name || 'Unidade Desconhecida',
      revenue: m.totalRevenue,
      profit: m.netProfit,
    };
  }).sort((a, b) => b.revenue - a.revenue);

  return {
    totalRevenue,
    totalExpenses,
    netProfit,
    totalAppointments,
    totalNewClients,
    averageTicket,
    unitBreakdown,
  };
}

/**
 * Remove métricas de uma unidade
 */
async function removeUnitMetrics(unitId: string): Promise<void> {
  const metrics = await getUnitMetrics();
  const filtered = metrics.filter((m) => m.unitId !== unitId);
  await saveUnitMetrics(filtered);
}

// ==================== UTILITÁRIOS ====================

/**
 * Verifica se o modo multi-unidades está ativo
 */
export async function isMultiUnitMode(): Promise<boolean> {
  const units = await getUnits();
  return units.length > 1;
}

/**
 * Obtém o nome da unidade atual
 */
export async function getCurrentUnitName(): Promise<string | null> {
  const unitId = await getCurrentUnitId();
  if (!unitId) return null;
  
  const unit = await getUnitById(unitId);
  return unit?.name || null;
}

/**
 * Inicializa a primeira unidade (para migração de dados existentes)
 */
export async function initializeFirstUnit(
  settings: {
    name: string;
    address: string;
    city: string;
    state: string;
    phone: string;
    openTime: string;
    closeTime: string;
    workDays: number[];
  }
): Promise<BarbershopUnit> {
  const units = await getUnits();
  if (units.length > 0) {
    return units[0]; // Já existe uma unidade
  }

  const unit = await createUnit({
    ...settings,
    type: 'owned',
    status: 'active',
  });

  await setCurrentUnitId(unit.id);
  return unit;
}

/**
 * Formata o endereço completo de uma unidade
 */
export function formatUnitAddress(unit: BarbershopUnit): string {
  const parts = [unit.address, unit.city, unit.state];
  if (unit.zipCode) {
    parts.push(`CEP: ${unit.zipCode}`);
  }
  return parts.filter(Boolean).join(', ');
}

/**
 * Obtém estatísticas rápidas de uma unidade
 */
export function getUnitQuickStats(metrics: UnitMetrics): {
  revenueFormatted: string;
  profitFormatted: string;
  profitMargin: string;
  appointmentsText: string;
} {
  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const profitMargin = metrics.totalRevenue > 0
    ? ((metrics.netProfit / metrics.totalRevenue) * 100).toFixed(1)
    : '0.0';

  return {
    revenueFormatted: formatCurrency(metrics.totalRevenue),
    profitFormatted: formatCurrency(metrics.netProfit),
    profitMargin: `${profitMargin}%`,
    appointmentsText: `${metrics.appointmentsCount} atendimentos`,
  };
}
