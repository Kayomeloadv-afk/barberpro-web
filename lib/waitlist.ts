import { WaitlistEntry, WaitlistStatus, WaitlistPriority, Appointment, Client } from '@/types';

// Ordenar lista de espera por prioridade e data de criação
export function sortWaitlist(waitlist: WaitlistEntry[]): WaitlistEntry[] {
  const priorityOrder: Record<WaitlistPriority, number> = {
    vip: 0,
    high: 1,
    normal: 2,
  };

  return [...waitlist].sort((a, b) => {
    // Primeiro por prioridade
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;

    // Depois por data de criação (mais antigo primeiro)
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

// Filtrar entradas ativas (aguardando ou notificadas)
export function getActiveWaitlist(waitlist: WaitlistEntry[]): WaitlistEntry[] {
  return waitlist.filter(
    (entry) => entry.status === 'waiting' || entry.status === 'notified'
  );
}

// Filtrar entradas por data preferida
export function getWaitlistByDate(
  waitlist: WaitlistEntry[],
  date: string
): WaitlistEntry[] {
  return waitlist.filter((entry) => {
    if (entry.status !== 'waiting') return false;
    if (entry.preferredDate === date) return true;
    // Se flexível, verificar datas próximas (até 3 dias)
    if (entry.flexibleDate) {
      const entryDate = new Date(entry.preferredDate);
      const targetDate = new Date(date);
      const diffDays = Math.abs(
        (targetDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      return diffDays <= 3;
    }
    return false;
  });
}

// Verificar se um horário está dentro do intervalo preferido
export function isTimeInPreferredRange(
  time: string,
  entry: WaitlistEntry
): boolean {
  if (!entry.preferredTimeStart && !entry.preferredTimeEnd) return true;

  const timeMinutes = timeToMinutes(time);
  const startMinutes = entry.preferredTimeStart
    ? timeToMinutes(entry.preferredTimeStart)
    : 0;
  const endMinutes = entry.preferredTimeEnd
    ? timeToMinutes(entry.preferredTimeEnd)
    : 24 * 60;

  return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
}

// Converter horário para minutos
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Encontrar entradas compatíveis com um horário disponível
export function findMatchingEntries(
  waitlist: WaitlistEntry[],
  date: string,
  time: string,
  barberId: string
): WaitlistEntry[] {
  const activeEntries = getActiveWaitlist(waitlist);

  return sortWaitlist(
    activeEntries.filter((entry) => {
      // Verificar data
      if (entry.preferredDate !== date && !entry.flexibleDate) return false;
      if (entry.flexibleDate) {
        const entryDate = new Date(entry.preferredDate);
        const targetDate = new Date(date);
        const diffDays = Math.abs(
          (targetDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays > 3) return false;
      }

      // Verificar horário
      if (!isTimeInPreferredRange(time, entry)) return false;

      // Verificar barbeiro
      if (entry.barberId && entry.barberId !== barberId && !entry.flexibleBarber) {
        return false;
      }

      return true;
    })
  );
}

// Verificar se uma entrada expirou
export function isEntryExpired(entry: WaitlistEntry): boolean {
  return new Date(entry.expiresAt) < new Date();
}

// Calcular data de expiração (padrão: 7 dias após a data preferida)
export function calculateExpirationDate(preferredDate: string): string {
  const date = new Date(preferredDate);
  date.setDate(date.getDate() + 7);
  return date.toISOString();
}

// Obter label do status
export function getStatusLabel(status: WaitlistStatus): string {
  const labels: Record<WaitlistStatus, string> = {
    waiting: 'Aguardando',
    notified: 'Notificado',
    converted: 'Agendado',
    expired: 'Expirado',
    cancelled: 'Cancelado',
  };
  return labels[status];
}

// Obter cor do status
export function getStatusColor(status: WaitlistStatus): { bg: string; text: string } {
  const colors: Record<WaitlistStatus, { bg: string; text: string }> = {
    waiting: { bg: '#FEF3C7', text: '#92400E' },
    notified: { bg: '#DBEAFE', text: '#1E40AF' },
    converted: { bg: '#D1FAE5', text: '#065F46' },
    expired: { bg: '#F3F4F6', text: '#6B7280' },
    cancelled: { bg: '#FEE2E2', text: '#991B1B' },
  };
  return colors[status];
}

// Obter label da prioridade
export function getPriorityLabel(priority: WaitlistPriority): string {
  const labels: Record<WaitlistPriority, string> = {
    normal: 'Normal',
    high: 'Alta',
    vip: 'VIP',
  };
  return labels[priority];
}

// Obter cor da prioridade
export function getPriorityColor(priority: WaitlistPriority): string {
  const colors: Record<WaitlistPriority, string> = {
    normal: '#6B7280',
    high: '#F59E0B',
    vip: '#8B5CF6',
  };
  return colors[priority];
}

// Determinar prioridade baseada no cliente
export function determinePriority(
  client: Client,
  totalAppointments: number
): WaitlistPriority {
  // VIP: clientes com mais de 20 atendimentos ou pontos de fidelidade alto
  if (totalAppointments >= 20 || (client.loyaltyPoints || 0) >= 500) {
    return 'vip';
  }
  // Alta: clientes com mais de 10 atendimentos
  if (totalAppointments >= 10 || (client.loyaltyPoints || 0) >= 200) {
    return 'high';
  }
  return 'normal';
}

// Contar entradas ativas por cliente
export function countActiveEntriesByClient(
  waitlist: WaitlistEntry[],
  clientId: string
): number {
  return waitlist.filter(
    (entry) =>
      entry.clientId === clientId &&
      (entry.status === 'waiting' || entry.status === 'notified')
  ).length;
}

// Verificar conflito de horário com agendamentos existentes
export function hasTimeConflict(
  appointments: Appointment[],
  date: string,
  time: string,
  barberId: string,
  duration: number = 30
): boolean {
  const targetStart = timeToMinutes(time);
  const targetEnd = targetStart + duration;

  return appointments.some((apt) => {
    if (apt.date !== date || apt.barberId !== barberId) return false;
    if (apt.status === 'cancelled') return false;

    const aptStart = timeToMinutes(apt.time);
    const aptEnd = aptStart + 30; // duração padrão de 30 minutos

    return targetStart < aptEnd && targetEnd > aptStart;
  });
}

// Gerar horários disponíveis para um dia
export function getAvailableSlots(
  appointments: Appointment[],
  date: string,
  barberId: string,
  openTime: string,
  closeTime: string,
  slotDuration: number = 30
): string[] {
  const slots: string[] = [];
  const openMinutes = timeToMinutes(openTime);
  const closeMinutes = timeToMinutes(closeTime);

  for (let minutes = openMinutes; minutes < closeMinutes; minutes += slotDuration) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const time = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;

    if (!hasTimeConflict(appointments, date, time, barberId, slotDuration)) {
      slots.push(time);
    }
  }

  return slots;
}

// Estatísticas da lista de espera
export interface WaitlistStats {
  total: number;
  waiting: number;
  notified: number;
  converted: number;
  expired: number;
  cancelled: number;
  conversionRate: number;
  averageWaitDays: number;
}

export function calculateWaitlistStats(waitlist: WaitlistEntry[]): WaitlistStats {
  const stats: WaitlistStats = {
    total: waitlist.length,
    waiting: 0,
    notified: 0,
    converted: 0,
    expired: 0,
    cancelled: 0,
    conversionRate: 0,
    averageWaitDays: 0,
  };

  let totalWaitDays = 0;
  let convertedCount = 0;

  waitlist.forEach((entry) => {
    stats[entry.status]++;

    if (entry.status === 'converted' && entry.notifiedAt) {
      const created = new Date(entry.createdAt);
      const notified = new Date(entry.notifiedAt);
      const waitDays = (notified.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
      totalWaitDays += waitDays;
      convertedCount++;
    }
  });

  if (stats.total > 0) {
    stats.conversionRate = (stats.converted / stats.total) * 100;
  }

  if (convertedCount > 0) {
    stats.averageWaitDays = totalWaitDays / convertedCount;
  }

  return stats;
}
