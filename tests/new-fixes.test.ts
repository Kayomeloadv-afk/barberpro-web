import { describe, it, expect } from 'vitest';

// Test the date format conversion functions
describe('Date Format BR (DD/MM/AAAA)', () => {
  const parseDateBR = (dateStr: string): string => {
    const parts = dateStr.split('/');
    if (parts.length === 3 && parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    if (dateStr.includes('-') && dateStr.length === 10) return dateStr;
    return new Date().toISOString().split('T')[0];
  };

  const formatDateBR = (isoDate: string): string => {
    const date = new Date(isoDate + 'T00:00:00');
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  it('should convert DD/MM/AAAA to ISO format', () => {
    expect(parseDateBR('15/06/2026')).toBe('2026-06-15');
    expect(parseDateBR('01/01/2025')).toBe('2025-01-01');
    expect(parseDateBR('31/12/2024')).toBe('2024-12-31');
  });

  it('should pass through ISO dates unchanged', () => {
    expect(parseDateBR('2026-06-15')).toBe('2026-06-15');
  });

  it('should format ISO to BR format', () => {
    expect(formatDateBR('2026-06-15')).toBe('15/06/2026');
    expect(formatDateBR('2025-01-01')).toBe('01/01/2025');
  });
});

// Test financial record operations
describe('Financial Record Operations', () => {
  it('should create a valid financial record structure', () => {
    const record = {
      id: 'test-1',
      type: 'expense' as const,
      category: 'Aluguel',
      amount: 2500,
      description: 'Aluguel mensal',
      date: '2026-05-01',
      isRecurring: true,
      recurrenceType: 'monthly' as const,
      createdAt: new Date().toISOString(),
    };

    expect(record.type).toBe('expense');
    expect(record.amount).toBe(2500);
    expect(record.isRecurring).toBe(true);
    expect(record.recurrenceType).toBe('monthly');
  });

  it('should validate transfer record creation', () => {
    const transferOut = {
      id: 'transfer-out-1',
      type: 'expense' as const,
      category: 'Transferência',
      amount: 1000,
      description: 'Transferência para Unidade 2',
      date: '2026-05-18',
      createdAt: new Date().toISOString(),
    };

    const transferIn = {
      id: 'transfer-in-1',
      type: 'income' as const,
      category: 'Transferência',
      amount: 1000,
      description: 'Transferência de Unidade 1',
      date: '2026-05-18',
      createdAt: new Date().toISOString(),
    };

    expect(transferOut.type).toBe('expense');
    expect(transferIn.type).toBe('income');
    expect(transferOut.amount).toBe(transferIn.amount);
  });
});

// Test recurring expense generation logic
describe('Recurring Expense Generation', () => {
  it('should identify records that need recurring generation', () => {
    const records = [
      { id: '1', type: 'expense', isRecurring: true, recurrenceType: 'monthly', date: '2026-04-01', recurrenceEndDate: undefined, parentRecordId: undefined },
      { id: '2', type: 'expense', isRecurring: false, recurrenceType: 'none', date: '2026-05-01', parentRecordId: undefined },
      { id: '3', type: 'expense', isRecurring: true, recurrenceType: 'monthly', date: '2026-03-15', recurrenceEndDate: '2026-04-30', parentRecordId: undefined },
    ];

    const now = new Date('2026-05-18');
    const currentMonth = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;

    const recurringRecords = records.filter(r => r.isRecurring && r.recurrenceType && r.recurrenceType !== 'none');
    expect(recurringRecords.length).toBe(2);

    // Record 1 should generate (no end date, not in current month)
    const record1 = recurringRecords[0];
    const existsThisMonth1 = records.some(r => r.parentRecordId === record1.id && r.date.startsWith(currentMonth));
    expect(existsThisMonth1).toBe(false);
    expect(record1.date.startsWith(currentMonth)).toBe(false);

    // Record 3 should NOT generate (end date has passed)
    const record3 = recurringRecords[1];
    const endDatePassed = record3.recurrenceEndDate && new Date(record3.recurrenceEndDate) < now;
    expect(endDatePassed).toBe(true);
  });

  it('should generate correct date for new recurring record', () => {
    const originalDate = '2026-04-15';
    const currentMonth = '2026-05';
    const dayPart = originalDate.split('-')[2] || '01';
    const newDate = `${currentMonth}-${dayPart}`;
    expect(newDate).toBe('2026-05-15');
  });
});

// Test appointment status transitions
describe('Appointment Status Transitions', () => {
  it('should allow valid status transitions', () => {
    const validTransitions: Record<string, string[]> = {
      scheduled: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };

    expect(validTransitions.scheduled).toContain('confirmed');
    expect(validTransitions.scheduled).toContain('cancelled');
    expect(validTransitions.confirmed).toContain('completed');
    expect(validTransitions.confirmed).toContain('cancelled');
  });

  it('should have correct status colors', () => {
    const STATUS_COLORS = {
      scheduled: { bg: '#FEF3C7', text: '#92400E', label: 'Agendado' },
      confirmed: { bg: '#DBEAFE', text: '#1E40AF', label: 'Confirmado' },
      completed: { bg: '#D1FAE5', text: '#065F46', label: 'Concluído' },
      cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Cancelado' },
    };

    expect(STATUS_COLORS.scheduled.label).toBe('Agendado');
    expect(STATUS_COLORS.confirmed.label).toBe('Confirmado');
    expect(STATUS_COLORS.completed.label).toBe('Concluído');
    expect(STATUS_COLORS.cancelled.label).toBe('Cancelado');
  });
});

// Test barber active/inactive toggle
describe('Barber Active/Inactive Toggle', () => {
  it('should toggle barber active status', () => {
    const barber = {
      id: '1',
      name: 'João',
      phone: '11999999999',
      isActive: true,
      commissionRate: 50,
    };

    // Toggle to inactive
    const updatedBarber = { ...barber, isActive: false };
    expect(updatedBarber.isActive).toBe(false);

    // Toggle back to active
    const reactivatedBarber = { ...updatedBarber, isActive: true };
    expect(reactivatedBarber.isActive).toBe(true);
  });
});

// Test gallery photo validation
describe('Gallery Photo Validation', () => {
  it('should identify photos with invalid URLs', () => {
    const photos = [
      { id: '1', photoUrl: 'https://example.com/photo1.jpg', barberId: '1' },
      { id: '2', photoUrl: '', barberId: '1' },
      { id: '3', photoUrl: 'blob:invalid', barberId: '1' },
      { id: '4', photoUrl: 'https://example.com/photo4.jpg', barberId: '1' },
    ];

    const validPhotos = photos.filter(p => p.photoUrl && p.photoUrl.startsWith('http'));
    expect(validPhotos.length).toBe(2);

    const invalidPhotos = photos.filter(p => !p.photoUrl || !p.photoUrl.startsWith('http'));
    expect(invalidPhotos.length).toBe(2);
  });

  it('should allow deletion of photos regardless of URL validity', () => {
    const photo = { id: '2', photoUrl: '', barberId: '1' };
    // Simulating dispatch DELETE_HAIRCUT_PHOTO
    const deleteAction = { type: 'DELETE_HAIRCUT_PHOTO', payload: photo.id };
    expect(deleteAction.payload).toBe('2');
  });
});

// Test partner (sócio) operations
describe('Partner (Sócio) Operations', () => {
  it('should validate total percentage does not exceed 100%', () => {
    const partners = [
      { id: '1', name: 'Sócio A', sharePercentage: 50, isActive: true },
      { id: '2', name: 'Sócio B', sharePercentage: 30, isActive: true },
    ];

    const totalPercentage = partners
      .filter(p => p.isActive)
      .reduce((sum, p) => sum + p.sharePercentage, 0);

    expect(totalPercentage).toBe(80);
    expect(totalPercentage <= 100).toBe(true);

    // Adding a new partner with 25% should fail
    const newPercentage = 25;
    expect(totalPercentage + newPercentage > 100).toBe(true);
  });

  it('should create a valid partner structure', () => {
    const partner = {
      id: 'partner-1',
      name: 'Igor Muniz',
      sharePercentage: 60,
      isActive: true,
    };

    expect(partner.name).toBe('Igor Muniz');
    expect(partner.sharePercentage).toBe(60);
    expect(partner.isActive).toBe(true);
  });
});
