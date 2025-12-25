import { describe, it, expect } from 'vitest';

// Test utilities for online booking
function generateTimeSlots(
  openTime: string,
  closeTime: string,
  slotDuration: number,
  serviceDuration: number
): string[] {
  const slots: string[] = [];
  const [openHour, openMinute] = openTime.split(':').map(Number);
  const [closeHour, closeMinute] = closeTime.split(':').map(Number);

  let currentTime = openHour * 60 + openMinute;
  const endTime = closeHour * 60 + closeMinute;

  while (currentTime + serviceDuration <= endTime) {
    const hours = Math.floor(currentTime / 60);
    const minutes = currentTime % 60;
    slots.push(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`);
    currentTime += slotDuration;
  }

  return slots;
}

function isSlotAvailable(
  date: string,
  time: string,
  barberId: string | null,
  appointments: Array<{ date: string; time: string; barberId: string; status: string }>
): boolean {
  return !appointments.some(
    (apt) =>
      apt.date === date &&
      apt.time === time &&
      apt.status !== 'cancelled' &&
      (barberId ? apt.barberId === barberId : true)
  );
}

function calculateTotalPrice(
  serviceIds: string[],
  services: Array<{ id: string; price: number }>
): number {
  return serviceIds.reduce((total, id) => {
    const service = services.find((s) => s.id === id);
    return total + (service?.price || 0);
  }, 0);
}

function calculateTotalDuration(
  serviceIds: string[],
  services: Array<{ id: string; duration: number }>
): number {
  return serviceIds.reduce((total, id) => {
    const service = services.find((s) => s.id === id);
    return total + (service?.duration || 0);
  }, 0);
}

function getAvailableDates(workDays: number[], daysAhead: number = 14): string[] {
  const dates: string[] = [];
  const today = new Date();

  for (let i = 0; i < daysAhead; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dayOfWeek = date.getDay();

    if (workDays.includes(dayOfWeek)) {
      dates.push(date.toISOString().split('T')[0]);
    }
  }

  return dates;
}

function formatPhoneForWhatsApp(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11 && cleaned.startsWith('0')) {
    return `55${cleaned.substring(1)}`;
  }
  if (cleaned.length === 10 || cleaned.length === 11) {
    return `55${cleaned}`;
  }
  return cleaned;
}

describe('Online Booking - Time Slots', () => {
  it('deve gerar slots de horário corretamente', () => {
    const slots = generateTimeSlots('09:00', '18:00', 30, 30);

    expect(slots).toContain('09:00');
    expect(slots).toContain('09:30');
    expect(slots).toContain('17:30');
    expect(slots).not.toContain('18:00'); // Não deve incluir horário de fechamento
  });

  it('deve respeitar duração do serviço', () => {
    const slots = generateTimeSlots('09:00', '12:00', 30, 60);

    // Com serviço de 60min, último slot deve ser 11:00
    expect(slots).toContain('11:00');
    expect(slots).not.toContain('11:30'); // 11:30 + 60min = 12:30, passa do fechamento
  });

  it('deve gerar slots vazios se horário insuficiente', () => {
    const slots = generateTimeSlots('17:00', '17:30', 30, 60);

    expect(slots).toHaveLength(0);
  });

  it('deve gerar slots com intervalo correto', () => {
    const slots = generateTimeSlots('09:00', '11:00', 15, 15);

    expect(slots).toContain('09:00');
    expect(slots).toContain('09:15');
    expect(slots).toContain('09:30');
    expect(slots).toContain('09:45');
    expect(slots).toHaveLength(8); // 09:00 até 10:45
  });
});

describe('Online Booking - Slot Availability', () => {
  const mockAppointments = [
    { date: '2024-01-15', time: '10:00', barberId: 'b1', status: 'scheduled' },
    { date: '2024-01-15', time: '11:00', barberId: 'b2', status: 'scheduled' },
    { date: '2024-01-15', time: '14:00', barberId: 'b1', status: 'cancelled' },
  ];

  it('deve retornar false para slot ocupado', () => {
    const available = isSlotAvailable('2024-01-15', '10:00', 'b1', mockAppointments);
    expect(available).toBe(false);
  });

  it('deve retornar true para slot livre', () => {
    const available = isSlotAvailable('2024-01-15', '09:00', 'b1', mockAppointments);
    expect(available).toBe(true);
  });

  it('deve retornar true para slot cancelado', () => {
    const available = isSlotAvailable('2024-01-15', '14:00', 'b1', mockAppointments);
    expect(available).toBe(true);
  });

  it('deve verificar disponibilidade sem barbeiro específico', () => {
    const available = isSlotAvailable('2024-01-15', '10:00', null, mockAppointments);
    expect(available).toBe(false); // Ocupado por b1
  });

  it('deve retornar true para data diferente', () => {
    const available = isSlotAvailable('2024-01-16', '10:00', 'b1', mockAppointments);
    expect(available).toBe(true);
  });
});

describe('Online Booking - Price Calculation', () => {
  const mockServices = [
    { id: 's1', price: 50, duration: 30 },
    { id: 's2', price: 30, duration: 20 },
    { id: 's3', price: 80, duration: 45 },
  ];

  it('deve calcular preço total corretamente', () => {
    const total = calculateTotalPrice(['s1', 's2'], mockServices);
    expect(total).toBe(80);
  });

  it('deve retornar 0 para lista vazia', () => {
    const total = calculateTotalPrice([], mockServices);
    expect(total).toBe(0);
  });

  it('deve ignorar serviços não encontrados', () => {
    const total = calculateTotalPrice(['s1', 'invalid'], mockServices);
    expect(total).toBe(50);
  });

  it('deve calcular preço de todos os serviços', () => {
    const total = calculateTotalPrice(['s1', 's2', 's3'], mockServices);
    expect(total).toBe(160);
  });
});

describe('Online Booking - Duration Calculation', () => {
  const mockServices = [
    { id: 's1', price: 50, duration: 30 },
    { id: 's2', price: 30, duration: 20 },
    { id: 's3', price: 80, duration: 45 },
  ];

  it('deve calcular duração total corretamente', () => {
    const duration = calculateTotalDuration(['s1', 's2'], mockServices);
    expect(duration).toBe(50);
  });

  it('deve retornar 0 para lista vazia', () => {
    const duration = calculateTotalDuration([], mockServices);
    expect(duration).toBe(0);
  });

  it('deve calcular duração de todos os serviços', () => {
    const duration = calculateTotalDuration(['s1', 's2', 's3'], mockServices);
    expect(duration).toBe(95);
  });
});

describe('Online Booking - Available Dates', () => {
  it('deve gerar datas apenas para dias de trabalho', () => {
    const workDays = [1, 2, 3, 4, 5]; // Segunda a sexta
    const dates = getAvailableDates(workDays, 7);

    // Deve ter no máximo 5 datas (dias úteis)
    expect(dates.length).toBeLessThanOrEqual(5);
    expect(dates.length).toBeGreaterThan(0);
  });

  it('deve incluir todos os dias se todos forem de trabalho', () => {
    const workDays = [0, 1, 2, 3, 4, 5, 6]; // Todos os dias
    const dates = getAvailableDates(workDays, 7);

    expect(dates).toHaveLength(7);
  });

  it('deve retornar array vazio se não houver dias de trabalho', () => {
    const workDays: number[] = [];
    const dates = getAvailableDates(workDays, 7);

    expect(dates).toHaveLength(0);
  });

  it('deve gerar datas no formato correto', () => {
    const workDays = [0, 1, 2, 3, 4, 5, 6];
    const dates = getAvailableDates(workDays, 3);

    dates.forEach((date) => {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});

describe('Online Booking - Phone Formatting', () => {
  it('deve formatar telefone com DDD para WhatsApp', () => {
    const formatted = formatPhoneForWhatsApp('11999999999');
    expect(formatted).toBe('5511999999999');
  });

  it('deve remover caracteres especiais', () => {
    const formatted = formatPhoneForWhatsApp('(11) 99999-9999');
    expect(formatted).toBe('5511999999999');
  });

  it('deve lidar com telefone fixo', () => {
    const formatted = formatPhoneForWhatsApp('1133334444');
    expect(formatted).toBe('551133334444');
  });

  it('deve lidar com telefone com 12 dígitos', () => {
    const formatted = formatPhoneForWhatsApp('011999999999');
    // Telefone com 12 dígitos não é padrão brasileiro, retorna como está
    expect(formatted).toBe('011999999999');
  });
});

describe('Online Booking - Booking Flow', () => {
  it('deve validar campos obrigatórios', () => {
    const validateBooking = (data: {
      services: string[];
      date: string;
      time: string;
      clientName: string;
      clientPhone: string;
    }) => {
      const errors: string[] = [];

      if (data.services.length === 0) errors.push('Selecione pelo menos um serviço');
      if (!data.date) errors.push('Selecione uma data');
      if (!data.time) errors.push('Selecione um horário');
      if (!data.clientName) errors.push('Informe seu nome');
      if (!data.clientPhone) errors.push('Informe seu telefone');

      return errors;
    };

    const emptyData = {
      services: [],
      date: '',
      time: '',
      clientName: '',
      clientPhone: '',
    };

    const errors = validateBooking(emptyData);
    expect(errors).toHaveLength(5);

    const validData = {
      services: ['s1'],
      date: '2024-01-15',
      time: '10:00',
      clientName: 'João',
      clientPhone: '11999999999',
    };

    const noErrors = validateBooking(validData);
    expect(noErrors).toHaveLength(0);
  });

  it('deve criar objeto de agendamento corretamente', () => {
    const createAppointment = (data: {
      clientId: string;
      barberId: string;
      serviceIds: string[];
      date: string;
      time: string;
      totalPrice: number;
    }) => ({
      id: Date.now().toString(),
      ...data,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    });

    const appointment = createAppointment({
      clientId: 'c1',
      barberId: 'b1',
      serviceIds: ['s1', 's2'],
      date: '2024-01-15',
      time: '10:00',
      totalPrice: 80,
    });

    expect(appointment).toHaveProperty('id');
    expect(appointment.status).toBe('scheduled');
    expect(appointment.clientId).toBe('c1');
    expect(appointment.serviceIds).toHaveLength(2);
  });
});
