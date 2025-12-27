import AsyncStorage from '@react-native-async-storage/async-storage';

// Versão atual dos termos - incrementar quando houver alterações significativas
export const TERMS_VERSION = '1.0.0';
export const PRIVACY_VERSION = '1.0.0';

const CONSENT_KEY = '@barberpro:consent';

export interface ConsentRecord {
  termsAccepted: boolean;
  termsVersion: string;
  termsAcceptedAt: string;
  privacyAccepted: boolean;
  privacyVersion: string;
  privacyAcceptedAt: string;
  deviceId?: string;
}

/**
 * Verifica se o usuário já aceitou os termos atuais
 */
export async function hasAcceptedCurrentTerms(): Promise<boolean> {
  try {
    const data = await AsyncStorage.getItem(CONSENT_KEY);
    if (!data) return false;
    
    const consent: ConsentRecord = JSON.parse(data);
    
    // Verifica se aceitou ambos e se as versões são atuais
    return (
      consent.termsAccepted &&
      consent.privacyAccepted &&
      consent.termsVersion === TERMS_VERSION &&
      consent.privacyVersion === PRIVACY_VERSION
    );
  } catch (error) {
    console.error('Erro ao verificar consentimento:', error);
    return false;
  }
}

/**
 * Verifica se precisa de novo aceite (termos atualizados)
 */
export async function needsConsentUpdate(): Promise<{ terms: boolean; privacy: boolean }> {
  try {
    const data = await AsyncStorage.getItem(CONSENT_KEY);
    if (!data) return { terms: true, privacy: true };
    
    const consent: ConsentRecord = JSON.parse(data);
    
    return {
      terms: !consent.termsAccepted || consent.termsVersion !== TERMS_VERSION,
      privacy: !consent.privacyAccepted || consent.privacyVersion !== PRIVACY_VERSION,
    };
  } catch (error) {
    console.error('Erro ao verificar atualização de consentimento:', error);
    return { terms: true, privacy: true };
  }
}

/**
 * Registra o aceite dos termos e política de privacidade
 */
export async function acceptTerms(): Promise<void> {
  try {
    const consent: ConsentRecord = {
      termsAccepted: true,
      termsVersion: TERMS_VERSION,
      termsAcceptedAt: new Date().toISOString(),
      privacyAccepted: true,
      privacyVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date().toISOString(),
    };
    
    await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch (error) {
    console.error('Erro ao salvar consentimento:', error);
    throw error;
  }
}

/**
 * Obtém o registro de consentimento atual
 */
export async function getConsentRecord(): Promise<ConsentRecord | null> {
  try {
    const data = await AsyncStorage.getItem(CONSENT_KEY);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    console.error('Erro ao obter registro de consentimento:', error);
    return null;
  }
}

/**
 * Revoga o consentimento (para fins de teste ou solicitação do usuário)
 */
export async function revokeConsent(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CONSENT_KEY);
  } catch (error) {
    console.error('Erro ao revogar consentimento:', error);
    throw error;
  }
}

/**
 * Formata a data do aceite para exibição
 */
export function formatConsentDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
