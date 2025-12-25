import { describe, it, expect } from 'vitest';
import {
  isClientBirthdayMonth,
  isClientBirthdayToday,
  canReceiveBirthdayBonus,
  getClientAge,
  formatBirthday,
  getDaysUntilBirthday,
  getBirthdayClientsThisMonth,
  getBirthdayClientsToday,
} from '../lib/birthday';
import { Client } from '../types';

// Helper to create a client with specific birthDate
function createClient(birthDate?: string, birthdayBonusYear?: number): Client {
  return {
    id: 'client-1',
    name: 'Test Client',
    phone: '11999999999',
    createdAt: '2024-01-01T00:00:00.000Z',
    birthDate,
    birthdayBonusYear,
  };
}

describe('Birthday System', () => {
  describe('isClientBirthdayMonth', () => {
    it('should return true if client birthday is in current month', () => {
      const currentMonth = new Date().getMonth() + 1;
      const birthDate = `1990-${currentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate);
      
      expect(isClientBirthdayMonth(client)).toBe(true);
    });

    it('should return false if client birthday is in different month', () => {
      const currentMonth = new Date().getMonth() + 1;
      const differentMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      const birthDate = `1990-${differentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate);
      
      expect(isClientBirthdayMonth(client)).toBe(false);
    });

    it('should return false if client has no birthDate', () => {
      const client = createClient();
      expect(isClientBirthdayMonth(client)).toBe(false);
    });
  });

  describe('isClientBirthdayToday', () => {
    it('should return true if client birthday is today', () => {
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const day = today.getDate().toString().padStart(2, '0');
      const birthDate = `1990-${month}-${day}`;
      const client = createClient(birthDate);
      
      expect(isClientBirthdayToday(client)).toBe(true);
    });

    it('should return false if client birthday is not today', () => {
      const today = new Date();
      const differentDay = today.getDate() === 28 ? 1 : today.getDate() + 1;
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const birthDate = `1990-${month}-${differentDay.toString().padStart(2, '0')}`;
      const client = createClient(birthDate);
      
      expect(isClientBirthdayToday(client)).toBe(false);
    });
  });

  describe('canReceiveBirthdayBonus', () => {
    it('should return true if client has birthday this month and has not received bonus this year', () => {
      const currentMonth = new Date().getMonth() + 1;
      const birthDate = `1990-${currentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate);
      
      expect(canReceiveBirthdayBonus(client)).toBe(true);
    });

    it('should return false if client already received bonus this year', () => {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const birthDate = `1990-${currentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate, currentYear);
      
      expect(canReceiveBirthdayBonus(client)).toBe(false);
    });

    it('should return true if client received bonus last year', () => {
      const currentMonth = new Date().getMonth() + 1;
      const lastYear = new Date().getFullYear() - 1;
      const birthDate = `1990-${currentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate, lastYear);
      
      expect(canReceiveBirthdayBonus(client)).toBe(true);
    });

    it('should return false if not birthday month', () => {
      const currentMonth = new Date().getMonth() + 1;
      const differentMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      const birthDate = `1990-${differentMonth.toString().padStart(2, '0')}-15`;
      const client = createClient(birthDate);
      
      expect(canReceiveBirthdayBonus(client)).toBe(false);
    });
  });

  describe('getClientAge', () => {
    it('should calculate correct age', () => {
      const today = new Date();
      const birthYear = today.getFullYear() - 30;
      const birthMonth = (today.getMonth() + 1).toString().padStart(2, '0');
      const birthDay = '01';
      const birthDate = `${birthYear}-${birthMonth}-${birthDay}`;
      const client = createClient(birthDate);
      
      const age = getClientAge(client);
      expect(age).toBeGreaterThanOrEqual(29);
      expect(age).toBeLessThanOrEqual(30);
    });

    it('should return null if no birthDate', () => {
      const client = createClient();
      expect(getClientAge(client)).toBeNull();
    });
  });

  describe('formatBirthday', () => {
    it('should format birthday correctly', () => {
      const formatted = formatBirthday('1990-05-15');
      expect(formatted).toBe('15 de maio');
    });

    it('should handle invalid date', () => {
      const formatted = formatBirthday('invalid');
      expect(formatted).toBe('Invalid Date');
    });
  });

  describe('getDaysUntilBirthday', () => {
    it('should return 0 if birthday is today', () => {
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const day = today.getDate().toString().padStart(2, '0');
      const birthDate = `1990-${month}-${day}`;
      const client = createClient(birthDate);
      
      expect(getDaysUntilBirthday(client)).toBe(0);
    });

    it('should return positive number for future birthday', () => {
      const today = new Date();
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + 10);
      const month = (futureDate.getMonth() + 1).toString().padStart(2, '0');
      const day = futureDate.getDate().toString().padStart(2, '0');
      const birthDate = `1990-${month}-${day}`;
      const client = createClient(birthDate);
      
      const days = getDaysUntilBirthday(client);
      expect(days).toBeGreaterThan(0);
      expect(days).toBeLessThanOrEqual(365);
    });
  });

  describe('getBirthdayClientsThisMonth', () => {
    it('should return clients with birthday this month', () => {
      const currentMonth = new Date().getMonth() + 1;
      const differentMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      
      const clients: Client[] = [
        createClient(`1990-${currentMonth.toString().padStart(2, '0')}-15`),
        { ...createClient(`1990-${differentMonth.toString().padStart(2, '0')}-15`), id: 'client-2' },
        { ...createClient(), id: 'client-3' },
      ];
      
      const birthdayClients = getBirthdayClientsThisMonth(clients);
      expect(birthdayClients).toHaveLength(1);
      expect(birthdayClients[0].id).toBe('client-1');
    });
  });

  describe('getBirthdayClientsToday', () => {
    it('should return clients with birthday today', () => {
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const day = today.getDate().toString().padStart(2, '0');
      const differentDay = today.getDate() === 28 ? '01' : (today.getDate() + 1).toString().padStart(2, '0');
      
      const clients: Client[] = [
        createClient(`1990-${month}-${day}`),
        { ...createClient(`1990-${month}-${differentDay}`), id: 'client-2' },
      ];
      
      const birthdayClients = getBirthdayClientsToday(clients);
      expect(birthdayClients).toHaveLength(1);
      expect(birthdayClients[0].id).toBe('client-1');
    });
  });
});
