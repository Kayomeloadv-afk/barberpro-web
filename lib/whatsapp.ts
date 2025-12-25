import { Appointment, Client, Barber, Service, ShopSettings } from '@/types';

// Dynamic import for react-native to allow testing
let Linking: { canOpenURL: (url: string) => Promise<boolean>; openURL: (url: string) => Promise<void> } | null = null;
try {
  Linking = require('react-native').Linking;
} catch (e) {
  // Running in test environment
}

/**
 * Formata número de telefone para o padrão internacional do WhatsApp
 * Remove caracteres especiais e adiciona código do país se necessário
 */
export function formatPhoneForWhatsApp(phone: string, countryCode: string = '55'): string {
  // Remove todos os caracteres não numéricos
  let cleaned = phone.replace(/\D/g, '');
  
  // Se o número não começar com o código do país, adiciona
  if (!cleaned.startsWith(countryCode)) {
    // Se começar com 0, remove
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    cleaned = countryCode + cleaned;
  }
  
  return cleaned;
}

/**
 * Formata data para exibição amigável
 */
function formatDateFriendly(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  };
  return date.toLocaleDateString('pt-BR', options);
}

/**
 * Formata valor monetário
 */
function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Tipos de mensagem disponíveis
 */
export type WhatsAppMessageType = 
  | 'confirmation'
  | 'reminder'
  | 'cancellation'
  | 'completed'
  | 'custom';

/**
 * Interface para dados do agendamento formatados
 */
interface AppointmentMessageData {
  clientName: string;
  barberName: string;
  services: string;
  date: string;
  time: string;
  totalPrice: string;
  barbershopName: string;
}

/**
 * Prepara os dados do agendamento para a mensagem
 */
export function prepareAppointmentData(
  appointment: Appointment,
  client: Client | undefined,
  barber: Barber | undefined,
  services: (Service | undefined)[],
  settings: ShopSettings
): AppointmentMessageData {
  const serviceNames = services
    .filter(Boolean)
    .map((s) => s!.name)
    .join(', ');

  return {
    clientName: client?.name || 'Cliente',
    barberName: barber?.name || 'Barbeiro',
    services: serviceNames || 'Serviço',
    date: formatDateFriendly(appointment.date),
    time: appointment.time,
    totalPrice: formatCurrency(appointment.totalPrice),
    barbershopName: settings.barbershopName || 'Barbearia',
  };
}

/**
 * Gera mensagem de confirmação de agendamento
 */
export function generateConfirmationMessage(data: AppointmentMessageData): string {
  return `✅ *Agendamento Confirmado!*

Olá, ${data.clientName}! 👋

Seu agendamento na *${data.barbershopName}* foi confirmado:

📅 *Data:* ${data.date}
🕐 *Horário:* ${data.time}
💈 *Barbeiro:* ${data.barberName}
✂️ *Serviços:* ${data.services}
💰 *Valor:* ${data.totalPrice}

Aguardamos você! 🙂

_Responda esta mensagem se precisar reagendar._`;
}

/**
 * Gera mensagem de lembrete de agendamento
 */
export function generateReminderMessage(data: AppointmentMessageData): string {
  return `⏰ *Lembrete de Agendamento*

Olá, ${data.clientName}! 👋

Passando para lembrar do seu agendamento na *${data.barbershopName}*:

📅 *Data:* ${data.date}
🕐 *Horário:* ${data.time}
💈 *Barbeiro:* ${data.barberName}
✂️ *Serviços:* ${data.services}

Até logo! 🙂

_Responda se precisar cancelar ou reagendar._`;
}

/**
 * Gera mensagem de cancelamento
 */
export function generateCancellationMessage(data: AppointmentMessageData): string {
  return `❌ *Agendamento Cancelado*

Olá, ${data.clientName},

Seu agendamento na *${data.barbershopName}* foi cancelado:

📅 Data: ${data.date}
🕐 Horário: ${data.time}

Se desejar reagendar, entre em contato conosco.

Obrigado pela compreensão! 🙏`;
}

