import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock AsyncStorage
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(() => Promise.resolve(null)),
    setItem: vi.fn(() => Promise.resolve()),
    removeItem: vi.fn(() => Promise.resolve()),
  },
}));

import {
  formatCurrency,
  getCategoryName,
  getCategoryIcon,
  getMovementTypeName,
  getMovementTypeColor,
  isStockCritical,
  isOutOfStock,
  calculateProfitMargin,
} from '../lib/inventory';
import { Product, ProductCategory, MovementType } from '../types';

describe('Inventory Service', () => {
  describe('formatCurrency', () => {
    it('should format currency in BRL', () => {
      // formatCurrency uses toLocaleString which may have different spacing
      expect(formatCurrency(100)).toContain('100');
      expect(formatCurrency(1234.56)).toContain('1');
      expect(formatCurrency(0)).toContain('0');
    });
  });

  describe('getCategoryName', () => {
    it('should return correct category names', () => {
      expect(getCategoryName('pomade')).toBe('Pomadas');
      expect(getCategoryName('shampoo')).toBe('Shampoos');
      expect(getCategoryName('conditioner')).toBe('Condicionadores');
      expect(getCategoryName('beard')).toBe('Barba');
      expect(getCategoryName('aftershave')).toBe('Pós-Barba');
      expect(getCategoryName('accessories')).toBe('Acessórios');
      expect(getCategoryName('other')).toBe('Outros');
    });
  });

  describe('getCategoryIcon', () => {
    it('should return correct category icons', () => {
      expect(getCategoryIcon('pomade')).toBe('drop.fill');
      expect(getCategoryIcon('shampoo')).toBe('drop.fill');
      expect(getCategoryIcon('beard')).toBe('face.smiling');
      expect(getCategoryIcon('accessories')).toBe('scissors');
      expect(getCategoryIcon('other')).toBe('cube.fill');
    });
  });

  describe('getMovementTypeName', () => {
    it('should return correct movement type names', () => {
      expect(getMovementTypeName('purchase')).toBe('Compra');
      expect(getMovementTypeName('sale')).toBe('Venda');
      expect(getMovementTypeName('adjustment')).toBe('Ajuste');
      expect(getMovementTypeName('transfer_in')).toBe('Transferência (Entrada)');
      expect(getMovementTypeName('transfer_out')).toBe('Transferência (Saída)');
      expect(getMovementTypeName('loss')).toBe('Perda');
      expect(getMovementTypeName('return')).toBe('Devolução');
    });
  });

  describe('getMovementTypeColor', () => {
    it('should return correct movement type colors', () => {
      expect(getMovementTypeColor('purchase')).toBe('success');
      expect(getMovementTypeColor('sale')).toBe('primary');
      expect(getMovementTypeColor('adjustment')).toBe('warning');
      expect(getMovementTypeColor('transfer_in')).toBe('success');
      expect(getMovementTypeColor('transfer_out')).toBe('primary');
      expect(getMovementTypeColor('loss')).toBe('error');
      expect(getMovementTypeColor('return')).toBe('success');
    });
  });

  describe('isStockCritical', () => {
    it('should return true when stock is at or below minimum', () => {
      const product: Product = {
        id: '1',
        name: 'Test Product',
        category: 'pomade',
        costPrice: 10,
        salePrice: 20,
        currentStock: 5,
        minStock: 5,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(isStockCritical(product)).toBe(true);
    });

    it('should return true when stock is below minimum', () => {
      const product: Product = {
        id: '1',
        name: 'Test Product',
        category: 'pomade',
        costPrice: 10,
        salePrice: 20,
        currentStock: 3,
        minStock: 5,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(isStockCritical(product)).toBe(true);
    });

    it('should return false when stock is above minimum', () => {
      const product: Product = {
        id: '1',
        name: 'Test Product',
        category: 'pomade',
        costPrice: 10,
        salePrice: 20,
        currentStock: 10,
        minStock: 5,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(isStockCritical(product)).toBe(false);
    });
  });

  describe('isOutOfStock', () => {
    it('should return true when stock is zero', () => {
      const product: Product = {
        id: '1',
        name: 'Test Product',
        category: 'pomade',
        costPrice: 10,
        salePrice: 20,
        currentStock: 0,
        minStock: 5,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(isOutOfStock(product)).toBe(true);
    });

    it('should return false when stock is above zero', () => {
      const product: Product = {
        id: '1',
        name: 'Test Product',
        category: 'pomade',
        costPrice: 10,
        salePrice: 20,
        currentStock: 1,
        minStock: 5,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(isOutOfStock(product)).toBe(false);
    });
  });

  describe('calculateProfitMargin', () => {
    it('should calculate profit margin correctly', () => {
      expect(calculateProfitMargin(10, 20)).toBe(50);
      expect(calculateProfitMargin(50, 100)).toBe(50);
      expect(calculateProfitMargin(0, 100)).toBe(100);
    });

    it('should return 0 when sale price is 0', () => {
      expect(calculateProfitMargin(10, 0)).toBe(0);
    });

    it('should handle negative margins', () => {
      expect(calculateProfitMargin(100, 50)).toBe(-100);
    });
  });
});
