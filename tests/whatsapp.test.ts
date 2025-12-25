import { describe, it, expect } from 'vitest';

import {
  formatPhoneForWhatsApp,
  prepareAppointmentData,
  generateConfirmationMessage,
  generateReminderMessage,
  generateCancellationMessage,
  generateCompletedMessage,
  generateMessage,
  generateWhatsAppUrl,
  generateContactMessage,
} from '../lib/whatsapp';
import { Appointment, Client, Barber, Service, ShopSettings } from '../types';

// Mock data
const mockAppointment: Appointment = {
  id: 'apt-1',
  clientId: 'client-1',
  barberId: 'barber-1',
  serviceIds: ['service-1', 'service-2'],
  date: '2024-12-25',
  time: '14:00',
  status: 'scheduled',
  totalPrice: 80,
  createdAt: '2024-12-20T10:00:00.000Z',
};

const mockClient: Client = {
  id: 'client-1',
  name: 'João Silva',
  phone: '11999998888',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const mockBarber: Barber = {
  id: 'barber-1',
  name: 'Carlos Barbeiro',
  phone: '11988887777',
  commissionRate: 50,
  isActive: true,
  createdAt: '2024-01-01T00:00:00.000Z',
};

const mockServices: Service[] = [
  {
    id: 'service-1',
    name: 'Corte',
    price: 50,
    duration: 30,
    isActive: true,
  },
  {
    id: 'service-2',
    name: 'Barba',
    price: 30,
    duration: 20,
    isActive: true,
  },
];

const mockSettings: ShopSettings = {
  barbershopName: 'Barbearia Teste',
  openTime: '09:00',
  closeTime: '19:00',
  workDays: [1, 2, 3, 4, 5, 6],
  slotDuration: 30,
  currency: 'BRL',
  loyaltyEnabled: false,
  pointsPerReal: 1,
  referralEnabled: false,
  referralBonusPoints: 100,
  referredBonusPoints: 50,
  birthdayBonusEnabled: false,
  birthdayBonusPoints: 200,
};

describe('WhatsApp Integration', () => {
  describe('formatPhoneForWhatsApp', () => {
    it('should format phone with country code', () => {
      expect(formatPhoneForWhatsApp('11999998888')).toBe('5511999998888');
    });

    it('should not duplicate country code', () => {
      expect(formatPhoneForWhatsApp('5511999998888')).toBe('5511999998888');
    });

    it('should remove special characters', () => {
      expect(formatPhoneForWhatsApp('(11) 99999-8888')).toBe('5511999998888');
    });

    it('should remove leading zero', () => {
      expect(formatPhoneForWhatsApp('011999998888')).toBe('5511999998888');
    });

    it('should use custom country code', () => {
      expect(formatPhoneForWhatsApp('999998888', '1')).toBe('1999998888');
    });
  });

  describe('prepareAppointmentData', () => {
    it('should prepare appointment data correctly', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );

      expect(data.clientName).toBe('João Silva');
      expect(data.barberName).toBe('Carlos Barbeiro');
      expect(data.services).toBe('Corte, Barba');
      expect(data.time).toBe('14:00');
      expect(data.barbershopName).toBe('Barbearia Teste');
    });

    it('should handle missing client', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        undefined,
        mockBarber,
        mockServices,
        mockSettings
      );

      expect(data.clientName).toBe('Cliente');
    });

    it('should handle missing barber', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        undefined,
        mockServices,
        mockSettings
      );

      expect(data.barberName).toBe('Barbeiro');
    });
  });

  describe('generateConfirmationMessage', () => {
    it('should generate confirmation message with all details', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );
      const message = generateConfirmationMessage(data);

      expect(message).toContain('Agendamento Confirmado');
      expect(message).toContain('João Silva');
      expect(message).toContain('Carlos Barbeiro');
      expect(message).toContain('Corte, Barba');
      expect(message).toContain('14:00');
      expect(message).toContain('Barbearia Teste');
    });
  });

  describe('generateReminderMessage', () => {
    it('should generate reminder message', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );
      const message = generateReminderMessage(data);

      expect(message).toContain('Lembrete');
      expect(message).toContain('João Silva');
    });
  });

  describe('generateCancellationMessage', () => {
    it('should generate cancellation message', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );
      const message = generateCancellationMessage(data);

      expect(message).toContain('Cancelado');
      expect(message).toContain('João Silva');
    });
  });

  describe('generateCompletedMessage', () => {
    it('should generate completed message', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );
      const message = generateCompletedMessage(data);

      expect(message).toContain('Obrigado');
      expect(message).toContain('João Silva');
    });
  });

  describe('generateMessage', () => {
    it('should generate correct message type', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );

      expect(generateMessage('confirmation', data)).toContain('Confirmado');
      expect(generateMessage('reminder', data)).toContain('Lembrete');
      expect(generateMessage('cancellation', data)).toContain('Cancelado');
      expect(generateMessage('completed', data)).toContain('Obrigado');
    });

    it('should handle custom message', () => {
      const data = prepareAppointmentData(
        mockAppointment,
        mockClient,
        mockBarber,
        mockServices,
        mockSettings
      );
      const customMsg = 'Mensagem personalizada';

      expect(generateMessage('custom', data, customMsg)).toBe(customMsg);
    });
  });

  describe('generateWhatsAppUrl', () => {
    it('should generate valid WhatsApp URL', () => {
      const url = generateWhatsAppUrl('11999998888', 'Olá!');

      expect(url).toContain('wa.me');
      expect(url).toContain('5511999998888');
      expect(url).toContain('text=');
    });

    it('should encode message properly', () => {
      const url = generateWhatsAppUrl('11999998888', 'Olá! Como vai?');

      expect(url).toContain(encodeURIComponent('Olá! Como vai?'));
    });
  });

  describe('generateContactMessage', () => {
    it('should generate contact message', () => {
      const message = generateContactMessage('João', 'Barbearia Teste');

      expect(message).toContain('João');
      expect(message).toContain('Barbearia Teste');
    });
  });
});
