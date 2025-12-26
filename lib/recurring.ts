import { Appointment, RecurringAppointment, RecurrenceInterval } from '@/types';

/**
 * Calcula a próxima data com base no intervalo de recorrência
 */
export function getNextDate(currentDate: Date, interval: RecurrenceInterval): Date {
  const next = new Date(currentDate);
  
  switch (interval) {
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'biweekly':
      next.setDate(next.getDate() + 14);
      break;
    case 'triweekly':
      next.setDate(next.getDate() + 21);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
  }
  
  return next;
}

/**
 * Retorna o número de dias entre recorrências
 */
export function getIntervalDays(interval: RecurrenceInterval): number {
  switch (interval) {
    case 'weekly':
      return 7;
    case 'biweekly':
      return 14;
    case 'triweekly':
      return 21;
    case 'monthly':
      return 30; // aproximado
  }
}

/**
 * Retorna o label do intervalo em português
 */
export function getIntervalLabel(interval: RecurrenceInterval): string {
  switch (interval) {
    case 'weekly':
      return 'Semanal';
    case 'biweekly':
      return 'Quinzenal';
    case 'triweekly':
      return 'A cada 3 semanas';
    case 'monthly':
      return 'Mensal';
  }
}

/**
 * Retorna todos os intervalos disponíveis com labels
 */
export function getRecurrenceOptions(): { value: RecurrenceInterval; label: string }[] {
  return [
    { value: 'weekly', label: 'Semanal (a cada 7 dias)' },
    { value: 'biweekly', label: 'Quinzenal (a cada 14 dias)' },
    { value: 'triweekly', label: 'A cada 3 semanas (21 dias)' },
    { value: 'monthly', label: 'Mensal (a cada 30 dias)' },
  ];
}

/**
 * Gera os próximos agendamentos com base em uma configuração recorrente
 * @param recurring Configuração do agendamento recorrente
 * @param count Número de agendamentos a gerar
 * @param existingAppointments Agendamentos existentes para evitar conflitos
 * @param generateId Função para gerar IDs únicos
 */
export function generateRecurringAppointments(
  recurring: RecurringAppointment,
  count: number,
  existingAppointments: Appointment[],
  generateId: () => string
): Appointment[] {
  const appointments: Appointment[] = [];
  let currentDate = new Date(recurring.startDate);
  
  // Ajusta para o dia da semana correto se necessário
  while (currentDate.getDay() !== recurring.dayOfWeek) {
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  const endDate = recurring.endDate ? new Date(recurring.endDate) : null;
  
  for (let i = 0; i < count; i++) {
    // Verifica se passou da data de término
    if (endDate && currentDate > endDate) {
      break;
    }
    
    const dateStr = currentDate.toISOString().split('T')[0];
    
    // Verifica se já existe um agendamento nesta data/hora para este cliente
    const hasConflict = existingAppointments.some(
      (apt) =>
        apt.clientId === recurring.clientId &&
        apt.date === dateStr &&
        apt.time === recurring.time &&
        apt.status !== 'cancelled'
    );
    
    if (!hasConflict) {
      appointments.push({
        id: generateId(),
        clientId: recurring.clientId,
        barberId: recurring.barberId,
        serviceIds: recurring.serviceIds,
        date: dateStr,
        time: recurring.time,
        status: 'scheduled',
        totalPrice: recurring.totalPrice,
        notes: recurring.notes,
        recurringId: recurring.id,
        createdAt: new Date().toISOString(),
      });
    }
    
    // Avança para a próxima data
    currentDate = getNextDate(currentDate, recurring.interval);
  }
  
  return appointments;
}

/**
 * Verifica se um agendamento faz parte de uma série recorrente
 */
export function isRecurringAppointment(appointment: Appointment): boolean {
  return !!appointment.recurringId;
}

/**
 * Conta quantos agendamentos futuros existem para uma série recorrente
 */
export function countFutureAppointments(
  recurringId: string,
  appointments: Appointment[]
): number {
  const today = new Date().toISOString().split('T')[0];
  return appointments.filter(
    (apt) =>
      apt.recurringId === recurringId &&
      apt.date >= today &&
      apt.status !== 'cancelled'
  ).length;
}

/**
 * Obtém todos os agendamentos de uma série recorrente
 */
export function getRecurringSeriesAppointments(
  recurringId: string,
  appointments: Appointment[]
): Appointment[] {
  return appointments
    .filter((apt) => apt.recurringId === recurringId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Calcula a próxima data de agendamento para uma série
 */
export function getNextAppointmentDate(
  recurring: RecurringAppointment,
  appointments: Appointment[]
): string | null {
  const today = new Date().toISOString().split('T')[0];
  const seriesAppointments = getRecurringSeriesAppointments(recurring.id, appointments);
  
  const futureAppointments = seriesAppointments.filter(
    (apt) => apt.date >= today && apt.status !== 'cancelled'
  );
  
  if (futureAppointments.length > 0) {
    return futureAppointments[0].date;
  }
  
  return null;
}

/**
 * Retorna o nome do dia da semana em português
 */
export function getDayOfWeekName(dayOfWeek: number): string {
  const days = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
  ];
  return days[dayOfWeek];
}

/**
 * Verifica se uma série recorrente está ativa e tem agendamentos futuros
 */
export function isRecurringSeriesActive(
  recurring: RecurringAppointment,
  appointments: Appointment[]
): boolean {
  if (!recurring.isActive) return false;
  
  const today = new Date().toISOString().split('T')[0];
  
  // Verifica se já passou da data de término
  if (recurring.endDate && recurring.endDate < today) {
    return false;
  }
  
  return true;
}
