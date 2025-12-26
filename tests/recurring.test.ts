import { describe, it, expect } from 'vitest';
import {
  getNextDate,
  getIntervalDays,
  getIntervalLabel,
  getRecurrenceOptions,
  generateRecurringAppointments,
  getDayOfWeekName,
  countFutureAppointments,
} from '../lib/recurring';
import { RecurringAppointment, Appointment } from '../types';

describe('Sistema de Agendamentos Recorrentes', () => {
  describe('getNextDate', () => {
    it('deve calcular próxima data semanal corretamente', () => {
      const date = new Date('2025-12-25');
      const next = getNextDate(date, 'weekly');
      expect(next.toISOString().split('T')[0]).toBe('2026-01-01');
    });

    it('deve calcular próxima data quinzenal corretamente', () => {
      const date = new Date('2025-12-25');
      const next = getNextDate(date, 'biweekly');
      expect(next.toISOString().split('T')[0]).toBe('2026-01-08');
    });

    it('deve calcular próxima data a cada 3 semanas corretamente', () => {
      const date = new Date('2025-12-25');
      const next = getNextDate(date, 'triweekly');
      expect(next.toISOString().split('T')[0]).toBe('2026-01-15');
    });

    it('deve calcular próxima data mensal corretamente', () => {
      const date = new Date('2025-12-15T12:00:00');
      const next = getNextDate(date, 'monthly');
      expect(next.getMonth()).toBe(0); // Janeiro
      expect(next.getDate()).toBe(15);
    });
  });

  describe('getIntervalDays', () => {
    it('deve retornar 7 dias para semanal', () => {
      expect(getIntervalDays('weekly')).toBe(7);
    });

    it('deve retornar 14 dias para quinzenal', () => {
      expect(getIntervalDays('biweekly')).toBe(14);
    });

    it('deve retornar 21 dias para a cada 3 semanas', () => {
      expect(getIntervalDays('triweekly')).toBe(21);
    });

    it('deve retornar 30 dias para mensal', () => {
      expect(getIntervalDays('monthly')).toBe(30);
    });
  });

  describe('getIntervalLabel', () => {
    it('deve retornar labels em português', () => {
      expect(getIntervalLabel('weekly')).toBe('Semanal');
      expect(getIntervalLabel('biweekly')).toBe('Quinzenal');
      expect(getIntervalLabel('triweekly')).toBe('A cada 3 semanas');
      expect(getIntervalLabel('monthly')).toBe('Mensal');
    });
  });

  describe('getRecurrenceOptions', () => {
    it('deve retornar 4 opções de recorrência', () => {
      const options = getRecurrenceOptions();
      expect(options.length).toBe(4);
      expect(options.map((o) => o.value)).toEqual(['weekly', 'biweekly', 'triweekly', 'monthly']);
    });
  });

  describe('getDayOfWeekName', () => {
    it('deve retornar nomes dos dias em português', () => {
      expect(getDayOfWeekName(0)).toBe('Domingo');
      expect(getDayOfWeekName(1)).toBe('Segunda-feira');
      expect(getDayOfWeekName(2)).toBe('Terça-feira');
      expect(getDayOfWeekName(3)).toBe('Quarta-feira');
      expect(getDayOfWeekName(4)).toBe('Quinta-feira');
      expect(getDayOfWeekName(5)).toBe('Sexta-feira');
      expect(getDayOfWeekName(6)).toBe('Sábado');
    });
  });

  describe('generateRecurringAppointments', () => {
    const recurring: RecurringAppointment = {
      id: 'rec-1',
      clientId: 'client-1',
      barberId: 'barber-1',
      serviceIds: ['service-1'],
      time: '10:00',
      dayOfWeek: 4, // Quinta-feira
      interval: 'biweekly',
      totalPrice: 50,
      startDate: '2025-12-25',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    let idCounter = 0;
    const generateId = () => `apt-${++idCounter}`;

    it('deve gerar a quantidade correta de agendamentos', () => {
      idCounter = 0;
      const appointments = generateRecurringAppointments(recurring, 4, [], generateId);
      expect(appointments.length).toBe(4);
    });

    it('deve associar recurringId aos agendamentos gerados', () => {
      idCounter = 0;
      const appointments = generateRecurringAppointments(recurring, 2, [], generateId);
      expect(appointments.every((apt) => apt.recurringId === 'rec-1')).toBe(true);
    });

    it('deve manter o horário correto em todos os agendamentos', () => {
      idCounter = 0;
      const appointments = generateRecurringAppointments(recurring, 3, [], generateId);
      expect(appointments.every((apt) => apt.time === '10:00')).toBe(true);
    });

    it('deve evitar conflitos com agendamentos existentes', () => {
      idCounter = 0;
      const existingAppointments: Appointment[] = [
        {
          id: 'existing-1',
          clientId: 'client-1',
          barberId: 'barber-1',
          serviceIds: ['service-1'],
          date: '2025-12-25',
          time: '10:00',
          status: 'scheduled',
          totalPrice: 50,
          createdAt: new Date().toISOString(),
        },
      ];

      const appointments = generateRecurringAppointments(recurring, 4, existingAppointments, generateId);
      // Deve pular o primeiro por conflito
      expect(appointments.some((apt) => apt.date === '2025-12-25')).toBe(false);
    });
  });

  describe('countFutureAppointments', () => {
    it('deve contar apenas agendamentos futuros não cancelados', () => {
      const today = new Date().toISOString().split('T')[0];
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);
      const futureDateStr = futureDate.toISOString().split('T')[0];

      const appointments: Appointment[] = [
        {
          id: 'apt-1',
          clientId: 'client-1',
          barberId: 'barber-1',
          serviceIds: ['service-1'],
          date: futureDateStr,
          time: '10:00',
          status: 'scheduled',
          totalPrice: 50,
          recurringId: 'rec-1',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'apt-2',
          clientId: 'client-1',
          barberId: 'barber-1',
          serviceIds: ['service-1'],
          date: futureDateStr,
          time: '11:00',
          status: 'cancelled',
          totalPrice: 50,
          recurringId: 'rec-1',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'apt-3',
          clientId: 'client-1',
          barberId: 'barber-1',
          serviceIds: ['service-1'],
          date: '2024-01-01', // Passado
          time: '10:00',
          status: 'completed',
          totalPrice: 50,
          recurringId: 'rec-1',
          createdAt: new Date().toISOString(),
        },
      ];

      const count = countFutureAppointments('rec-1', appointments);
      expect(count).toBe(1); // Apenas o primeiro (futuro e não cancelado)
    });
  });
});

