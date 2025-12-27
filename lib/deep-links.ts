import { Platform, Share, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';

/**
 * Configuração de links do aplicativo
 */
interface LinkConfig {
  // URL base do servidor web (para links de agendamento online)
  webBaseUrl: string;
  // Scheme do deep link do app
  appScheme: string;
  // Nome da barbearia (para mensagens)
  barbershopName: string;
}

/**
 * Obtém a configuração de links baseada no ambiente
 */
export function getLinkConfig(barbershopName: string): LinkConfig {
  // O scheme é definido no app.config.ts
  const scheme = Constants.expoConfig?.scheme;
  const appScheme = Array.isArray(scheme) ? scheme[0] : (scheme || 'barberpro');
  
  // URL base para web - em produção seria o domínio real
  // Por enquanto, usamos o servidor de desenvolvimento ou um placeholder
  const webBaseUrl = __DEV__ 
    ? 'https://barberpro.app' // Placeholder para desenvolvimento
    : 'https://barberpro.app'; // Em produção, seria o domínio real
  
  return {
    webBaseUrl,
    appScheme,
    barbershopName,
  };
}

/**
 * Gera um ID único para a barbearia baseado no nome
 */
export function generateShopId(barbershopName: string): string {
  return barbershopName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-z0-9]+/g, '-') // Substitui caracteres especiais por hífen
    .replace(/^-+|-+$/g, ''); // Remove hífens do início e fim
}

/**
 * Tipos de link disponíveis
 */
export type LinkType = 
  | 'booking' // Agendamento online
  | 'referral' // Indicação
  | 'payment' // Pagamento
  | 'appointment'; // Detalhes do agendamento

/**
 * Gera link de agendamento online
 */
export function generateBookingLink(
  barbershopName: string,
  options?: {
    barberId?: string;
    serviceId?: string;
    date?: string;
  }
): string {
  const config = getLinkConfig(barbershopName);
  const shopId = generateShopId(barbershopName);
  
  let url = `${config.webBaseUrl}/agendar/${shopId}`;
  
  // Adiciona parâmetros opcionais
  const params = new URLSearchParams();
  if (options?.barberId) params.append('barbeiro', options.barberId);
  if (options?.serviceId) params.append('servico', options.serviceId);
  if (options?.date) params.append('data', options.date);
  
  const queryString = params.toString();
  if (queryString) {
    url += `?${queryString}`;
  }
  
  return url;
}

/**
 * Gera deep link para abrir o app diretamente
 */
