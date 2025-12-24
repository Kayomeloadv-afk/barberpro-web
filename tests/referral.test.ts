import { describe, it, expect } from 'vitest';
import {
  generateReferralCode,
  isValidReferralCode,
  findClientByReferralCode,
  canUseReferralCode,
  hasCompletedFirstAppointment,
  getClientReferrals,
  countSuccessfulReferrals,
  countPendingReferrals,
  getTotalReferralPoints,
  formatReferralCode,
  generateShareMessage,
  getReferralStats,
} from '../lib/referral';
import { Client, Referral, PointsTransaction, Appointment } from '../types';

describe('Referral System', () => {
  describe('generateReferralCode', () => {
    it('should generate a valid 8-character code', () => {
      const code = generateReferralCode('João Silva');
      expect(code).toHaveLength(8);
      expect(code).toMatch(/^[A-Z0-9]{8}$/);
    });

    it('should use client name prefix', () => {
      const code = generateReferralCode('Maria');
      expect(code.slice(0, 4)).toBe('MARI');
    });

    it('should pad short names with X', () => {
      const code = generateReferralCode('Jo');
      expect(code.slice(0, 4)).toBe('JOXX');
    });

    it('should handle names with special characters', () => {
      const code = generateReferralCode('José');
      expect(code.slice(0, 4)).toBe('JOSX');
    });

    it('should generate unique codes', () => {
      const codes = new Set();
      for (let i = 0; i < 100; i++) {
        codes.add(generateReferralCode('Test'));
      }
      // Most codes should be unique (allowing some collision)
      expect(codes.size).toBeGreaterThan(90);
    });
  });

  describe('isValidReferralCode', () => {
    it('should return true for valid codes', () => {
      expect(isValidReferralCode('JOAO1A2B')).toBe(true);
      expect(isValidReferralCode('ABCD1234')).toBe(true);
    });

    it('should return false for invalid codes', () => {
      expect(isValidReferralCode('')).toBe(false);
      expect(isValidReferralCode('SHORT')).toBe(false);
      expect(isValidReferralCode('TOOLONGCODE')).toBe(false);
      expect(isValidReferralCode('joao1a2b')).toBe(true); // case insensitive
    });

    it('should handle null/undefined', () => {
      expect(isValidReferralCode(null as any)).toBe(false);
      expect(isValidReferralCode(undefined as any)).toBe(false);
    });
  });

  describe('findClientByReferralCode', () => {
    const clients: Client[] = [
      { id: '1', name: 'João', phone: '123', referralCode: 'JOAO1234', createdAt: '' },
      { id: '2', name: 'Maria', phone: '456', referralCode: 'MARI5678', createdAt: '' },
      { id: '3', name: 'Pedro', phone: '789', createdAt: '' },
    ];

    it('should find client by exact code', () => {
      const client = findClientByReferralCode(clients, 'JOAO1234');
      expect(client?.id).toBe('1');
    });

    it('should be case insensitive', () => {
      const client = findClientByReferralCode(clients, 'joao1234');
      expect(client?.id).toBe('1');
    });

    it('should return undefined for non-existent code', () => {
      const client = findClientByReferralCode(clients, 'XXXX0000');
      expect(client).toBeUndefined();
    });

    it('should return undefined for invalid code format', () => {
      const client = findClientByReferralCode(clients, 'invalid');
      expect(client).toBeUndefined();
    });
  });

  describe('canUseReferralCode', () => {
    const referrer: Client = { id: '1', name: 'João', phone: '123', referralCode: 'JOAO1234', createdAt: '' };
    
    it('should allow valid referral', () => {
      const client: Client = { id: '2', name: 'Maria', phone: '456', createdAt: '' };
      const result = canUseReferralCode(client, referrer);
      expect(result.canUse).toBe(true);
    });

    it('should not allow self-referral', () => {
      const result = canUseReferralCode(referrer, referrer);
      expect(result.canUse).toBe(false);
      expect(result.message).toContain('próprio código');
    });

    it('should not allow if already referred', () => {
      const client: Client = { id: '2', name: 'Maria', phone: '456', referredBy: '3', createdAt: '' };
      const result = canUseReferralCode(client, referrer);
      expect(result.canUse).toBe(false);
      expect(result.message).toContain('já foi indicado');
    });

    it('should not allow if referrer not found', () => {
      const client: Client = { id: '2', name: 'Maria', phone: '456', createdAt: '' };
      const result = canUseReferralCode(client, undefined);
      expect(result.canUse).toBe(false);
      expect(result.message).toContain('inválido');
    });
  });

  describe('hasCompletedFirstAppointment', () => {
    const appointments: Appointment[] = [
      { id: '1', clientId: 'c1', barberId: 'b1', serviceIds: [], date: '', time: '', status: 'completed', totalPrice: 50, createdAt: '' },
      { id: '2', clientId: 'c1', barberId: 'b1', serviceIds: [], date: '', time: '', status: 'scheduled', totalPrice: 50, createdAt: '' },
      { id: '3', clientId: 'c2', barberId: 'b1', serviceIds: [], date: '', time: '', status: 'scheduled', totalPrice: 50, createdAt: '' },
    ];

    it('should return true if client has completed appointment', () => {
      expect(hasCompletedFirstAppointment(appointments, 'c1')).toBe(true);
    });

    it('should return false if client has no completed appointment', () => {
      expect(hasCompletedFirstAppointment(appointments, 'c2')).toBe(false);
    });

    it('should return false for non-existent client', () => {
      expect(hasCompletedFirstAppointment(appointments, 'c99')).toBe(false);
    });
  });

  describe('getClientReferrals', () => {
    const referrals: Referral[] = [
      { id: '1', referrerId: 'c1', referredId: 'c2', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
      { id: '2', referrerId: 'c1', referredId: 'c3', status: 'pending', referrerBonusAwarded: false, referredBonusAwarded: false, createdAt: '' },
      { id: '3', referrerId: 'c2', referredId: 'c4', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
    ];

    it('should return all referrals for a client', () => {
      const result = getClientReferrals(referrals, 'c1');
      expect(result).toHaveLength(2);
    });

    it('should return empty array if no referrals', () => {
      const result = getClientReferrals(referrals, 'c99');
      expect(result).toHaveLength(0);
    });
  });

  describe('countSuccessfulReferrals', () => {
    const referrals: Referral[] = [
      { id: '1', referrerId: 'c1', referredId: 'c2', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
      { id: '2', referrerId: 'c1', referredId: 'c3', status: 'pending', referrerBonusAwarded: false, referredBonusAwarded: false, createdAt: '' },
      { id: '3', referrerId: 'c1', referredId: 'c4', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
    ];

    it('should count only completed referrals', () => {
      expect(countSuccessfulReferrals(referrals, 'c1')).toBe(2);
    });

    it('should return 0 for client with no completed referrals', () => {
      expect(countSuccessfulReferrals(referrals, 'c99')).toBe(0);
    });
  });

  describe('countPendingReferrals', () => {
    const referrals: Referral[] = [
      { id: '1', referrerId: 'c1', referredId: 'c2', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
      { id: '2', referrerId: 'c1', referredId: 'c3', status: 'pending', referrerBonusAwarded: false, referredBonusAwarded: false, createdAt: '' },
    ];

    it('should count only pending referrals', () => {
      expect(countPendingReferrals(referrals, 'c1')).toBe(1);
    });
  });

  describe('getTotalReferralPoints', () => {
    const transactions: PointsTransaction[] = [
      { id: '1', clientId: 'c1', type: 'referral', points: 100, description: '', createdAt: '' },
      { id: '2', clientId: 'c1', type: 'referral', points: 100, description: '', createdAt: '' },
      { id: '3', clientId: 'c1', type: 'earned', points: 50, description: '', createdAt: '' },
      { id: '4', clientId: 'c2', type: 'referral', points: 100, description: '', createdAt: '' },
    ];

    it('should sum only referral type transactions', () => {
      expect(getTotalReferralPoints(transactions, 'c1')).toBe(200);
    });

    it('should return 0 for client with no referral points', () => {
      expect(getTotalReferralPoints(transactions, 'c99')).toBe(0);
    });
  });

  describe('formatReferralCode', () => {
    it('should format code with dash', () => {
      expect(formatReferralCode('JOAO1234')).toBe('JOAO-1234');
    });

    it('should return original if invalid length', () => {
      expect(formatReferralCode('SHORT')).toBe('SHORT');
      expect(formatReferralCode('')).toBe('');
    });
  });

  describe('generateShareMessage', () => {
    it('should generate share message with all details', () => {
      const message = generateShareMessage('Barbearia Top', 'JOAO1234', 50);
      expect(message).toContain('Barbearia Top');
      expect(message).toContain('JOAO-1234');
      expect(message).toContain('50 pontos');
    });
  });

  describe('getReferralStats', () => {
    const referrals: Referral[] = [
      { id: '1', referrerId: 'c1', referredId: 'c2', status: 'completed', referrerBonusAwarded: true, referredBonusAwarded: true, createdAt: '' },
      { id: '2', referrerId: 'c1', referredId: 'c3', status: 'pending', referrerBonusAwarded: false, referredBonusAwarded: false, createdAt: '' },
    ];

    const transactions: PointsTransaction[] = [
      { id: '1', clientId: 'c1', type: 'referral', points: 100, description: '', createdAt: '' },
    ];

    it('should return complete stats', () => {
      const stats = getReferralStats(referrals, transactions, 'c1');
      expect(stats.totalReferrals).toBe(2);
      expect(stats.successfulReferrals).toBe(1);
      expect(stats.pendingReferrals).toBe(1);
      expect(stats.totalPointsEarned).toBe(100);
    });

    it('should return zeros for client with no referrals', () => {
      const stats = getReferralStats(referrals, transactions, 'c99');
      expect(stats.totalReferrals).toBe(0);
      expect(stats.successfulReferrals).toBe(0);
      expect(stats.pendingReferrals).toBe(0);
      expect(stats.totalPointsEarned).toBe(0);
    });
  });
});