describe('Tipos de Agendamento Recorrente', () => {
  it('deve ter estrutura correta de RecurringAppointment', () => {
    const recurring: RecurringAppointment = {
      id: 'rec-1',
      clientId: 'client-1',
      barberId: 'barber-1',
      serviceIds: ['service-1', 'service-2'],
      time: '14:00',
      dayOfWeek: 5,
      interval: 'weekly',
      totalPrice: 75,
      notes: 'Cliente VIP',
      startDate: '2025-12-25',
      endDate: '2026-06-25',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    expect(recurring.id).toBeDefined();
    expect(recurring.interval).toBe('weekly');
    expect(recurring.dayOfWeek).toBeGreaterThanOrEqual(0);
    expect(recurring.dayOfWeek).toBeLessThanOrEqual(6);
    expect(recurring.isActive).toBe(true);
  });

  it('deve ter campo recurringId opcional em Appointment', () => {
    const appointment: Appointment = {
      id: 'apt-1',
      clientId: 'client-1',
      barberId: 'barber-1',
      serviceIds: ['service-1'],
      date: '2025-12-25',
      time: '10:00',
      status: 'scheduled',
      totalPrice: 50,
      createdAt: new Date().toISOString(),
    };

    // Sem recurringId
    expect(appointment.recurringId).toBeUndefined();

    // Com recurringId
    const recurringAppointment: Appointment = {
      ...appointment,
      recurringId: 'rec-1',
    };
    expect(recurringAppointment.recurringId).toBe('rec-1');
  });
});
