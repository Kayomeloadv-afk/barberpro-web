// Serviço de pagamento com integração Stripe
// Este módulo gerencia links de pagamento e QR Codes para pagamentos

import { Linking, Share, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STRIPE_CONFIG_KEY = '@barberpro_stripe_config';

export interface StripeConfig {
  enabled: boolean;
  publishableKey: string;
  secretKey: string; // Apenas para uso no servidor
  accountId?: string;
}

export interface PaymentLink {
  id: string;
  url: string;
  amount: number;
  description: string;
  clientName: string;
  clientPhone?: string;
  appointmentId?: string;
  createdAt: string;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  paidAt?: string;
}

// Salvar configuração do Stripe
export async function saveStripeConfig(config: StripeConfig): Promise<void> {
  await AsyncStorage.setItem(STRIPE_CONFIG_KEY, JSON.stringify(config));
}

// Carregar configuração do Stripe
export async function loadStripeConfig(): Promise<StripeConfig | null> {
  const data = await AsyncStorage.getItem(STRIPE_CONFIG_KEY);
  return data ? JSON.parse(data) : null;
}

// Gerar link de pagamento (simulado - em produção usaria API do Stripe)
export function generatePaymentLink(
  amount: number,
  description: string,
  clientName: string,
  appointmentId?: string
): PaymentLink {
  const id = `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Em produção, isso seria uma chamada à API do Stripe para criar um Payment Link
  // Por enquanto, geramos um link simulado que pode ser substituído pela integração real
  const baseUrl = 'https://checkout.stripe.com/pay';
  const params = new URLSearchParams({
    amount: amount.toString(),
    currency: 'brl',
    description: description,
    client_reference_id: appointmentId || id,
  });
  
  return {
    id,
    url: `${baseUrl}/${id}?${params.toString()}`,
    amount,
    description,
    clientName,
    appointmentId,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
}

// Formatar valor para exibição
export function formatPaymentAmount(amount: number): string {
  return amount.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// Gerar mensagem de pagamento para WhatsApp
export function generateWhatsAppPaymentMessage(
  paymentLink: PaymentLink,
  barbershopName: string
): string {
  const amount = formatPaymentAmount(paymentLink.amount);
  
  return `Olá, ${paymentLink.clientName}! 👋

Seu atendimento na *${barbershopName}* foi concluído com sucesso! ✂️

*Detalhes do pagamento:*
📋 Serviço: ${paymentLink.description}
💰 Valor: ${amount}

💳 *Realize o pagamento pelo link abaixo:*
${paymentLink.url}

Agradecemos a preferência! 🙏

_${barbershopName}_`;
}

// Enviar link de pagamento via WhatsApp
export async function sendPaymentViaWhatsApp(
  phone: string,
  paymentLink: PaymentLink,
  barbershopName: string
): Promise<boolean> {
  try {
    // Formatar número de telefone
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.length === 11) {
      formattedPhone = `55${formattedPhone}`;
    } else if (formattedPhone.length === 10) {
      formattedPhone = `55${formattedPhone}`;
    }
    
    const message = generateWhatsAppPaymentMessage(paymentLink, barbershopName);
    const encodedMessage = encodeURIComponent(message);
    
    const whatsappUrl = `whatsapp://send?phone=${formattedPhone}&text=${encodedMessage}`;
    
    const canOpen = await Linking.canOpenURL(whatsappUrl);
    if (canOpen) {
      await Linking.openURL(whatsappUrl);
      return true;
    }
    
    // Fallback para web
    const webUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    await Linking.openURL(webUrl);
    return true;
  } catch (error) {
    console.error('Erro ao enviar pagamento via WhatsApp:', error);
    return false;
  }
}

// Compartilhar link de pagamento
export async function sharePaymentLink(
  paymentLink: PaymentLink,
  barbershopName: string
): Promise<boolean> {
  try {
    const message = generateWhatsAppPaymentMessage(paymentLink, barbershopName);
    
    await Share.share({
      message,
      title: 'Link de Pagamento',
    });
    
    return true;
  } catch (error) {
    console.error('Erro ao compartilhar link de pagamento:', error);
    return false;
  }
}

// Gerar dados para QR Code (PIX ou link de pagamento)
export function generateQRCodeData(paymentLink: PaymentLink): string {
  // Em produção, isso geraria um código PIX ou QR Code do Stripe
  // Por enquanto, retorna o link de pagamento
  return paymentLink.url;
}

// Gerar código PIX (simulado)
export function generatePixCode(
  amount: number,
  description: string,
  pixKey: string,
  merchantName: string
): string {
  // Formato EMV do PIX (simplificado)
  // Em produção, usaria uma biblioteca para gerar o código correto
  const payload = {
    pixKey,
    merchantName,
    merchantCity: 'SAO PAULO',
    amount: amount.toFixed(2),
    description,
    txId: `pix_${Date.now()}`,
  };
  
  // Retorna uma representação simplificada
  // Em produção, seria o código EMV completo
  return JSON.stringify(payload);
}

// Verificar status do pagamento (simulado)
export async function checkPaymentStatus(paymentId: string): Promise<'pending' | 'paid' | 'expired' | 'cancelled'> {
  // Em produção, isso consultaria a API do Stripe
  // Por enquanto, retorna 'pending'
  return 'pending';
}

// Configuração PIX
export interface PixConfig {
  enabled: boolean;
  pixKey: string;
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  merchantName: string;
}

const PIX_CONFIG_KEY = '@barberpro_pix_config';

export async function savePixConfig(config: PixConfig): Promise<void> {
  await AsyncStorage.setItem(PIX_CONFIG_KEY, JSON.stringify(config));
}

export async function loadPixConfig(): Promise<PixConfig | null> {
  const data = await AsyncStorage.getItem(PIX_CONFIG_KEY);
  return data ? JSON.parse(data) : null;
}
