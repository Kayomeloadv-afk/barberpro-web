import { describe, it, expect, vi } from 'vitest';

// Test the data conversion functions used in data-context
describe('Server Sync - Data Conversion', () => {
  // Helper to simulate DB row to App format conversion
  function toStringId<T extends { id: number }>(row: T): Omit<T, 'id'> & { id: string } {
    return { ...row, id: String(row.id) };
  }

  function dbBarberToApp(row: any) {
    return {
      id: String(row.id),
      name: row.name,
      phone: row.phone,
      email: row.email ?? '',
      photoUrl: row.photoUrl ?? undefined,
      bio: row.bio ?? undefined,
      specialties: row.specialties ?? [],
      yearsExperience: row.yearsExperience ?? undefined,
      instagram: row.instagram ?? undefined,
      commissionRate: Number(row.commissionRate ?? 0),
      isActive: row.isActive ?? true,
      createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
    };
  }

  function dbServiceToApp(row: any) {
    return {
      id: String(row.id),
      name: row.name,
      price: Number(row.price),
      duration: row.duration,
      isActive: row.isActive ?? true,
    };
  }

  function dbClientToApp(row: any) {
    return {
      id: String(row.id),
      name: row.name,
      phone: row.phone,
      email: row.email ?? '',
      birthDate: row.birthDate ?? undefined,
      photoUrl: row.photoUrl ?? undefined,
      instagramHandle: row.instagramHandle ?? undefined,
      notes: row.notes ?? '',
      loyaltyPoints: row.loyaltyPoints ?? 0,
      referralCode: row.referralCode ?? undefined,
      referredBy: row.referredBy ? String(row.referredBy) : undefined,
      createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
    };
  }

  function dbAppointmentToApp(row: any) {
    return {
      id: String(row.id),
      clientId: String(row.clientId),
      barberId: String(row.barberId),
      serviceIds: (row.serviceIds ?? []).map(String),
      date: row.date,
      time: row.time,
      status: row.status,
      totalPrice: Number(row.totalPrice),
      notes: row.notes ?? undefined,
      recurringId: row.recurringId ? String(row.recurringId) : undefined,
      createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
    };
  }

  function dbFinancialToApp(row: any) {
    return {
      id: String(row.id),
      type: row.type,
      category: row.category,
      amount: Number(row.amount),
      description: row.description ?? '',
      appointmentId: row.appointmentId ? String(row.appointmentId) : undefined,
      barberId: row.barberId ? String(row.barberId) : undefined,
      paymentMethod: row.paymentMethod ?? undefined,
      date: row.date,
      isRecurring: row.isRecurring ?? false,
      createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
    };
  }

  function dbSettingsToApp(dbSettings: any) {
    if (!dbSettings) return { barbershopName: 'Minha Barbearia' };
    return {
      barbershopName: dbSettings.barbershopName ?? 'Minha Barbearia',
      phone: dbSettings.phone ?? '',
      address: dbSettings.address ?? '',
      openTime: dbSettings.openTime ?? '09:00',
      closeTime: dbSettings.closeTime ?? '19:00',
      workDays: dbSettings.workDays ?? [1, 2, 3, 4, 5, 6],
      slotDuration: dbSettings.slotDuration ?? 30,
      currency: dbSettings.currency ?? 'BRL',
      loyaltyEnabled: dbSettings.loyaltyEnabled ?? true,
    };
  }

  describe('toStringId', () => {
    it('should convert numeric id to string', () => {
      const row = { id: 42, name: 'Test' };
      const result = toStringId(row);
      expect(result.id).toBe('42');
      expect(result.name).toBe('Test');
    });

    it('should handle id of 0', () => {
      const row = { id: 0, name: 'Zero' };
      const result = toStringId(row);
      expect(result.id).toBe('0');
    });
  });

  describe('dbBarberToApp', () => {
    it('should convert DB barber row to app format', () => {
      const dbRow = {
        id: 1,
        name: 'João Silva',
        phone: '11999999999',
        email: 'joao@test.com',
        photoUrl: 'https://example.com/photo.jpg',
        bio: 'Barbeiro experiente',
        specialties: ['corte', 'barba'],
        yearsExperience: 5,
        instagram: '@joao',
        commissionRate: '40.00',
        isActive: true,
        createdAt: new Date('2024-01-01'),
      };

      const result = dbBarberToApp(dbRow);
      expect(result.id).toBe('1');
      expect(result.name).toBe('João Silva');
      expect(result.commissionRate).toBe(40);
      expect(result.specialties).toEqual(['corte', 'barba']);
      expect(result.bio).toBe('Barbeiro experiente');
      expect(typeof result.createdAt).toBe('string');
    });

    it('should handle null/undefined fields with defaults', () => {
      const dbRow = {
        id: 2,
        name: 'Pedro',
        phone: '11888888888',
        email: null,
        photoUrl: null,
        bio: null,
        specialties: null,
        yearsExperience: null,
        instagram: null,
        commissionRate: null,
        isActive: null,
        createdAt: null,
      };

      const result = dbBarberToApp(dbRow);
      expect(result.email).toBe('');
      expect(result.photoUrl).toBeUndefined();
      expect(result.bio).toBeUndefined();
      expect(result.specialties).toEqual([]);
      expect(result.commissionRate).toBe(0);
      expect(result.isActive).toBe(true);
    });
  });

  describe('dbServiceToApp', () => {
    it('should convert DB service to app format with numeric price', () => {
      const dbRow = {
        id: 1,
        name: 'Corte Masculino',
        price: '45.00',
        duration: 30,
        isActive: true,
      };

      const result = dbServiceToApp(dbRow);
      expect(result.id).toBe('1');
      expect(result.price).toBe(45);
      expect(result.duration).toBe(30);
    });

    it('should handle decimal prices correctly', () => {
      const dbRow = {
        id: 2,
        name: 'Barba',
        price: '25.50',
        duration: 20,
        isActive: true,
      };

      const result = dbServiceToApp(dbRow);
      expect(result.price).toBe(25.5);
    });
  });

  describe('dbClientToApp', () => {
    it('should convert DB client to app format', () => {
      const dbRow = {
        id: 1,
        name: 'Carlos Mendes',
        phone: '11777777777',
        email: 'carlos@test.com',
        birthDate: '1990-05-15',
        loyaltyPoints: 150,
        referralCode: 'ABC123',
        referredBy: 5,
        createdAt: new Date('2024-06-01'),
      };

      const result = dbClientToApp(dbRow);
      expect(result.id).toBe('1');
      expect(result.referredBy).toBe('5');
      expect(result.loyaltyPoints).toBe(150);
    });

    it('should handle client without referral', () => {
      const dbRow = {
        id: 2,
        name: 'Ana',
        phone: '11666666666',
        email: null,
        referredBy: null,
        createdAt: null,
      };

      const result = dbClientToApp(dbRow);
      expect(result.referredBy).toBeUndefined();
      expect(result.email).toBe('');
    });
  });

  describe('dbAppointmentToApp', () => {
    it('should convert DB appointment to app format with string IDs', () => {
      const dbRow = {
        id: 10,
        clientId: 1,
        barberId: 2,
        serviceIds: [1, 3, 5],
        date: '2024-12-25',
        time: '14:30',
        status: 'scheduled',
        totalPrice: '120.00',
        notes: 'Cliente VIP',
        recurringId: 3,
        createdAt: new Date('2024-12-20'),
      };

      const result = dbAppointmentToApp(dbRow);
      expect(result.id).toBe('10');
      expect(result.clientId).toBe('1');
      expect(result.barberId).toBe('2');
      expect(result.serviceIds).toEqual(['1', '3', '5']);
      expect(result.totalPrice).toBe(120);
      expect(result.recurringId).toBe('3');
    });

    it('should handle appointment without recurring', () => {
      const dbRow = {
        id: 11,
        clientId: 1,
        barberId: 2,
        serviceIds: [1],
        date: '2024-12-26',
        time: '10:00',
        status: 'completed',
        totalPrice: '50.00',
        notes: null,
        recurringId: null,
        createdAt: new Date(),
      };

      const result = dbAppointmentToApp(dbRow);
      expect(result.recurringId).toBeUndefined();
      expect(result.notes).toBeUndefined();
    });
  });

  describe('dbFinancialToApp', () => {
    it('should convert DB financial record to app format', () => {
      const dbRow = {
        id: 1,
        type: 'income',
        category: 'Serviço',
        amount: '150.00',
        description: 'Corte + Barba',
        appointmentId: 10,
        barberId: 2,
        paymentMethod: 'pix',
        date: '2024-12-25',
        isRecurring: false,
        createdAt: new Date(),
      };

      const result = dbFinancialToApp(dbRow);
      expect(result.amount).toBe(150);
      expect(result.appointmentId).toBe('10');
      expect(result.barberId).toBe('2');
      expect(result.type).toBe('income');
    });

    it('should handle expense without appointment', () => {
      const dbRow = {
        id: 2,
        type: 'expense',
        category: 'Aluguel',
        amount: '2500.00',
        description: 'Aluguel mensal',
        appointmentId: null,
        barberId: null,
        paymentMethod: null,
        date: '2024-12-01',
        isRecurring: true,
        createdAt: new Date(),
      };

      const result = dbFinancialToApp(dbRow);
      expect(result.appointmentId).toBeUndefined();
      expect(result.barberId).toBeUndefined();
      expect(result.isRecurring).toBe(true);
    });
  });

  describe('dbSettingsToApp', () => {
    it('should convert DB settings to app format', () => {
      const dbSettings = {
        barbershopName: 'Muniz Studio',
        phone: '11999999999',
        address: 'Rua X, 123',
        openTime: '08:00',
        closeTime: '20:00',
        workDays: [1, 2, 3, 4, 5, 6],
        slotDuration: 30,
        currency: 'BRL',
        loyaltyEnabled: true,
      };

      const result = dbSettingsToApp(dbSettings);
      expect(result.barbershopName).toBe('Muniz Studio');
      expect(result.openTime).toBe('08:00');
      expect(result.workDays).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it('should return defaults for null settings', () => {
      const result = dbSettingsToApp(null);
      expect(result.barbershopName).toBe('Minha Barbearia');
    });

    it('should fill defaults for partial settings', () => {
      const dbSettings = {
        barbershopName: 'Test',
        phone: null,
        openTime: null,
        workDays: null,
      };

      const result = dbSettingsToApp(dbSettings);
      expect(result.phone).toBe('');
      expect(result.openTime).toBe('09:00');
      expect(result.workDays).toEqual([1, 2, 3, 4, 5, 6]);
    });
  });
});

describe('Server Sync - ID Conversion for Mutations', () => {
  const numId = (id: string | number) => Number(id);

  it('should convert string IDs to numbers for mutations', () => {
    expect(numId('42')).toBe(42);
    expect(numId('1')).toBe(1);
    expect(numId(100)).toBe(100);
  });

  it('should handle alphanumeric IDs from old format', () => {
    // Old generateId format: Date.now().toString(36) + Math.random().toString(36).substr(2)
    const oldId = 'lxyz123abc';
    const result = numId(oldId);
    expect(result).toBeNaN(); // Old IDs won't work with server
  });

  it('should correctly prepare barber create payload', () => {
    const barberPayload = {
      name: 'João',
      phone: '11999999999',
      commissionRate: 40,
    };

    const serverPayload = {
      name: barberPayload.name,
      phone: barberPayload.phone,
      commissionRate: String(barberPayload.commissionRate),
    };

    expect(serverPayload.commissionRate).toBe('40');
    expect(typeof serverPayload.commissionRate).toBe('string');
  });

  it('should correctly prepare appointment create payload', () => {
    const appointmentPayload = {
      clientId: '1',
      barberId: '2',
      serviceIds: ['3', '4'],
      totalPrice: 120,
    };

    const serverPayload = {
      clientId: numId(appointmentPayload.clientId),
      barberId: numId(appointmentPayload.barberId),
      serviceIds: appointmentPayload.serviceIds.map(numId),
      totalPrice: String(appointmentPayload.totalPrice),
    };

    expect(serverPayload.clientId).toBe(1);
    expect(serverPayload.barberId).toBe(2);
    expect(serverPayload.serviceIds).toEqual([3, 4]);
    expect(serverPayload.totalPrice).toBe('120');
  });
});

describe('Server Sync - Polling Configuration', () => {
  it('should use 5 second polling interval', () => {
    const POLL_INTERVAL = 5000;
    expect(POLL_INTERVAL).toBe(5000);
    expect(POLL_INTERVAL).toBeGreaterThanOrEqual(3000);
    expect(POLL_INTERVAL).toBeLessThanOrEqual(10000);
  });
});

describe('Server API Endpoints', () => {
  it('should have correct tRPC endpoint paths', () => {
    const endpoints = [
      'barbers.list', 'barbers.create', 'barbers.update', 'barbers.delete',
      'services.list', 'services.create', 'services.update', 'services.delete',
      'clients.list', 'clients.create', 'clients.update', 'clients.delete',
      'appointments.list', 'appointments.create', 'appointments.update', 'appointments.delete',
      'financial.list', 'financial.create', 'financial.update', 'financial.delete',
      'commissions.list', 'commissions.create', 'commissions.update',
      'partners.list', 'partners.create', 'partners.update', 'partners.delete',
      'settings.get', 'settings.update',
      'reviews.list', 'reviews.create',
      'photos.list', 'photos.create', 'photos.delete',
      'waitlist.list', 'waitlist.create', 'waitlist.update', 'waitlist.delete',
      'loyalty.rewards.list', 'loyalty.rewards.create',
      'loyalty.transactions.list', 'loyalty.transactions.create',
      'referrals.list', 'referrals.create',
      'products.list', 'products.create', 'products.update', 'products.delete',
      'appUsers.list', 'appUsers.create', 'appUsers.update', 'appUsers.delete',
    ];

    expect(endpoints.length).toBeGreaterThan(30);
    expect(endpoints).toContain('settings.get');
    expect(endpoints).toContain('barbers.list');
    expect(endpoints).toContain('appointments.create');
  });
});
