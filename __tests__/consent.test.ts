import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock AsyncStorage
const mockStorage: Record<string, string> = {};
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn((key: string) => Promise.resolve(mockStorage[key] || null)),
    setItem: vi.fn((key: string, value: string) => {
      mockStorage[key] = value;
      return Promise.resolve();
    }),
    removeItem: vi.fn((key: string) => {
      delete mockStorage[key];
      return Promise.resolve();
    }),
  },
}));

import {
  hasAcceptedCurrentTerms,
  needsConsentUpdate,
  acceptTerms,
  getConsentRecord,
  revokeConsent,
  formatConsentDate,
  TERMS_VERSION,
  PRIVACY_VERSION,
} from '../lib/consent';

describe('Consent Service', () => {
  beforeEach(() => {
    // Limpar storage antes de cada teste
    Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
  });

  describe('hasAcceptedCurrentTerms', () => {
    it('deve retornar false quando não há consentimento', async () => {
      const result = await hasAcceptedCurrentTerms();
      expect(result).toBe(false);
    });

    it('deve retornar true quando há consentimento válido', async () => {
      await acceptTerms();
      const result = await hasAcceptedCurrentTerms();
      expect(result).toBe(true);
    });

    it('deve retornar false quando versão dos termos é diferente', async () => {
      mockStorage['@barberpro:consent'] = JSON.stringify({
        termsAccepted: true,
        termsVersion: '0.9.0', // versão antiga
        termsAcceptedAt: new Date().toISOString(),
        privacyAccepted: true,
        privacyVersion: PRIVACY_VERSION,
        privacyAcceptedAt: new Date().toISOString(),
      });
      
      const result = await hasAcceptedCurrentTerms();
      expect(result).toBe(false);
    });

    it('deve retornar false quando versão da privacidade é diferente', async () => {
      mockStorage['@barberpro:consent'] = JSON.stringify({
        termsAccepted: true,
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: new Date().toISOString(),
        privacyAccepted: true,
        privacyVersion: '0.9.0', // versão antiga
        privacyAcceptedAt: new Date().toISOString(),
      });
      
      const result = await hasAcceptedCurrentTerms();
      expect(result).toBe(false);
    });
  });

  describe('needsConsentUpdate', () => {
    it('deve retornar ambos true quando não há consentimento', async () => {
      const result = await needsConsentUpdate();
      expect(result.terms).toBe(true);
      expect(result.privacy).toBe(true);
    });

    it('deve retornar ambos false quando consentimento está atualizado', async () => {
      await acceptTerms();
      const result = await needsConsentUpdate();
      expect(result.terms).toBe(false);
      expect(result.privacy).toBe(false);
    });

    it('deve retornar terms true quando versão dos termos é antiga', async () => {
      mockStorage['@barberpro:consent'] = JSON.stringify({
        termsAccepted: true,
        termsVersion: '0.9.0',
        termsAcceptedAt: new Date().toISOString(),
        privacyAccepted: true,
        privacyVersion: PRIVACY_VERSION,
        privacyAcceptedAt: new Date().toISOString(),
      });
      
      const result = await needsConsentUpdate();
      expect(result.terms).toBe(true);
      expect(result.privacy).toBe(false);
    });
  });

  describe('acceptTerms', () => {
    it('deve salvar consentimento com versões atuais', async () => {
      await acceptTerms();
      const record = await getConsentRecord();
      
      expect(record).not.toBeNull();
      expect(record?.termsAccepted).toBe(true);
      expect(record?.termsVersion).toBe(TERMS_VERSION);
      expect(record?.privacyAccepted).toBe(true);
      expect(record?.privacyVersion).toBe(PRIVACY_VERSION);
    });

    it('deve salvar data do aceite', async () => {
      const before = new Date().toISOString();
      await acceptTerms();
      const after = new Date().toISOString();
      
      const record = await getConsentRecord();
      expect(record?.termsAcceptedAt).toBeDefined();
      expect(record!.termsAcceptedAt! >= before).toBe(true);
      expect(record!.termsAcceptedAt! <= after).toBe(true);
    });
  });

  describe('revokeConsent', () => {
    it('deve remover consentimento', async () => {
      await acceptTerms();
      expect(await hasAcceptedCurrentTerms()).toBe(true);
      
      await revokeConsent();
      expect(await hasAcceptedCurrentTerms()).toBe(false);
    });
  });

  describe('getConsentRecord', () => {
    it('deve retornar null quando não há consentimento', async () => {
      const record = await getConsentRecord();
      expect(record).toBeNull();
    });

    it('deve retornar registro completo quando há consentimento', async () => {
      await acceptTerms();
      const record = await getConsentRecord();
      
      expect(record).toHaveProperty('termsAccepted');
      expect(record).toHaveProperty('termsVersion');
      expect(record).toHaveProperty('termsAcceptedAt');
      expect(record).toHaveProperty('privacyAccepted');
      expect(record).toHaveProperty('privacyVersion');
      expect(record).toHaveProperty('privacyAcceptedAt');
    });
  });

  describe('formatConsentDate', () => {
    it('deve formatar data corretamente', () => {
      const isoDate = '2024-01-15T14:30:00.000Z';
      const formatted = formatConsentDate(isoDate);
      
      // Verifica se contém os elementos esperados (formato pode variar por locale)
      expect(formatted).toContain('15');
      expect(formatted).toContain('01');
      expect(formatted).toContain('2024');
    });
  });

  describe('Versões', () => {
    it('TERMS_VERSION deve estar definida', () => {
      expect(TERMS_VERSION).toBeDefined();
      expect(typeof TERMS_VERSION).toBe('string');
      expect(TERMS_VERSION.length).toBeGreaterThan(0);
    });

    it('PRIVACY_VERSION deve estar definida', () => {
      expect(PRIVACY_VERSION).toBeDefined();
      expect(typeof PRIVACY_VERSION).toBe('string');
      expect(PRIVACY_VERSION.length).toBeGreaterThan(0);
    });
  });
});
