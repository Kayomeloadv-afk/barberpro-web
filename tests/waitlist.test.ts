import { describe, it, expect } from 'vitest';
import {
  sortWaitlist,
  getActiveWaitlist,
  getWaitlistByDate,
  isTimeInPreferredRange,
  findMatchingEntries,
  isEntryExpired,
  calculateExpirationDate,
  getStatusLabel,
  getStatusColor,
  getPriorityLabel,
  getPriorityColor,
  calculateWaitlistStats,
} from '../lib/waitlist';
import { WaitlistEntry } from '../types';

describe('Waitlist System', () => {
  const mockEntries: WaitlistEntry[] = [
    {
      id: '1',
      clientId: 'client1',
      serviceIds: ['service1'],
      preferredDate: '2025-12-26',
      status: 'waiting',
      priority: 'normal',
      expiresAt: '2026-01-02T00:00:00.000Z',
      createdAt: '2025-12-25T10:00:00.000Z',
    },
    {
      id: '2',
      clientId: 'client2',
      serviceIds: ['service1', 'service2'],
      preferredDate: '2025-12-26',
      preferredTimeStart: '10:00',
      preferredTimeEnd: '12:00',
      barberId: 'barber1',
      status: 'waiting',
      priority: 'vip',
      flexibleDate: true,
      flexibleBarber: false,
      expiresAt: '2026-01-02T00:00:00.000Z',
      createdAt: '2025-12-25T11:00:00.000Z',
    },
    {
      id: '3',
      clientId: 'client3',
      serviceIds: ['service1'],
      preferredDate: '2025-12-27',
      status: 'notified',
      priority: 'high',
      notifiedAt: '2025-12-25T12:00:00.000Z',
      expiresAt: '2026-01-03T00:00:00.000Z',
      createdAt: '2025-12-24T10:00:00.000Z',
    },
    {
      id: '4',
      clientId: 'client4',
      serviceIds: ['service2'],
      preferredDate: '2025-12-25',
      status: 'converted',
      priority: 'normal',
      convertedAppointmentId: 'apt1',
      expiresAt: '2026-01-01T00:00:00.000Z',
      createdAt: '2025-12-23T10:00:00.000Z',
    },
    {
      id: '5',
      clientId: 'client5',
      serviceIds: ['service1'],
      preferredDate: '2025-12-20',
      status: 'expired',
      priority: 'normal',
      expiresAt: '2025-12-27T00:00:00.000Z',
      createdAt: '2025-12-18T10:00:00.000Z',
    },
  ];

  describe('sortWaitlist', () => {
    it('should sort by priority (VIP first, then high, then normal)', () => {
      const sorted = sortWaitlist(mockEntries);
      expect(sorted[0].priority).toBe('vip');
      expect(sorted[1].priority).toBe('high');
    });

    it('should sort by creation date within same priority', () => {
      const normalEntries = mockEntries.filter((e) => e.priority === 'normal');
      const sorted = sortWaitlist(normalEntries);
      expect(new Date(sorted[0].createdAt).getTime()).toBeLessThanOrEqual(
        new Date(sorted[1].createdAt).getTime()
      );
    });
  });

  describe('getActiveWaitlist', () => {
    it('should return only waiting and notified entries', () => {
      const active = getActiveWaitlist(mockEntries);
      expect(active.length).toBe(3);
      expect(active.every((e) => e.status === 'waiting' || e.status === 'notified')).toBe(true);
    });
  });

  describe('getWaitlistByDate', () => {
    it('should return entries for specific date', () => {
      const entries = getWaitlistByDate(mockEntries, '2025-12-26');
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.every((e) => e.preferredDate === '2025-12-26' || e.flexibleDate)).toBe(true);
    });

    it('should include flexible entries within 3 days', () => {
      const flexibleEntry = mockEntries.find((e) => e.flexibleDate);
      if (flexibleEntry) {
        const nearbyDate = new Date(flexibleEntry.preferredDate);
        nearbyDate.setDate(nearbyDate.getDate() + 2);
        const entries = getWaitlistByDate(mockEntries, nearbyDate.toISOString().split('T')[0]);
        expect(entries.some((e) => e.id === flexibleEntry.id)).toBe(true);
      }
    });
  });

  describe('isTimeInPreferredRange', () => {
    it('should return true if no time preference set', () => {
      const entry: WaitlistEntry = {
        id: 'test',
        clientId: 'client1',
        serviceIds: ['s1'],
        preferredDate: '2025-12-26',
        status: 'waiting',
        priority: 'normal',
        expiresAt: '2026-01-02T00:00:00.000Z',
        createdAt: '2025-12-25T10:00:00.000Z',
      };
      expect(isTimeInPreferredRange('14:00', entry)).toBe(true);
    });

    it('should return true if time is within range', () => {
      const entry: WaitlistEntry = {
        id: 'test',
        clientId: 'client1',
        serviceIds: ['s1'],
        preferredDate: '2025-12-26',
        preferredTimeStart: '10:00',
        preferredTimeEnd: '14:00',
        status: 'waiting',
        priority: 'normal',
        expiresAt: '2026-01-02T00:00:00.000Z',
        createdAt: '2025-12-25T10:00:00.000Z',
      };
      expect(isTimeInPreferredRange('12:00', entry)).toBe(true);
    });

    it('should return false if time is outside range', () => {
      const entry: WaitlistEntry = {
        id: 'test',
        clientId: 'client1',
        serviceIds: ['s1'],
        preferredDate: '2025-12-26',
        preferredTimeStart: '10:00',
        preferredTimeEnd: '12:00',
        status: 'waiting',
        priority: 'normal',
        expiresAt: '2026-01-02T00:00:00.000Z',
        createdAt: '2025-12-25T10:00:00.000Z',
      };
      expect(isTimeInPreferredRange('15:00', entry)).toBe(false);
    });
  });

  describe('findMatchingEntries', () => {
    it('should find entries matching date, time, and barber', () => {
      const matches = findMatchingEntries(mockEntries, '2025-12-26', '11:00', 'barber1');
      expect(matches.length).toBeGreaterThan(0);
    });

    it('should respect barber preference when not flexible', () => {
      const nonFlexibleEntry = mockEntries.find((e) => e.flexibleBarber === false);
      if (nonFlexibleEntry) {
        const matches = findMatchingEntries(
          mockEntries,
          nonFlexibleEntry.preferredDate,
          '11:00',
          'other-barber'
        );
        expect(matches.some((e) => e.id === nonFlexibleEntry.id)).toBe(false);
      }
    });
  });

  describe('isEntryExpired', () => {
    it('should return true for expired entries', () => {
      const expiredEntry: WaitlistEntry = {
        id: 'test',
        clientId: 'client1',
        serviceIds: ['s1'],
        preferredDate: '2025-12-20',
        status: 'waiting',
        priority: 'normal',
        expiresAt: '2025-12-22T00:00:00.000Z',
        createdAt: '2025-12-19T10:00:00.000Z',
      };
      expect(isEntryExpired(expiredEntry)).toBe(true);
    });

    it('should return false for non-expired entries', () => {
      const futureEntry: WaitlistEntry = {
        id: 'test',
        clientId: 'client1',
        serviceIds: ['s1'],
        preferredDate: '2027-12-30',
        status: 'waiting',
        priority: 'normal',
        expiresAt: '2028-01-06T00:00:00.000Z',
        createdAt: '2027-12-25T10:00:00.000Z',
      };
      expect(isEntryExpired(futureEntry)).toBe(false);
    });
  });

  describe('calculateExpirationDate', () => {
    it('should return date 7 days after preferred date', () => {
      const expiration = calculateExpirationDate('2025-12-25');
      const expirationDate = new Date(expiration);
      const preferredDate = new Date('2025-12-25');
      const diffDays = (expirationDate.getTime() - preferredDate.getTime()) / (1000 * 60 * 60 * 24);
      expect(Math.round(diffDays)).toBe(7);
    });
  });

  describe('Status and Priority Labels', () => {
    it('should return correct status labels', () => {
      expect(getStatusLabel('waiting')).toBe('Aguardando');
      expect(getStatusLabel('notified')).toBe('Notificado');
      expect(getStatusLabel('converted')).toBe('Agendado');
      expect(getStatusLabel('expired')).toBe('Expirado');
      expect(getStatusLabel('cancelled')).toBe('Cancelado');
    });

    it('should return correct priority labels', () => {
      expect(getPriorityLabel('normal')).toBe('Normal');
      expect(getPriorityLabel('high')).toBe('Alta');
      expect(getPriorityLabel('vip')).toBe('VIP');
    });

    it('should return colors for status', () => {
      const statusColor = getStatusColor('waiting');
      expect(statusColor).toHaveProperty('bg');
      expect(statusColor).toHaveProperty('text');
    });

    it('should return colors for priority', () => {
      const priorityColor = getPriorityColor('vip');
      expect(typeof priorityColor).toBe('string');
      expect(priorityColor).toMatch(/^#/);
    });
  });

  describe('calculateWaitlistStats', () => {
    it('should calculate correct statistics', () => {
      const stats = calculateWaitlistStats(mockEntries);
      expect(stats.total).toBe(5);
      expect(stats.waiting).toBe(2);
      expect(stats.notified).toBe(1);
      expect(stats.converted).toBe(1);
      expect(stats.expired).toBe(1);
    });

    it('should calculate conversion rate', () => {
      const stats = calculateWaitlistStats(mockEntries);
      expect(stats.conversionRate).toBe(20); // 1 converted out of 5 total = 20%
    });
  });
});