export function generateDeepLink(
  barbershopName: string,
  path: string,
  params?: Record<string, string>
): string {
  const config = getLinkConfig(barbershopName);
  
  let url = `${config.appScheme}://${path}`;
  
  if (params) {
    const queryString = new URLSearchParams(params).toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  return url;
}

/**
 * Gera link de indicação
 */
export function generateReferralLink(
  barbershopName: string,
  referralCode: string
): string {
  const config = getLinkConfig(barbershopName);
  const shopId = generateShopId(barbershopName);
  
  return `${config.webBaseUrl}/agendar/${shopId}?codigo=${referralCode}`;
}

/**
 * Gera mensagem de agendamento para WhatsApp
 */
export function generateBookingMessage(
  barbershopName: string,
  bookingUrl: string,
  options?: {
    clientName?: string;
    customMessage?: string;
  }
): string {
  const greeting = options?.clientName 
    ? `Olá, ${options.clientName}!` 
    : 'Olá!';
  
  if (options?.customMessage) {
    return `${greeting}\n\n${options.customMessage}\n\n📅 Agende seu horário:\n${bookingUrl}`;
  }
  
  return `${greeting}

Agende seu horário na *${barbershopName}*! 💈

📅 Clique no link abaixo para escolher o melhor horário:
${bookingUrl}

Esperamos você! ✂️`;
}

/**
 * Gera mensagem de indicação para WhatsApp
 */
export function generateReferralMessage(
  barbershopName: string,
  referralCode: string,
  bonusPoints: number
): string {
  const referralLink = generateReferralLink(barbershopName, referralCode);
  const formattedCode = `${referralCode.slice(0, 4)}-${referralCode.slice(4)}`;
  
  return `🎉 *Indiquei você para a ${barbershopName}!*

Use meu código de indicação e ganhe ${bonusPoints} pontos de bônus no seu primeiro atendimento!

🎁 *Código:* ${formattedCode}

📅 Agende agora:
${referralLink}

💈 Esperamos você! ✂️`;
}

/**
 * Gera mensagem de confirmação de agendamento
 */
export function generateAppointmentConfirmationMessage(
  barbershopName: string,
  appointmentDetails: {
    clientName: string;
    date: string;
    time: string;
    barberName: string;
    services: string;
    totalPrice: string;
  }
): string {
  return `✅ *Agendamento Confirmado!*

Olá, ${appointmentDetails.clientName}! 👋

Seu agendamento na *${barbershopName}* foi confirmado:

📅 *Data:* ${appointmentDetails.date}
🕐 *Horário:* ${appointmentDetails.time}
💈 *Barbeiro:* ${appointmentDetails.barberName}
✂️ *Serviços:* ${appointmentDetails.services}
💰 *Valor:* ${appointmentDetails.totalPrice}

Aguardamos você! 🙂

_Responda esta mensagem se precisar reagendar._`;
}

/**
 * Gera mensagem de lembrete de agendamento
 */
export function generateAppointmentReminderMessage(
  barbershopName: string,
  appointmentDetails: {
    clientName: string;
    date: string;
    time: string;
    barberName: string;
    services: string;
  }
): string {
  return `⏰ *Lembrete de Agendamento*

Olá, ${appointmentDetails.clientName}! 👋

Passando para lembrar do seu agendamento na *${barbershopName}*:

📅 *Data:* ${appointmentDetails.date}
🕐 *Horário:* ${appointmentDetails.time}
💈 *Barbeiro:* ${appointmentDetails.barberName}
✂️ *Serviços:* ${appointmentDetails.services}

Até logo! 🙂

_Responda se precisar cancelar ou reagendar._`;
}

/**
 * Copia link para a área de transferência
 */
export async function copyLinkToClipboard(link: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(link);
    return true;
  } catch (error) {
    console.error('Erro ao copiar link:', error);
    return false;
  }
}

/**
 * Compartilha link usando o sistema nativo
 */
export async function shareLink(
  link: string,
  options?: {
    title?: string;
    message?: string;
  }
): Promise<boolean> {
  try {
    const result = await Share.share({
      message: options?.message || link,
      title: options?.title,
      url: Platform.OS === 'ios' ? link : undefined,
    });
    
    return result.action === Share.sharedAction;
  } catch (error) {
    console.error('Erro ao compartilhar link:', error);
    return false;
  }
}

/**
 * Abre link no WhatsApp
 */
export async function openWhatsAppWithLink(
  phone: string,
  message: string
): Promise<boolean> {
  try {
    // Formata o número de telefone
    let formattedPhone = phone.replace(/\D/g, '');
    if (!formattedPhone.startsWith('55')) {
      formattedPhone = '55' + formattedPhone;
    }
    
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    
    const canOpen = await Linking.canOpenURL(whatsappUrl);
    if (canOpen) {
      await Linking.openURL(whatsappUrl);
      return true;
    }
    
    // Tenta abrir mesmo assim
    await Linking.openURL(whatsappUrl);
    return true;
  } catch (error) {
    console.error('Erro ao abrir WhatsApp:', error);
    return false;
  }
}

/**
 * Abre link no navegador
 */
export async function openInBrowser(url: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Erro ao abrir navegador:', error);
    return false;
  }
}

/**
 * Valida se um link é válido
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Extrai parâmetros de um deep link
 */
export function parseDeepLink(url: string): {
  path: string;
  params: Record<string, string>;
} | null {
  try {
    const urlObj = new URL(url);
    const path = urlObj.pathname.replace(/^\/+/, '');
    const params: Record<string, string> = {};
    
    urlObj.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    
    return { path, params };
  } catch {
    return null;
  }
}
