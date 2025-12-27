import { Client, Referral, PointsTransaction, Appointment } from '@/types';

/**
 * Gera um código de indicação único para o cliente
 * Formato: NOME + 4 caracteres aleatórios (ex: JOAO1A2B)
 */
export function generateReferralCode(clientName: string): string {
  const namePrefix = clientName
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomPart = '';
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return `${namePrefix}${randomPart}`;
}

/**
 * Verifica se um código de indicação é válido
 */
export function isValidReferralCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  // Código deve ter 8 caracteres alfanuméricos
  return /^[A-Z0-9]{8}$/.test(code.toUpperCase());
}

/**
 * Encontra o cliente pelo código de indicação
 */
export function findClientByReferralCode(
  clients: Client[],
  code: string
): Client | undefined {
  if (!isValidReferralCode(code)) return undefined;
  const normalizedCode = code.toUpperCase();
  return clients.find((c) => c.referralCode?.toUpperCase() === normalizedCode);
}

/**
 * Verifica se o cliente já foi indicado por alguém
 */
export function wasClientReferred(client: Client): boolean {
  return !!client.referredBy;
}

/**
 * Verifica se o cliente pode usar um código de indicação
 * (não pode ser o próprio código e não pode já ter sido indicado)
 */
export function canUseReferralCode(
  client: Client,
  referrerClient: Client | undefined
): { canUse: boolean; message: string } {
  if (!referrerClient) {
    return { canUse: false, message: 'Código de indicação inválido ou não encontrado.' };
  }

  if (referrerClient.id === client.id) {
    return { canUse: false, message: 'Você não pode usar seu próprio código de indicação.' };
  }

  if (client.referredBy) {
    return { canUse: false, message: 'Você já foi indicado por outro cliente.' };
  }

  return { canUse: true, message: 'Código válido!' };
}

/**
 * Verifica se o indicado já completou seu primeiro atendimento
 */
export function hasCompletedFirstAppointment(
  appointments: Appointment[],
  clientId: string
): boolean {
  return appointments.some(
    (a) => a.clientId === clientId && a.status === 'completed'
  );
}

/**
 * Obtém as indicações de um cliente (como indicador)
 */
export function getClientReferrals(
  referrals: Referral[],
  clientId: string
): Referral[] {
  return referrals.filter((r) => r.referrerId === clientId);
}

/**
 * Conta indicações bem-sucedidas (completadas)
 */
export function countSuccessfulReferrals(
  referrals: Referral[],
  clientId: string
): number {
  return referrals.filter(
    (r) => r.referrerId === clientId && r.status === 'completed'
  ).length;
}

/**
 * Conta indicações pendentes
 */
export function countPendingReferrals(
  referrals: Referral[],
  clientId: string
): number {
  return referrals.filter(
    (r) => r.referrerId === clientId && r.status === 'pending'
  ).length;
}

/**
 * Calcula total de pontos ganhos com indicações
 */
export function getTotalReferralPoints(
  transactions: PointsTransaction[],
  clientId: string
): number {
  return transactions
    .filter((t) => t.clientId === clientId && t.type === 'referral')
    .reduce((sum, t) => sum + t.points, 0);
}

/**
 * Verifica se a indicação já foi processada para bônus
 */
export function isReferralBonusAwarded(
  referral: Referral,
  forReferrer: boolean
): boolean {
  return forReferrer ? referral.referrerBonusAwarded : referral.referredBonusAwarded;
}

/**
 * Formata o código de indicação para exibição
 */
export function formatReferralCode(code: string): string {
  if (!code || code.length !== 8) return code;
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/**
 * Gera o ID da barbearia para links
 */
function generateShopId(barbershopName: string): string {
  return barbershopName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Gera link de indicação com código
 */
export function generateReferralLink(
  barbershopName: string,
  referralCode: string
): string {
  const shopId = generateShopId(barbershopName);
  return `https://barberpro.app/agendar/${shopId}?codigo=${referralCode}`;
}

/**
 * Gera mensagem de compartilhamento
 */
export function generateShareMessage(
  barbershopName: string,
  referralCode: string,
  bonusPoints: number
): string {
  const referralLink = generateReferralLink(barbershopName, referralCode);
  
  return `🎉 *Indiquei você para a ${barbershopName}!*

Use meu código de indicação e ganhe ${bonusPoints} pontos de bônus no seu primeiro atendimento!

🎁 *Código:* ${formatReferralCode(referralCode)}

📅 Agende agora:
${referralLink}

💈 Esperamos você! ✂️`;
}

/**
 * Estatísticas de indicação do cliente
 */
export interface ReferralStats {
  totalReferrals: number;
  successfulReferrals: number;
  pendingReferrals: number;
  totalPointsEarned: number;
}

export function getReferralStats(
  referrals: Referral[],
  transactions: PointsTransaction[],
  clientId: string
): ReferralStats {
  const clientReferrals = getClientReferrals(referrals, clientId);
  
  return {
    totalReferrals: clientReferrals.length,
    successfulReferrals: countSuccessfulReferrals(referrals, clientId),
    pendingReferrals: countPendingReferrals(referrals, clientId),
    totalPointsEarned: getTotalReferralPoints(transactions, clientId),
  };
}
