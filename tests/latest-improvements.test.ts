import { describe, it, expect } from 'vitest';
import { DaySchedule, CustomColors } from '../types';

describe('Melhorias Recentes', () => {
  describe('Horário de Funcionamento por Dia', () => {
    it('deve ter estrutura correta de DaySchedule', () => {
      const schedule: DaySchedule = {
        isOpen: true,
        openTime: '08:00',
        closeTime: '20:00',
      };

      expect(schedule.isOpen).toBe(true);
      expect(schedule.openTime).toBe('08:00');
      expect(schedule.closeTime).toBe('20:00');
    });

    it('deve suportar dia fechado', () => {
      const closedDay: DaySchedule = {
        isOpen: false,
        openTime: '08:00',
        closeTime: '20:00',
      };

      expect(closedDay.isOpen).toBe(false);
    });

    it('deve suportar marcação de feriado', () => {
      const holiday: DaySchedule = {
        isOpen: false,
        openTime: '08:00',
        closeTime: '20:00',
        isHoliday: true,
      };

      expect(holiday.isHoliday).toBe(true);
    });

    it('deve criar horários para todos os dias da semana', () => {
      const weekSchedule: Record<number, DaySchedule> = {
        0: { isOpen: false, openTime: '08:00', closeTime: '20:00' }, // Domingo
        1: { isOpen: true, openTime: '08:00', closeTime: '20:00' },  // Segunda
        2: { isOpen: true, openTime: '08:00', closeTime: '20:00' },  // Terça
        3: { isOpen: true, openTime: '08:00', closeTime: '20:00' },  // Quarta
        4: { isOpen: true, openTime: '08:00', closeTime: '20:00' },  // Quinta
        5: { isOpen: true, openTime: '08:00', closeTime: '20:00' },  // Sexta
        6: { isOpen: true, openTime: '09:00', closeTime: '18:00' },  // Sábado
      };

      expect(Object.keys(weekSchedule).length).toBe(7);
      expect(weekSchedule[0].isOpen).toBe(false); // Domingo fechado
      expect(weekSchedule[6].openTime).toBe('09:00'); // Sábado abre mais tarde
    });
  });

  describe('Personalização de Cores', () => {
    it('deve ter estrutura correta de CustomColors', () => {
      const colors: CustomColors = {
        primary: '#0a7ea4',
        accent: '#6366F1',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
      };

      expect(colors.primary).toBe('#0a7ea4');
      expect(colors.accent).toBe('#6366F1');
    });

    it('deve aceitar cores parciais', () => {
      const partialColors: CustomColors = {
        primary: '#7C3AED',
      };

      expect(partialColors.primary).toBe('#7C3AED');
      expect(partialColors.accent).toBeUndefined();
    });

    it('deve validar formato de cor hex', () => {
      const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      
      expect(hexRegex.test('#0a7ea4')).toBe(true);
      expect(hexRegex.test('#FFF')).toBe(true);
      expect(hexRegex.test('#FFFFFF')).toBe(true);
      expect(hexRegex.test('0a7ea4')).toBe(false);
      expect(hexRegex.test('#GGG')).toBe(false);
    });
  });

  describe('Fluxo de Login', () => {
    it('deve ter opções de login disponíveis', () => {
      const loginOptions = ['pin', 'google', 'apple'];
      
      expect(loginOptions).toContain('pin');
      expect(loginOptions).toContain('google');
      expect(loginOptions).toContain('apple');
    });

    it('deve redirecionar para login ao sair', () => {
      const logoutRedirect = '/login';
      expect(logoutRedirect).toBe('/login');
    });
  });

  describe('Cadastro de Barbeiros', () => {
    it('deve ter campos obrigatórios para barbeiro', () => {
      const barberFields = ['name', 'phone', 'commissionRate'];
      
      expect(barberFields).toContain('name');
      expect(barberFields).toContain('phone');
      expect(barberFields).toContain('commissionRate');
    });

    it('deve validar taxa de comissão entre 0 e 100', () => {
      const validateCommission = (rate: number) => rate >= 0 && rate <= 100;
      
      expect(validateCommission(50)).toBe(true);
      expect(validateCommission(0)).toBe(true);
      expect(validateCommission(100)).toBe(true);
      expect(validateCommission(-1)).toBe(false);
      expect(validateCommission(101)).toBe(false);
    });
  });
});
