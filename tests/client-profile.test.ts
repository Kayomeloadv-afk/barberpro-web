import { describe, it, expect } from 'vitest';

describe('Client Profile', () => {
  // Test client statistics calculation
  describe('Client Statistics', () => {
    it('should calculate total spent correctly', () => {
      const appointments = [
        { status: 'completed', totalPrice: 100 },
        { status: 'completed', totalPrice: 150 },
        { status: 'cancelled', totalPrice: 80 },
      ];

      const completed = appointments.filter((a) => a.status === 'completed');
      const totalSpent = completed.reduce((sum, a) => sum + a.totalPrice, 0);

      expect(totalSpent).toBe(250);
    });

    it('should calculate total visits correctly', () => {
      const appointments = [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'scheduled' },
        { status: 'cancelled' },
      ];

      const totalVisits = appointments.filter((a) => a.status === 'completed').length;
      expect(totalVisits).toBe(2);
    });

    it('should calculate average ticket correctly', () => {
      const appointments = [
        { status: 'completed', totalPrice: 100 },
        { status: 'completed', totalPrice: 200 },
        { status: 'completed', totalPrice: 150 },
      ];

      const completed = appointments.filter((a) => a.status === 'completed');
      const totalSpent = completed.reduce((sum, a) => sum + a.totalPrice, 0);
      const averageTicket = totalSpent / completed.length;

      expect(averageTicket).toBe(150);
    });

    it('should handle zero visits for average ticket', () => {
      const appointments: { status: string; totalPrice: number }[] = [];
      const totalVisits = appointments.filter((a) => a.status === 'completed').length;
      const averageTicket = totalVisits > 0 ? 0 / totalVisits : 0;

      expect(averageTicket).toBe(0);
    });
  });

  // Test favorite services calculation
  describe('Favorite Services', () => {
    it('should count service usage correctly', () => {
      const appointments = [
        { serviceIds: ['s1', 's2'] },
        { serviceIds: ['s1', 's3'] },
        { serviceIds: ['s1'] },
      ];

      const serviceCount: Record<string, number> = {};
      appointments.forEach((appointment) => {
        appointment.serviceIds.forEach((serviceId) => {
          serviceCount[serviceId] = (serviceCount[serviceId] || 0) + 1;
        });
      });

      expect(serviceCount['s1']).toBe(3);
      expect(serviceCount['s2']).toBe(1);
      expect(serviceCount['s3']).toBe(1);
    });

    it('should sort services by usage', () => {
      const serviceCount = { s1: 5, s2: 2, s3: 8, s4: 1 };

      const sorted = Object.entries(serviceCount)
        .sort(([, a], [, b]) => b - a)
        .map(([id, count]) => ({ id, count }));

      expect(sorted[0].id).toBe('s3');
      expect(sorted[0].count).toBe(8);
      expect(sorted[1].id).toBe('s1');
    });
  });

  // Test preferred barber calculation
  describe('Preferred Barber', () => {
    it('should find the most used barber', () => {
      const appointments = [
        { barberId: 'b1' },
        { barberId: 'b2' },
        { barberId: 'b1' },
        { barberId: 'b1' },
        { barberId: 'b2' },
      ];

      const barberCount: Record<string, number> = {};
      appointments.forEach((appointment) => {
        barberCount[appointment.barberId] = (barberCount[appointment.barberId] || 0) + 1;
      });

      const preferredBarberId = Object.entries(barberCount)
        .sort(([, a], [, b]) => b - a)[0]?.[0];

      expect(preferredBarberId).toBe('b1');
      expect(barberCount['b1']).toBe(3);
    });

    it('should handle no appointments', () => {
      const appointments: { barberId: string }[] = [];
      const barberCount: Record<string, number> = {};
      appointments.forEach((appointment) => {
        barberCount[appointment.barberId] = (barberCount[appointment.barberId] || 0) + 1;
      });

      const preferredBarberId = Object.entries(barberCount)
        .sort(([, a], [, b]) => b - a)[0]?.[0];

      expect(preferredBarberId).toBeUndefined();
    });
  });

  // Test appointment sorting
  describe('Appointment Sorting', () => {
    it('should sort appointments by date descending', () => {
      const appointments = [
        { date: '2024-12-20', time: '10:00' },
        { date: '2024-12-25', time: '14:00' },
        { date: '2024-12-22', time: '09:00' },
      ];

      const sorted = [...appointments].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.time.localeCompare(a.time);
      });

      expect(sorted[0].date).toBe('2024-12-25');
      expect(sorted[1].date).toBe('2024-12-22');
      expect(sorted[2].date).toBe('2024-12-20');
    });

    it('should sort by time when dates are equal', () => {
      const appointments = [
        { date: '2024-12-25', time: '10:00' },
        { date: '2024-12-25', time: '14:00' },
        { date: '2024-12-25', time: '09:00' },
      ];

      const sorted = [...appointments].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.time.localeCompare(a.time);
      });

      expect(sorted[0].time).toBe('14:00');
      expect(sorted[1].time).toBe('10:00');
      expect(sorted[2].time).toBe('09:00');
    });
  });

  // Test client data structure
  describe('Client Data', () => {
    it('should have correct structure', () => {
      const client = {
        id: 'client-123',
        name: 'João Silva',
        phone: '11999999999',
        email: 'joao@email.com',
        notes: 'Cliente VIP',
        createdAt: '2024-01-15T10:00:00.000Z',
      };

      expect(client.id).toBeTruthy();
      expect(client.name).toBe('João Silva');
      expect(client.phone).toBe('11999999999');
      expect(client.email).toBe('joao@email.com');
      expect(client.notes).toBe('Cliente VIP');
    });

    it('should handle optional fields', () => {
      const client = {
        id: 'client-456',
        name: 'Maria Santos',
        phone: '',
        createdAt: '2024-06-20T14:30:00.000Z',
      };

      expect(client.id).toBeTruthy();
      expect(client.name).toBe('Maria Santos');
      expect((client as any).email).toBeUndefined();
      expect((client as any).notes).toBeUndefined();
    });
  });

  // Test upcoming appointments count
  describe('Upcoming Appointments', () => {
    it('should count scheduled and confirmed appointments', () => {
      const appointments = [
        { status: 'scheduled' },
        { status: 'confirmed' },
        { status: 'completed' },
        { status: 'cancelled' },
        { status: 'scheduled' },
      ];

      const upcoming = appointments.filter(
        (a) => a.status === 'scheduled' || a.status === 'confirmed'
      ).length;

      expect(upcoming).toBe(3);
    });
  });
});