/**
 * Gera mensagem de atendimento concluído
 */
export function generateCompletedMessage(data: AppointmentMessageData): string {
  return `✨ *Obrigado pela visita!*

Olá, ${data.clientName}! 👋

Foi um prazer atendê-lo na *${data.barbershopName}*!

✂️ *Serviços realizados:* ${data.services}
💈 *Barbeiro:* ${data.barberName}
💰 *Valor:* ${data.totalPrice}

Esperamos vê-lo novamente em breve! 🙂

⭐ _Se gostou do atendimento, deixe sua avaliação!_`;
}

/**
 * Gera a mensagem baseada no tipo
 */
export function generateMessage(
  type: WhatsAppMessageType,
  data: AppointmentMessageData,
  customMessage?: string
): string {
  switch (type) {
    case 'confirmation':
      return generateConfirmationMessage(data);
    case 'reminder':
      return generateReminderMessage(data);
    case 'cancellation':
      return generateCancellationMessage(data);
    case 'completed':
      return generateCompletedMessage(data);
    case 'custom':
      return customMessage || '';
    default:
      return generateConfirmationMessage(data);
  }
}

/**
 * Gera URL do WhatsApp para envio de mensagem
 */
export function generateWhatsAppUrl(phone: string, message: string): string {
  const formattedPhone = formatPhoneForWhatsApp(phone);
  const encodedMessage = encodeURIComponent(message);
  
  // Usa wa.me que funciona em todas as plataformas
  return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
}

/**
 * Abre o WhatsApp com a mensagem pré-preenchida
 */
export async function openWhatsApp(phone: string, message: string): Promise<boolean> {
  const url = generateWhatsAppUrl(phone, message);
  
  if (!Linking) {
    console.error('Linking não disponível');
    return false;
  }
  
  try {
    const canOpen = await Linking.canOpenURL(url);
    
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    } else {
      // Tenta abrir o link direto mesmo assim (pode funcionar em alguns casos)
      await Linking.openURL(url);
      return true;
    }
  } catch (error) {
    console.error('Erro ao abrir WhatsApp:', error);
    return false;
  }
}

/**
 * Envia mensagem de confirmação de agendamento via WhatsApp
 */
export async function sendAppointmentConfirmation(
  appointment: Appointment,
  client: Client | undefined,
  barber: Barber | undefined,
  services: (Service | undefined)[],
  settings: ShopSettings
): Promise<boolean> {
  if (!client?.phone) {
    console.error('Cliente não possui telefone cadastrado');
    return false;
  }

  const data = prepareAppointmentData(appointment, client, barber, services, settings);
  const message = generateConfirmationMessage(data);
  
  return openWhatsApp(client.phone, message);
}

/**
 * Envia mensagem de lembrete via WhatsApp
 */
export async function sendAppointmentReminder(
  appointment: Appointment,
  client: Client | undefined,
  barber: Barber | undefined,
  services: (Service | undefined)[],
  settings: ShopSettings
): Promise<boolean> {
  if (!client?.phone) {
    console.error('Cliente não possui telefone cadastrado');
    return false;
  }

  const data = prepareAppointmentData(appointment, client, barber, services, settings);
  const message = generateReminderMessage(data);
  
  return openWhatsApp(client.phone, message);
}

/**
 * Envia mensagem personalizada via WhatsApp
 */
export async function sendCustomMessage(
  phone: string,
  message: string
): Promise<boolean> {
  if (!phone) {
    console.error('Telefone não informado');
    return false;
  }

  return openWhatsApp(phone, message);
}

/**
 * Gera mensagem simples de contato
 */
export function generateContactMessage(clientName: string, barbershopName: string): string {
  return `Olá! Sou ${clientName} e gostaria de falar com a ${barbershopName}.`;
}
