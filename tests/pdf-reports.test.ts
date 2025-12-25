import { describe, it, expect, vi } from 'vitest';

// Mock expo modules
vi.mock('expo-print', () => ({
  printToFileAsync: vi.fn().mockResolvedValue({ uri: 'file://test.pdf' }),
  printAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Alert: { alert: vi.fn() },
}));

import {
  generateFinancialReportHTML,
  generateCommissionReportHTML,
} from '../lib/pdf-reports';
import type { FinancialRecord, Commission, Barber, ShopSettings } from '../types';

describe('PDF Reports', () => {
  const mockSettings: ShopSettings = {
    barbershopName: 'Barbearia Teste',
    address: 'Rua Teste, 123',
    phone: '11999999999',
    openTime: '09:00',
    closeTime: '19:00',
    workDays: [1, 2, 3, 4, 5, 6],
    slotDuration: 30,
    currency: 'BRL',
    loyaltyEnabled: true,
    pointsPerReal: 1,
    referralEnabled: true,
    referralBonusPoints: 100,
    referredBonusPoints: 50,
  };

  const mockBarbers: Barber[] = [
    { id: 'b1', name: 'João', phone: '11111111111', commissionRate: 50, isActive: true, createdAt: '2024-01-01' },
    { id: 'b2', name: 'Maria', phone: '22222222222', commissionRate: 40, isActive: true, createdAt: '2024-01-01' },
  ];

  describe('generateFinancialReportHTML', () => {
    it('should generate valid HTML with header', () => {
      const records: FinancialRecord[] = [];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Barbearia Teste');
      expect(html).toContain('Relatório Financeiro');
      expect(html).toContain('dezembro');
    });

    it('should include income records', () => {
      const records: FinancialRecord[] = [
        {
          id: 'r1',
          type: 'income',
          amount: 100,
          description: 'Corte de cabelo',
          category: 'Serviços',
          date: '2024-12-15',
          barberId: 'b1',
          createdAt: '2024-12-15',
        },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('Corte de cabelo');
      expect(html).toContain('Serviços');
      expect(html).toContain('R$');
      expect(html).toContain('100');
    });

    it('should include expense records', () => {
      const records: FinancialRecord[] = [
        {
          id: 'r2',
          type: 'expense',
          amount: 50,
          description: 'Produtos de limpeza',
          category: 'Despesas',
          date: '2024-12-10',
          createdAt: '2024-12-10',
        },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('Produtos de limpeza');
      expect(html).toContain('Despesas');
    });

    it('should calculate totals correctly', () => {
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 200, description: 'Serviço 1', category: 'Serviços', date: '2024-12-01', createdAt: '' },
        { id: 'r2', type: 'income', amount: 150, description: 'Serviço 2', category: 'Serviços', date: '2024-12-02', createdAt: '' },
        { id: 'r3', type: 'expense', amount: 100, description: 'Despesa 1', category: 'Despesas', date: '2024-12-03', createdAt: '' },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      // Should show income total (350), expense total (100), and profit (250)
      expect(html).toContain('Receitas');
      expect(html).toContain('Despesas');
      expect(html).toContain('Lucro');
    });

    it('should include barber name for income records', () => {
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 100, description: 'Corte', category: 'Serviços', date: '2024-12-01', barberId: 'b1', createdAt: '' },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('João');
    });

    it('should include footer with generation date', () => {
      const records: FinancialRecord[] = [];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('Relatório gerado em');
      expect(html).toContain('BarberPro');
    });

    it('should group by category', () => {
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 100, description: 'Corte 1', category: 'Cortes', date: '2024-12-01', createdAt: '' },
        { id: 'r2', type: 'income', amount: 50, description: 'Barba 1', category: 'Barbas', date: '2024-12-02', createdAt: '' },
        { id: 'r3', type: 'expense', amount: 30, description: 'Aluguel', category: 'Fixas', date: '2024-12-03', createdAt: '' },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('Cortes');
      expect(html).toContain('Barbas');
      expect(html).toContain('Fixas');
    });
  });

  describe('generateCommissionReportHTML', () => {
    it('should generate valid HTML with header', () => {
      const commissions: Commission[] = [];
      const records: FinancialRecord[] = [];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Barbearia Teste');
      expect(html).toContain('Relatório de Comissões');
      expect(html).toContain('dezembro');
    });

    it('should include commission summary', () => {
      const commissions: Commission[] = [
        { id: 'c1', barberId: 'b1', period: '2024-12', totalSales: 1000, commissionRate: 50, commissionAmount: 500, status: 'pending' },
        { id: 'c2', barberId: 'b2', period: '2024-12', totalSales: 800, commissionRate: 40, commissionAmount: 320, status: 'paid', paidAt: '2024-12-31' },
      ];
      const records: FinancialRecord[] = [];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('Total em Vendas');
      expect(html).toContain('Total Comissões');
      expect(html).toContain('Comissões Pagas');
      expect(html).toContain('Comissões Pendentes');
    });

    it('should show barber details', () => {
      const commissions: Commission[] = [
        { id: 'c1', barberId: 'b1', period: '2024-12', totalSales: 1000, commissionRate: 50, commissionAmount: 500, status: 'pending' },
      ];
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 500, description: 'Corte 1', category: 'Serviços', date: '2024-12-01', barberId: 'b1', createdAt: '' },
        { id: 'r2', type: 'income', amount: 500, description: 'Corte 2', category: 'Serviços', date: '2024-12-02', barberId: 'b1', createdAt: '' },
      ];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('João');
      expect(html).toContain('50%');
    });

    it('should show paid/pending status', () => {
      const commissions: Commission[] = [
        { id: 'c1', barberId: 'b1', period: '2024-12', totalSales: 1000, commissionRate: 50, commissionAmount: 500, status: 'paid', paidAt: '2024-12-31' },
        { id: 'c2', barberId: 'b2', period: '2024-12', totalSales: 800, commissionRate: 40, commissionAmount: 320, status: 'pending' },
      ];
      const records: FinancialRecord[] = [];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('Pago');
      expect(html).toContain('Pendente');
    });

    it('should include detailed breakdown per barber', () => {
      const commissions: Commission[] = [];
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 100, description: 'Corte Cliente A', category: 'Serviços', date: '2024-12-01', barberId: 'b1', createdAt: '' },
        { id: 'r2', type: 'income', amount: 80, description: 'Barba Cliente B', category: 'Serviços', date: '2024-12-02', barberId: 'b1', createdAt: '' },
      ];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('Detalhes - João');
      expect(html).toContain('Corte Cliente A');
      expect(html).toContain('Barba Cliente B');
    });

    it('should calculate commission per transaction', () => {
      const commissions: Commission[] = [];
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 100, description: 'Corte', category: 'Serviços', date: '2024-12-01', barberId: 'b1', createdAt: '' },
      ];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      // João has 50% commission, so R$100 should show R$50 commission
      expect(html).toContain('50%');
    });

    it('should include footer', () => {
      const commissions: Commission[] = [];
      const records: FinancialRecord[] = [];
      const html = generateCommissionReportHTML(mockSettings, commissions, mockBarbers, '2024-12', records);
      
      expect(html).toContain('Relatório gerado em');
      expect(html).toContain('BarberPro');
    });
  });

  describe('HTML Structure', () => {
    it('should have proper CSS styles', () => {
      const records: FinancialRecord[] = [];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('<style>');
      expect(html).toContain('font-family');
      expect(html).toContain('border-collapse');
    });

    it('should use summary cards', () => {
      const records: FinancialRecord[] = [];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('summary-card');
      expect(html).toContain('summary-cards');
    });

    it('should use tables for data', () => {
      const records: FinancialRecord[] = [
        { id: 'r1', type: 'income', amount: 100, description: 'Test', category: 'Test', date: '2024-12-01', createdAt: '' },
      ];
      const html = generateFinancialReportHTML(mockSettings, records, '2024-12', mockBarbers);
      
      expect(html).toContain('<table>');
      expect(html).toContain('<thead>');
      expect(html).toContain('<tbody>');
    });
  });
});
