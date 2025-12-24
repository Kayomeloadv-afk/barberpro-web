import { describe, it, expect } from 'vitest';
import {
  LOYALTY_TIERS,
  getClientTier,
  calculatePointsToEarn,
  getTotalPointsEarned,
  getPointsBalance,
  getPointsToNextTier,
  formatPoints,
  canRedeemReward,
  getRedemptionExpirationDate,
} from '../lib/loyalty';

describe('Loyalty System', () => {
  describe('LOYALTY_TIERS', () => {
    it('should have 4 tiers defined', () => {
      expect(LOYALTY_TIERS).toHaveLength(4);
    });

    it('should have tiers in ascending order of minPoints', () => {
      for (let i = 1; i < LOYALTY_TIERS.length; i++) {
        expect(LOYALTY_TIERS[i].minPoints).toBeGreaterThan(LOYALTY_TIERS[i - 1].minPoints);
      }
    });

    it('should have bronze as the first tier with 0 minPoints', () => {
      expect(LOYALTY_TIERS[0].tier).toBe('bronze');
      expect(LOYALTY_TIERS[0].minPoints).toBe(0);
    });

    it('should have diamond as the highest tier', () => {
      expect(LOYALTY_TIERS[LOYALTY_TIERS.length - 1].tier).toBe('diamond');
    });
  });

  describe('getClientTier', () => {
    it('should return bronze for 0 points', () => {
      const tier = getClientTier(0);
      expect(tier.tier).toBe('bronze');
    });

    it('should return bronze for points below silver threshold', () => {
      const tier = getClientTier(499);
      expect(tier.tier).toBe('bronze');
    });

    it('should return silver for points at silver threshold', () => {
      const tier = getClientTier(500);
      expect(tier.tier).toBe('silver');
    });

    it('should return gold for points at gold threshold', () => {
      const tier = getClientTier(1500);
      expect(tier.tier).toBe('gold');
    });

    it('should return diamond for points at diamond threshold', () => {
      const tier = getClientTier(5000);
      expect(tier.tier).toBe('diamond');
    });

    it('should return diamond for very high points', () => {
      const tier = getClientTier(100000);
      expect(tier.tier).toBe('diamond');
    });
  });

  describe('calculatePointsToEarn', () => {
    it('should calculate points correctly with 1:1 ratio', () => {
      const points = calculatePointsToEarn(100, 1, 1);
      expect(points).toBe(100);
    });

    it('should apply tier multiplier correctly', () => {
      const points = calculatePointsToEarn(100, 1, 1.5);
      expect(points).toBe(150);
    });

    it('should apply points per real correctly', () => {
      const points = calculatePointsToEarn(100, 2, 1);
      expect(points).toBe(200);
    });

    it('should combine multipliers correctly', () => {
      const points = calculatePointsToEarn(100, 2, 1.5);
      expect(points).toBe(300);
    });

    it('should floor decimal results', () => {
      const points = calculatePointsToEarn(33, 1, 1.5);
      expect(points).toBe(49); // 33 * 1 * 1.5 = 49.5 -> 49
    });

    it('should return 0 for 0 amount', () => {
      const points = calculatePointsToEarn(0, 1, 1);
      expect(points).toBe(0);
    });
  });

  describe('getTotalPointsEarned', () => {
    it('should return 0 for empty transactions', () => {
      const total = getTotalPointsEarned([], 'client-1');
      expect(total).toBe(0);
    });

    it('should sum only earned points for the client', () => {
      const transactions = [
        { id: '1', clientId: 'client-1', type: 'earned' as const, points: 100, description: '', createdAt: '' },
        { id: '2', clientId: 'client-1', type: 'earned' as const, points: 50, description: '', createdAt: '' },
        { id: '3', clientId: 'client-1', type: 'redeemed' as const, points: -30, description: '', createdAt: '' },
      ];
      const total = getTotalPointsEarned(transactions, 'client-1');
      expect(total).toBe(150); // Only earned points
    });

    it('should filter by client ID', () => {
      const transactions = [
        { id: '1', clientId: 'client-1', type: 'earned' as const, points: 100, description: '', createdAt: '' },
        { id: '2', clientId: 'client-2', type: 'earned' as const, points: 200, description: '', createdAt: '' },
      ];
      const total = getTotalPointsEarned(transactions, 'client-1');
      expect(total).toBe(100);
    });
  });

  describe('getPointsBalance', () => {
    it('should return 0 for empty transactions', () => {
      const balance = getPointsBalance([], 'client-1');
      expect(balance).toBe(0);
    });

    it('should calculate balance including all transaction types', () => {
      const transactions = [
        { id: '1', clientId: 'client-1', type: 'earned' as const, points: 100, description: '', createdAt: '' },
        { id: '2', clientId: 'client-1', type: 'redeemed' as const, points: -30, description: '', createdAt: '' },
        { id: '3', clientId: 'client-1', type: 'bonus' as const, points: 20, description: '', createdAt: '' },
      ];
      const balance = getPointsBalance(transactions, 'client-1');
      expect(balance).toBe(90); // 100 - 30 + 20
    });

    it('should filter by client ID', () => {
      const transactions = [
        { id: '1', clientId: 'client-1', type: 'earned' as const, points: 100, description: '', createdAt: '' },
        { id: '2', clientId: 'client-2', type: 'earned' as const, points: 200, description: '', createdAt: '' },
      ];
      const balance = getPointsBalance(transactions, 'client-1');
      expect(balance).toBe(100);
    });
  });

  describe('getPointsToNextTier', () => {
    it('should return correct info for bronze tier', () => {
      const info = getPointsToNextTier(0);
      expect(info.nextTier?.tier).toBe('silver');
      expect(info.pointsNeeded).toBe(500);
      expect(info.progress).toBe(0);
    });

    it('should calculate progress correctly', () => {
      const info = getPointsToNextTier(250);
      expect(info.nextTier?.tier).toBe('silver');
      expect(info.pointsNeeded).toBe(250);
      expect(info.progress).toBe(50);
    });

    it('should return null nextTier for diamond', () => {
      const info = getPointsToNextTier(5000);
      expect(info.nextTier).toBeNull();
      expect(info.pointsNeeded).toBe(0);
      expect(info.progress).toBe(100);
    });

    it('should cap progress at 100', () => {
      const info = getPointsToNextTier(499);
      expect(info.progress).toBeLessThanOrEqual(100);
    });
  });

  describe('formatPoints', () => {
    it('should format small numbers as is', () => {
      expect(formatPoints(100)).toBe('100');
      expect(formatPoints(999)).toBe('999');
    });

    it('should format thousands with k suffix', () => {
      expect(formatPoints(1000)).toBe('1.0k');
      expect(formatPoints(1500)).toBe('1.5k');
      expect(formatPoints(10000)).toBe('10.0k');
    });

    it('should handle 0', () => {
      expect(formatPoints(0)).toBe('0');
    });
  });

  describe('canRedeemReward', () => {
    it('should return true when client has enough points', () => {
      const result = canRedeemReward(100, 50);
      expect(result.canRedeem).toBe(true);
    });

    it('should return true when points equal cost', () => {
      const result = canRedeemReward(100, 100);
      expect(result.canRedeem).toBe(true);
    });

    it('should return false when client has insufficient points', () => {
      const result = canRedeemReward(50, 100);
      expect(result.canRedeem).toBe(false);
      expect(result.message).toContain('50');
    });
  });

  describe('getRedemptionExpirationDate', () => {
    it('should return a date 30 days in the future by default', () => {
      const expiration = getRedemptionExpirationDate();
      const expirationDate = new Date(expiration);
      const now = new Date();
      const diffDays = Math.round((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBe(30);
    });

    it('should respect custom days parameter', () => {
      const expiration = getRedemptionExpirationDate(7);
      const expirationDate = new Date(expiration);
      const now = new Date();
      const diffDays = Math.round((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBe(7);
    });

    it('should return a valid ISO string', () => {
      const expiration = getRedemptionExpirationDate();
      expect(() => new Date(expiration)).not.toThrow();
    });
  });

  describe('Tier Multipliers', () => {
    it('should have increasing multipliers for higher tiers', () => {
      const bronze = LOYALTY_TIERS.find((t) => t.tier === 'bronze')!;
      const silver = LOYALTY_TIERS.find((t) => t.tier === 'silver')!;
      const gold = LOYALTY_TIERS.find((t) => t.tier === 'gold')!;
      const diamond = LOYALTY_TIERS.find((t) => t.tier === 'diamond')!;

      expect(silver.pointsMultiplier).toBeGreaterThan(bronze.pointsMultiplier);
      expect(gold.pointsMultiplier).toBeGreaterThan(silver.pointsMultiplier);
      expect(diamond.pointsMultiplier).toBeGreaterThan(gold.pointsMultiplier);
    });

    it('should have bronze multiplier of 1', () => {
      const bronze = LOYALTY_TIERS.find((t) => t.tier === 'bronze')!;
      expect(bronze.pointsMultiplier).toBe(1);
    });
  });
});
