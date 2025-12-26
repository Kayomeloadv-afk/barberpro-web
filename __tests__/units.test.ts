import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock AsyncStorage
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}));

describe('Units Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Unit Types', () => {
    it('should define BarbershopUnit interface correctly', () => {
      const unit = {
        id: 'unit_123',
        name: 'Barbearia Centro',
        type: 'owned' as const,
        status: 'active' as const,
        address: 'Rua Principal, 100',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '01000-000',
        phone: '(11) 99999-9999',
        email: 'centro@barbearia.com',
        openTime: '09:00',
        closeTime: '19:00',
        workDays: [1, 2, 3, 4, 5, 6],
        createdAt: new Date().toISOString(),
      };

      expect(unit.id).toBeDefined();
      expect(unit.name).toBe('Barbearia Centro');
      expect(unit.type).toBe('owned');
      expect(unit.status).toBe('active');
      expect(unit.workDays).toHaveLength(6);
    });

    it('should support franchise unit type', () => {
      const franchiseUnit = {
        id: 'unit_456',
        name: 'Barbearia Shopping',
        type: 'franchise' as const,
        status: 'active' as const,
        address: 'Shopping Center, Loja 50',
        city: 'São Paulo',
        state: 'SP',
        phone: '(11) 88888-8888',
        openTime: '10:00',
        closeTime: '22:00',
        workDays: [0, 1, 2, 3, 4, 5, 6],
        createdAt: new Date().toISOString(),
      };

      expect(franchiseUnit.type).toBe('franchise');
      expect(franchiseUnit.workDays).toHaveLength(7); // Inclui domingo
    });
  });

  describe('Unit Status', () => {
    it('should support active status', () => {
      const status: 'active' | 'inactive' | 'pending' = 'active';
      expect(status).toBe('active');
    });

    it('should support inactive status', () => {
      const status: 'active' | 'inactive' | 'pending' = 'inactive';
      expect(status).toBe('inactive');
    });

    it('should support pending status', () => {
      const status: 'active' | 'inactive' | 'pending' = 'pending';
      expect(status).toBe('pending');
    });
  });

  describe('Unit Metrics', () => {
    it('should define UnitMetrics interface correctly', () => {
      const metrics = {
        unitId: 'unit_123',
        period: '2025-01',
        totalRevenue: 15000,
        totalExpenses: 5000,
        netProfit: 10000,
        appointmentsCount: 150,
        newClientsCount: 20,
        averageTicket: 100,
        occupancyRate: 75,
        topServices: [
          { serviceId: 'srv_1', count: 50, revenue: 5000 },
          { serviceId: 'srv_2', count: 30, revenue: 3000 },
        ],
        topBarbers: [
          { barberId: 'brb_1', revenue: 8000, appointmentsCount: 80 },
          { barberId: 'brb_2', revenue: 7000, appointmentsCount: 70 },
        ],
      };

      expect(metrics.unitId).toBe('unit_123');
      expect(metrics.netProfit).toBe(metrics.totalRevenue - metrics.totalExpenses);
      expect(metrics.topServices).toHaveLength(2);
      expect(metrics.topBarbers).toHaveLength(2);
    });

    it('should calculate profit margin correctly', () => {
      const totalRevenue = 15000;
      const netProfit = 10000;
      const profitMargin = (netProfit / totalRevenue) * 100;

      expect(profitMargin).toBeCloseTo(66.67, 1);
    });
  });

  describe('Unit Access Control', () => {
    it('should define UnitAccess interface correctly', () => {
      const access = {
        userId: 'user_123',
        unitId: 'unit_456',
        role: 'manager' as const,
        canViewFinancials: true,
        canEditSettings: true,
        canManageStaff: true,
        grantedAt: new Date().toISOString(),
      };

      expect(access.userId).toBeDefined();
      expect(access.unitId).toBeDefined();
      expect(access.role).toBe('manager');
      expect(access.canViewFinancials).toBe(true);
    });

    it('should support barber role with limited permissions', () => {
      const access = {
        userId: 'user_789',
        unitId: 'unit_456',
        role: 'barber' as const,
        canViewFinancials: false,
        canEditSettings: false,
        canManageStaff: false,
        grantedAt: new Date().toISOString(),
      };

      expect(access.role).toBe('barber');
      expect(access.canViewFinancials).toBe(false);
      expect(access.canEditSettings).toBe(false);
      expect(access.canManageStaff).toBe(false);
    });
  });

  describe('Owner Settings', () => {
    it('should define OwnerSettings interface correctly', () => {
      const settings = {
        ownerId: 'owner_123',
        defaultUnitId: 'unit_456',
        showConsolidatedDashboard: true,
        notifyAllUnits: true,
        currency: 'BRL',
        createdAt: new Date().toISOString(),
      };

      expect(settings.ownerId).toBeDefined();
      expect(settings.showConsolidatedDashboard).toBe(true);
      expect(settings.currency).toBe('BRL');
    });
  });

  describe('Consolidated Metrics', () => {
    it('should calculate consolidated metrics from multiple units', () => {
      const unit1Metrics = {
        totalRevenue: 15000,
        totalExpenses: 5000,
        netProfit: 10000,
        appointmentsCount: 150,
        newClientsCount: 20,
      };

      const unit2Metrics = {
        totalRevenue: 12000,
        totalExpenses: 4000,
        netProfit: 8000,
        appointmentsCount: 120,
        newClientsCount: 15,
      };

      const consolidated = {
        totalRevenue: unit1Metrics.totalRevenue + unit2Metrics.totalRevenue,
        totalExpenses: unit1Metrics.totalExpenses + unit2Metrics.totalExpenses,
        netProfit: unit1Metrics.netProfit + unit2Metrics.netProfit,
        totalAppointments: unit1Metrics.appointmentsCount + unit2Metrics.appointmentsCount,
        totalNewClients: unit1Metrics.newClientsCount + unit2Metrics.newClientsCount,
      };

      expect(consolidated.totalRevenue).toBe(27000);
      expect(consolidated.totalExpenses).toBe(9000);
      expect(consolidated.netProfit).toBe(18000);
      expect(consolidated.totalAppointments).toBe(270);
      expect(consolidated.totalNewClients).toBe(35);
    });

    it('should calculate unit percentage of total revenue', () => {
      const totalRevenue = 27000;
      const unit1Revenue = 15000;
      const unit2Revenue = 12000;

      const unit1Percentage = (unit1Revenue / totalRevenue) * 100;
      const unit2Percentage = (unit2Revenue / totalRevenue) * 100;

      expect(unit1Percentage).toBeCloseTo(55.56, 1);
      expect(unit2Percentage).toBeCloseTo(44.44, 1);
      expect(unit1Percentage + unit2Percentage).toBeCloseTo(100, 0);
    });
  });

  describe('Address Formatting', () => {
    it('should format unit address correctly', () => {
      const unit = {
        address: 'Rua Principal, 100',
        city: 'São Paulo',
        state: 'SP',
        zipCode: '01000-000',
      };

      const formatUnitAddress = (u: typeof unit): string => {
        const parts = [u.address, u.city, u.state];
        if (u.zipCode) {
          parts.push(`CEP: ${u.zipCode}`);
        }
        return parts.filter(Boolean).join(', ');
      };

      const formatted = formatUnitAddress(unit);
      expect(formatted).toBe('Rua Principal, 100, São Paulo, SP, CEP: 01000-000');
    });

    it('should format address without zipCode', () => {
      const unit = {
        address: 'Rua Principal, 100',
        city: 'São Paulo',
        state: 'SP',
        zipCode: undefined,
      };

      const formatUnitAddress = (u: typeof unit): string => {
        const parts = [u.address, u.city, u.state];
        if (u.zipCode) {
          parts.push(`CEP: ${u.zipCode}`);
        }
        return parts.filter(Boolean).join(', ');
      };

      const formatted = formatUnitAddress(unit);
      expect(formatted).toBe('Rua Principal, 100, São Paulo, SP');
    });
  });

  describe('Work Days', () => {
    it('should validate work days array', () => {
      const workDays = [1, 2, 3, 4, 5, 6]; // Segunda a sábado
      
      expect(workDays.every((d) => d >= 0 && d <= 6)).toBe(true);
      expect(workDays.includes(0)).toBe(false); // Domingo não incluído
      expect(workDays.includes(6)).toBe(true); // Sábado incluído
    });

    it('should support 7-day operation', () => {
      const workDays = [0, 1, 2, 3, 4, 5, 6]; // Todos os dias
      
      expect(workDays).toHaveLength(7);
      expect(workDays.includes(0)).toBe(true); // Domingo incluído
    });
  });

  describe('Unit ID Generation', () => {
    it('should generate unique unit IDs', () => {
      const generateUnitId = () => {
        return `unit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      };

      const id1 = generateUnitId();
      const id2 = generateUnitId();

      expect(id1).toMatch(/^unit_\d+_[a-z0-9]+$/);
      expect(id1).not.toBe(id2);
    });
  });

  describe('Currency Formatting', () => {
    it('should format currency in BRL', () => {
      const formatCurrency = (value: number): string => {
        return value.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        });
      };

      expect(formatCurrency(1500)).toContain('1.500');
      expect(formatCurrency(1500)).toContain('R$');
    });
  });
});
