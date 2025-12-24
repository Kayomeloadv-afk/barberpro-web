import { LoyaltyTier, LoyaltyTierConfig, Client, PointsTransaction } from '@/types';

// Configuração dos níveis de fidelidade
export const LOYALTY_TIERS: LoyaltyTierConfig[] = [
  {
    tier: 'bronze',
    name: 'Bronze',
    minPoints: 0,
    color: '#CD7F32',
    icon: 'star.fill',
    benefits: ['Acumule 1 ponto por R$1 gasto'],
    pointsMultiplier: 1,
  },
  {
    tier: 'silver',
    name: 'Prata',
    minPoints: 500,
    color: '#C0C0C0',
    icon: 'star.fill',
    benefits: ['Acumule 1.25 pontos por R$1 gasto', 'Prioridade no agendamento'],
    pointsMultiplier: 1.25,
  },
  {
    tier: 'gold',
    name: 'Ouro',
    minPoints: 1500,
    color: '#FFD700',
    icon: 'star.fill',
    benefits: ['Acumule 1.5 pontos por R$1 gasto', 'Prioridade no agendamento', '5% de desconto em serviços'],
    pointsMultiplier: 1.5,
  },
  {
    tier: 'diamond',
    name: 'Diamante',
    minPoints: 5000,
    color: '#B9F2FF',
    icon: 'star.fill',
    benefits: [
      'Acumule 2 pontos por R$1 gasto',
      'Prioridade máxima no agendamento',
      '10% de desconto em serviços',
      'Serviço de bebidas grátis',
    ],
    pointsMultiplier: 2,
  },
];

/**
 * Determina o nível de fidelidade baseado nos pontos totais acumulados
 */
export function getClientTier(totalPointsEarned: number): LoyaltyTierConfig {
  // Ordena do maior para o menor e encontra o primeiro que o cliente se qualifica
  const sortedTiers = [...LOYALTY_TIERS].sort((a, b) => b.minPoints - a.minPoints);
  
  for (const tier of sortedTiers) {
    if (totalPointsEarned >= tier.minPoints) {
      return tier;
    }
  }
  
  return LOYALTY_TIERS[0]; // Bronze como padrão
}

/**
 * Calcula pontos a serem ganhos baseado no valor gasto
 */
export function calculatePointsToEarn(
  amount: number,
  pointsPerReal: number,
  tierMultiplier: number
): number {
  return Math.floor(amount * pointsPerReal * tierMultiplier);
}

/**
 * Calcula o total de pontos ganhos pelo cliente (para determinar o nível)
 */
export function getTotalPointsEarned(
  transactions: PointsTransaction[],
  clientId: string
): number {
  return transactions
    .filter((t) => t.clientId === clientId && t.type === 'earned')
    .reduce((sum, t) => sum + t.points, 0);
}

/**
 * Calcula o saldo atual de pontos do cliente
 */
export function getPointsBalance(
  transactions: PointsTransaction[],
  clientId: string
): number {
  return transactions
    .filter((t) => t.clientId === clientId)
    .reduce((sum, t) => sum + t.points, 0);
}

/**
 * Calcula pontos necessários para o próximo nível
 */
export function getPointsToNextTier(totalPointsEarned: number): {
  nextTier: LoyaltyTierConfig | null;
  pointsNeeded: number;
  progress: number;
} {
  const currentTier = getClientTier(totalPointsEarned);
  const currentTierIndex = LOYALTY_TIERS.findIndex((t) => t.tier === currentTier.tier);
  
  if (currentTierIndex === LOYALTY_TIERS.length - 1) {
    // Já está no nível máximo
    return {
      nextTier: null,
      pointsNeeded: 0,
      progress: 100,
    };
  }
  
  const nextTier = LOYALTY_TIERS[currentTierIndex + 1];
  const pointsNeeded = nextTier.minPoints - totalPointsEarned;
  const pointsInCurrentRange = totalPointsEarned - currentTier.minPoints;
  const rangeSize = nextTier.minPoints - currentTier.minPoints;
  const progress = Math.min(100, Math.floor((pointsInCurrentRange / rangeSize) * 100));
  
  return {
    nextTier,
    pointsNeeded,
    progress,
  };
}

/**
 * Formata pontos para exibição
 */
export function formatPoints(points: number): string {
  if (points >= 1000) {
    return `${(points / 1000).toFixed(1)}k`;
  }
  return points.toString();
}

/**
 * Gera descrição da transação de pontos
 */
export function getTransactionDescription(
  type: PointsTransaction['type'],
  points: number,
  serviceName?: string,
  rewardName?: string
): string {
  switch (type) {
    case 'earned':
      return serviceName
        ? `Pontos ganhos - ${serviceName}`
        : `Pontos ganhos por atendimento`;
    case 'redeemed':
      return rewardName
        ? `Resgate - ${rewardName}`
        : `Pontos resgatados`;
    case 'expired':
      return `Pontos expirados`;
    case 'bonus':
      return `Bônus de pontos`;
    case 'adjusted':
      return points > 0 ? `Ajuste de pontos (crédito)` : `Ajuste de pontos (débito)`;
    default:
      return `Transação de pontos`;
  }
}

/**
 * Recompensas padrão sugeridas
 */
export const DEFAULT_REWARDS = [
  {
    name: 'Desconto de R$10',
    description: 'Ganhe R$10 de desconto no próximo atendimento',
    pointsCost: 100,
    type: 'discount' as const,
    discountValue: 10,
    discountType: 'fixed' as const,
  },
  {
    name: 'Desconto de R$25',
    description: 'Ganhe R$25 de desconto no próximo atendimento',
    pointsCost: 200,
    type: 'discount' as const,
    discountValue: 25,
    discountType: 'fixed' as const,
  },
  {
    name: '15% de Desconto',
    description: 'Ganhe 15% de desconto no próximo atendimento',
    pointsCost: 300,
    type: 'discount' as const,
    discountValue: 15,
    discountType: 'percentage' as const,
  },
  {
    name: 'Corte Grátis',
    description: 'Ganhe um corte de cabelo grátis',
    pointsCost: 500,
    type: 'free_service' as const,
  },
  {
    name: 'Combo Completo Grátis',
    description: 'Ganhe um combo de corte + barba grátis',
    pointsCost: 800,
    type: 'free_service' as const,
  },
];

/**
 * Valida se o cliente pode resgatar uma recompensa
 */
export function canRedeemReward(
  clientPoints: number,
  rewardCost: number
): { canRedeem: boolean; message: string } {
  if (clientPoints >= rewardCost) {
    return { canRedeem: true, message: 'Você pode resgatar esta recompensa!' };
  }
  
  const pointsNeeded = rewardCost - clientPoints;
  return {
    canRedeem: false,
    message: `Faltam ${pointsNeeded} pontos para resgatar`,
  };
}

/**
 * Calcula data de expiração do resgate (30 dias por padrão)
 */
export function getRedemptionExpirationDate(daysValid: number = 30): string {
  const date = new Date();
  date.setDate(date.getDate() + daysValid);
  return date.toISOString();
}
