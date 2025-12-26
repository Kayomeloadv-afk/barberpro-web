import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UnitGoal,
  GoalProgress,
  GoalSettings,
  GoalHistory,
  ConsolidatedGoalsSummary,
  GoalType,
  GoalStatus,
} from '@/types';
import { getUnits, getUnitMetrics } from './units';

// Chaves de armazenamento
const GOALS_KEY = '@barberpro_goals';
const GOAL_SETTINGS_KEY = '@barberpro_goal_settings';
const GOAL_HISTORY_KEY = '@barberpro_goal_history';

// ==================== GERENCIAMENTO DE METAS ====================

/**
 * Obtém todas as metas
 */
export async function getGoals(): Promise<UnitGoal[]> {
  try {
    const goalsJson = await AsyncStorage.getItem(GOALS_KEY);
    if (goalsJson) {
      return JSON.parse(goalsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar metas:', error);
  }
  return [];
}

/**
 * Salva todas as metas
 */
export async function saveGoals(goals: UnitGoal[]): Promise<void> {
  await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}

/**
 * Obtém metas de uma unidade para um período
 */
export async function getUnitGoals(
  unitId: string,
  period?: string
): Promise<UnitGoal[]> {
  const goals = await getGoals();
  return goals.filter((g) => {
    if (g.unitId !== unitId) return false;
    if (period && g.period !== period) return false;
    return true;
  });
}

/**
 * Obtém uma meta específica
 */
export async function getGoalById(goalId: string): Promise<UnitGoal | null> {
  const goals = await getGoals();
  return goals.find((g) => g.id === goalId) || null;
}

/**
 * Cria uma nova meta
 */
export async function createGoal(
  goal: Omit<UnitGoal, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<UnitGoal> {
  const goals = await getGoals();
  
  // Verificar se já existe meta do mesmo tipo para o período
  const existing = goals.find(
    (g) => g.unitId === goal.unitId && g.period === goal.period && g.type === goal.type
  );
  if (existing) {
    throw new Error('Já existe uma meta deste tipo para este período');
  }

  const newGoal: UnitGoal = {
    ...goal,
    id: `goal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    status: goal.currentValue >= goal.targetValue ? 'achieved' : 'in_progress',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  goals.push(newGoal);
  await saveGoals(goals);
  return newGoal;
}

/**
 * Atualiza uma meta existente
 */
export async function updateGoal(
  goalId: string,
  updates: Partial<UnitGoal>
): Promise<UnitGoal | null> {
  const goals = await getGoals();
  const index = goals.findIndex((g) => g.id === goalId);
  if (index === -1) return null;

  // Atualizar status baseado no valor atual
  let status = goals[index].status;
  if (updates.currentValue !== undefined || updates.targetValue !== undefined) {
    const currentValue = updates.currentValue ?? goals[index].currentValue;
    const targetValue = updates.targetValue ?? goals[index].targetValue;
    
    if (currentValue >= targetValue) {
      status = 'achieved';
    } else {
      status = 'in_progress';
    }
  }

  goals[index] = {
    ...goals[index],
    ...updates,
    status,
    updatedAt: new Date().toISOString(),
  };

  await saveGoals(goals);
  return goals[index];
}

/**
 * Remove uma meta
 */
export async function deleteGoal(goalId: string): Promise<boolean> {
  const goals = await getGoals();
  const filtered = goals.filter((g) => g.id !== goalId);
  if (filtered.length === goals.length) return false;

  await saveGoals(filtered);
  return true;
}

/**
 * Atualiza o valor atual de uma meta
 */
export async function updateGoalProgress(
  unitId: string,
  period: string,
  type: GoalType,
  currentValue: number
): Promise<UnitGoal | null> {
  const goals = await getGoals();
  const goal = goals.find(
    (g) => g.unitId === unitId && g.period === period && g.type === type
  );
  
  if (!goal) return null;
  return updateGoal(goal.id, { currentValue });
}

// ==================== CÁLCULO DE PROGRESSO ====================

/**
 * Calcula o progresso de uma meta
 */
export function calculateGoalProgress(goal: UnitGoal): GoalProgress {
  const now = new Date();
  const [year, month] = goal.period.split('-').map(Number);
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 0);
  
  const totalDays = endOfMonth.getDate();
  const currentDay = now.getMonth() + 1 === month && now.getFullYear() === year
    ? now.getDate()
    : now > endOfMonth ? totalDays : 0;
  
  const daysRemaining = Math.max(0, totalDays - currentDay);
  const daysElapsed = currentDay;
  
  const percentageComplete = goal.targetValue > 0
    ? Math.min((goal.currentValue / goal.targetValue) * 100, 100)
    : 0;
  
  const remainingValue = Math.max(0, goal.targetValue - goal.currentValue);
  
  // Meta diária para atingir o objetivo
  const dailyTarget = daysRemaining > 0
    ? remainingValue / daysRemaining
    : 0;
  
  // Projeção baseada no ritmo atual
  const dailyAverage = daysElapsed > 0
    ? goal.currentValue / daysElapsed
    : 0;
  const projectedValue = dailyAverage * totalDays;
  
  // Verificar se está no ritmo
  const expectedProgress = (daysElapsed / totalDays) * goal.targetValue;
  const isOnTrack = goal.currentValue >= expectedProgress * 0.9; // 10% de tolerância
  
  // Determinar status
  let status: GoalStatus = goal.status;
  if (now > endOfMonth) {
    status = goal.currentValue >= goal.targetValue ? 'achieved' : 'failed';
  } else if (goal.currentValue >= goal.targetValue) {
    status = 'achieved';
  } else if (daysElapsed === 0) {
    status = 'not_started';
  } else {
    status = 'in_progress';
  }

  return {
    goalId: goal.id,
    unitId: goal.unitId,
    period: goal.period,
    type: goal.type,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    percentageComplete,
    remainingValue,
    daysRemaining,
    dailyTarget,
    projectedValue,
    isOnTrack,
    status,
  };
}

/**
 * Obtém o progresso de todas as metas de uma unidade
 */
export async function getUnitGoalsProgress(
  unitId: string,
  period: string
): Promise<GoalProgress[]> {
  const goals = await getUnitGoals(unitId, period);
  return goals.map(calculateGoalProgress);
}

// ==================== CONFIGURAÇÕES DE METAS ====================

/**
 * Obtém configurações de metas de uma unidade
 */
export async function getGoalSettings(unitId: string): Promise<GoalSettings | null> {
  try {
    const settingsJson = await AsyncStorage.getItem(`${GOAL_SETTINGS_KEY}_${unitId}`);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar configurações de metas:', error);
  }
  return null;
}

/**
 * Salva configurações de metas de uma unidade
 */
export async function saveGoalSettings(settings: GoalSettings): Promise<void> {
  await AsyncStorage.setItem(
    `${GOAL_SETTINGS_KEY}_${settings.unitId}`,
    JSON.stringify(settings)
  );
}

/**
 * Cria configurações padrão de metas
 */
export async function createDefaultGoalSettings(unitId: string): Promise<GoalSettings> {
  const settings: GoalSettings = {
    unitId,
    autoCreateMonthlyGoals: false,
    notifyOnMilestones: true,
    notifyWhenBehind: true,
  };
  await saveGoalSettings(settings);
  return settings;
}

// ==================== HISTÓRICO DE METAS ====================

/**
 * Obtém histórico de metas
 */
export async function getGoalHistory(): Promise<GoalHistory[]> {
  try {
    const historyJson = await AsyncStorage.getItem(GOAL_HISTORY_KEY);
    if (historyJson) {
      return JSON.parse(historyJson);
    }
  } catch (error) {
    console.error('Erro ao carregar histórico de metas:', error);
  }
  return [];
}

/**
 * Salva histórico de metas
 */
export async function saveGoalHistory(history: GoalHistory[]): Promise<void> {
  await AsyncStorage.setItem(GOAL_HISTORY_KEY, JSON.stringify(history));
}

/**
 * Arquiva metas de um período encerrado
 */
export async function archiveGoals(unitId: string, period: string): Promise<void> {
  const goals = await getUnitGoals(unitId, period);
  if (goals.length === 0) return;

  const history = await getGoalHistory();
  
  const entry: GoalHistory = {
    unitId,
    period,
    goals: goals.map((g) => {
      const progress = calculateGoalProgress(g);
      return {
        type: g.type,
        targetValue: g.targetValue,
        finalValue: g.currentValue,
        percentageAchieved: progress.percentageComplete,
        status: progress.status,
      };
    }),
  };

  // Remover entrada anterior se existir
  const filtered = history.filter(
    (h) => !(h.unitId === unitId && h.period === period)
  );
  filtered.push(entry);
  
  await saveGoalHistory(filtered);
}

/**
 * Obtém histórico de metas de uma unidade
 */
export async function getUnitGoalHistory(unitId: string): Promise<GoalHistory[]> {
  const history = await getGoalHistory();
  return history
    .filter((h) => h.unitId === unitId)
    .sort((a, b) => b.period.localeCompare(a.period));
}

// ==================== RESUMO CONSOLIDADO ====================

/**
 * Obtém resumo consolidado de metas de todas as unidades
 */
export async function getConsolidatedGoalsSummary(
  period: string
): Promise<ConsolidatedGoalsSummary> {
  const units = await getUnits();
  const goals = await getGoals();
  const periodGoals = goals.filter((g) => g.period === period);

  let totalRevenueTarget = 0;
  let totalRevenueCurrent = 0;
  let totalAppointmentsTarget = 0;
  let totalAppointmentsCurrent = 0;
  let unitsOnTrack = 0;
  let unitsBehind = 0;
  let unitsAchieved = 0;

  const unitBreakdown: ConsolidatedGoalsSummary['unitBreakdown'] = [];

  for (const unit of units) {
    const unitGoals = periodGoals.filter((g) => g.unitId === unit.id);
    const revenueGoal = unitGoals.find((g) => g.type === 'revenue');
    const appointmentsGoal = unitGoals.find((g) => g.type === 'appointments');

    if (revenueGoal) {
      totalRevenueTarget += revenueGoal.targetValue;
      totalRevenueCurrent += revenueGoal.currentValue;

      const progress = calculateGoalProgress(revenueGoal);
      
      if (progress.status === 'achieved') {
        unitsAchieved++;
      } else if (progress.isOnTrack) {
        unitsOnTrack++;
      } else {
        unitsBehind++;
      }

      unitBreakdown.push({
        unitId: unit.id,
        unitName: unit.name,
        revenueTarget: revenueGoal.targetValue,
        revenueCurrent: revenueGoal.currentValue,
        revenuePercentage: progress.percentageComplete,
        isOnTrack: progress.isOnTrack,
      });
    }

    if (appointmentsGoal) {
      totalAppointmentsTarget += appointmentsGoal.targetValue;
      totalAppointmentsCurrent += appointmentsGoal.currentValue;
    }
  }

  const totalRevenuePercentage = totalRevenueTarget > 0
    ? (totalRevenueCurrent / totalRevenueTarget) * 100
    : 0;

  const totalAppointmentsPercentage = totalAppointmentsTarget > 0
    ? (totalAppointmentsCurrent / totalAppointmentsTarget) * 100
    : 0;

  return {
    period,
    totalRevenueTarget,
    totalRevenueCurrent,
    totalRevenuePercentage,
    totalAppointmentsTarget,
    totalAppointmentsCurrent,
    totalAppointmentsPercentage,
    unitsOnTrack,
    unitsBehind,
    unitsAchieved,
    unitBreakdown: unitBreakdown.sort((a, b) => b.revenuePercentage - a.revenuePercentage),
  };
}

// ==================== UTILITÁRIOS ====================

/**
 * Obtém o nome do tipo de meta
 */
export function getGoalTypeName(type: GoalType): string {
  switch (type) {
    case 'revenue':
      return 'Faturamento';
    case 'appointments':
      return 'Atendimentos';
    case 'new_clients':
      return 'Novos Clientes';
    case 'average_ticket':
      return 'Ticket Médio';
    default:
      return type;
  }
}

/**
 * Obtém o ícone do tipo de meta
 */
export function getGoalTypeIcon(type: GoalType): string {
  switch (type) {
    case 'revenue':
      return 'dollarsign.circle.fill';
    case 'appointments':
      return 'calendar';
    case 'new_clients':
      return 'person.badge.plus';
    case 'average_ticket':
      return 'chart.bar.fill';
    default:
      return 'star.fill';
  }
}

/**
 * Obtém a cor do status da meta
 */
export function getGoalStatusColor(status: GoalStatus): string {
  switch (status) {
    case 'achieved':
      return 'success';
    case 'in_progress':
      return 'primary';
    case 'failed':
      return 'error';
    case 'not_started':
      return 'muted';
    default:
      return 'muted';
  }
}

/**
 * Obtém o nome do status da meta
 */
export function getGoalStatusName(status: GoalStatus): string {
  switch (status) {
    case 'achieved':
      return 'Atingida';
    case 'in_progress':
      return 'Em Andamento';
    case 'failed':
      return 'Não Atingida';
    case 'not_started':
      return 'Não Iniciada';
    default:
      return status;
  }
}

/**
 * Formata valor de meta baseado no tipo
 */
export function formatGoalValue(value: number, type: GoalType): string {
  switch (type) {
    case 'revenue':
    case 'average_ticket':
      return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      });
    case 'appointments':
    case 'new_clients':
      return value.toLocaleString('pt-BR');
    default:
      return value.toString();
  }
}

/**
 * Verifica se deve notificar sobre milestone
 */
export function checkMilestone(
  previousPercentage: number,
  currentPercentage: number
): number | null {
  const milestones = [50, 75, 100];
  
  for (const milestone of milestones) {
    if (previousPercentage < milestone && currentPercentage >= milestone) {
      return milestone;
    }
  }
  
  return null;
}

/**
 * Cria metas padrão para um novo mês
 */
export async function createDefaultMonthlyGoals(
  unitId: string,
  period: string
): Promise<UnitGoal[]> {
  const settings = await getGoalSettings(unitId);
  if (!settings || !settings.autoCreateMonthlyGoals) {
    return [];
  }

  const createdGoals: UnitGoal[] = [];

  if (settings.defaultRevenueGoal) {
    const goal = await createGoal({
      unitId,
      type: 'revenue',
      period,
      targetValue: settings.defaultRevenueGoal,
      currentValue: 0,
    });
    createdGoals.push(goal);
  }

  if (settings.defaultAppointmentsGoal) {
    const goal = await createGoal({
      unitId,
      type: 'appointments',
      period,
      targetValue: settings.defaultAppointmentsGoal,
      currentValue: 0,
    });
    createdGoals.push(goal);
  }

  if (settings.defaultNewClientsGoal) {
    const goal = await createGoal({
      unitId,
      type: 'new_clients',
      period,
      targetValue: settings.defaultNewClientsGoal,
      currentValue: 0,
    });
    createdGoals.push(goal);
  }

  return createdGoals;
}

/**
 * Sincroniza valores atuais das metas com métricas reais
 */
export async function syncGoalsWithMetrics(
  unitId: string,
  period: string,
  metrics: {
    revenue: number;
    appointments: number;
    newClients: number;
    averageTicket: number;
  }
): Promise<void> {
  const goals = await getUnitGoals(unitId, period);

  for (const goal of goals) {
    let currentValue = 0;
    
    switch (goal.type) {
      case 'revenue':
        currentValue = metrics.revenue;
        break;
      case 'appointments':
        currentValue = metrics.appointments;
        break;
      case 'new_clients':
        currentValue = metrics.newClients;
        break;
      case 'average_ticket':
        currentValue = metrics.averageTicket;
        break;
    }

    if (currentValue !== goal.currentValue) {
      await updateGoal(goal.id, { currentValue });
    }
  }
}
