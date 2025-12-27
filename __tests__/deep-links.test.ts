import { describe, it, expect } from 'vitest';

// Mock das funções que serão testadas
const generateShopId = (barbershopName: string): string => {
  return barbershopName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const generateBookingLink = (
  barbershopName: string,
  options?: { barberId?: string; serviceId?: string; date?: string }
): string => {
  const shopId = generateShopId(barbershopName);
  const baseUrl = 'https://barberpro.app';
  let url = `${baseUrl}/agendar/${shopId}`;
  
  const params = new URLSearchParams();
  if (options?.barberId) params.append('barbeiro', options.barberId);
  if (options?.serviceId) params.append('servico', options.serviceId);
  if (options?.date) params.append('data', options.date);
  
  const queryString = params.toString();
  if (queryString) {
    url += `?${queryString}`;
  }
  
  return url;
};

const generateReferralLink = (barbershopName: string, referralCode: string): string => {
  const shopId = generateShopId(barbershopName);
  return `https://barberpro.app/agendar/${shopId}?codigo=${referralCode}`;
};

const generateBookingMessage = (
  barbershopName: string,
  bookingUrl: string,
  options?: { clientName?: string; customMessage?: string }
): string => {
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
};

const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

const parseDeepLink = (url: string): { path: string; params: Record<string, string> } | null => {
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
};

describe('Deep Links', () => {
  describe('generateShopId', () => {
    it('deve gerar ID a partir do nome da barbearia', () => {
      expect(generateShopId('Barbearia do João')).toBe('barbearia-do-joao');
    });

    it('deve remover acentos', () => {
      expect(generateShopId('Barbearia São Paulo')).toBe('barbearia-sao-paulo');
    });

    it('deve remover caracteres especiais', () => {
      expect(generateShopId('Barbearia & Estilo!')).toBe('barbearia-estilo');
    });

    it('deve lidar com múltiplos espaços', () => {
      expect(generateShopId('Barbearia   do   Centro')).toBe('barbearia-do-centro');
    });

    it('deve remover hífens do início e fim', () => {
      expect(generateShopId('  Barbearia  ')).toBe('barbearia');
    });
  });

  describe('generateBookingLink', () => {
    it('deve gerar link básico de agendamento', () => {
      const link = generateBookingLink('Minha Barbearia');
      expect(link).toBe('https://barberpro.app/agendar/minha-barbearia');
    });

    it('deve incluir parâmetro de barbeiro', () => {
      const link = generateBookingLink('Minha Barbearia', { barberId: 'barber123' });
      expect(link).toBe('https://barberpro.app/agendar/minha-barbearia?barbeiro=barber123');
    });

    it('deve incluir múltiplos parâmetros', () => {
      const link = generateBookingLink('Minha Barbearia', {
        barberId: 'barber123',
        serviceId: 'service456',
        date: '2025-01-15',
      });
      expect(link).toContain('barbeiro=barber123');
      expect(link).toContain('servico=service456');
      expect(link).toContain('data=2025-01-15');
    });

    it('deve gerar URL válida', () => {
      const link = generateBookingLink('Barbearia São Paulo');
      expect(isValidUrl(link)).toBe(true);
    });
  });

  describe('generateReferralLink', () => {
    it('deve gerar link de indicação com código', () => {
      const link = generateReferralLink('Minha Barbearia', 'JOAO1234');
      expect(link).toBe('https://barberpro.app/agendar/minha-barbearia?codigo=JOAO1234');
    });

    it('deve gerar URL válida', () => {
      const link = generateReferralLink('Barbearia do Centro', 'CODE5678');
      expect(isValidUrl(link)).toBe(true);
    });
  });

  describe('generateBookingMessage', () => {
    it('deve gerar mensagem básica', () => {
      const message = generateBookingMessage(
        'Minha Barbearia',
        'https://barberpro.app/agendar/minha-barbearia'
      );
      expect(message).toContain('Minha Barbearia');
      expect(message).toContain('https://barberpro.app/agendar/minha-barbearia');
    });

    it('deve incluir nome do cliente se fornecido', () => {
      const message = generateBookingMessage(
        'Minha Barbearia',
        'https://barberpro.app/agendar/minha-barbearia',
        { clientName: 'Carlos' }
      );
      expect(message).toContain('Olá, Carlos!');
    });

    it('deve usar mensagem personalizada se fornecida', () => {
      const message = generateBookingMessage(
        'Minha Barbearia',
        'https://barberpro.app/agendar/minha-barbearia',
        { customMessage: 'Promoção especial!' }
      );
      expect(message).toContain('Promoção especial!');
    });
  });

  describe('isValidUrl', () => {
    it('deve validar URL correta', () => {
      expect(isValidUrl('https://barberpro.app/agendar/test')).toBe(true);
    });

    it('deve rejeitar URL inválida', () => {
      expect(isValidUrl('not-a-url')).toBe(false);
    });

    it('deve validar URL com parâmetros', () => {
      expect(isValidUrl('https://barberpro.app/agendar/test?codigo=ABC123')).toBe(true);
    });
  });

  describe('parseDeepLink', () => {
    it('deve extrair path e parâmetros', () => {
      const result = parseDeepLink('https://barberpro.app/agendar/minha-barbearia?codigo=ABC123');
      expect(result).not.toBeNull();
      expect(result?.path).toBe('agendar/minha-barbearia');
      expect(result?.params.codigo).toBe('ABC123');
    });

    it('deve retornar null para URL inválida', () => {
      const result = parseDeepLink('not-a-url');
      expect(result).toBeNull();
    });

    it('deve lidar com múltiplos parâmetros', () => {
      const result = parseDeepLink('https://barberpro.app/agendar/test?barbeiro=123&servico=456');
      expect(result?.params.barbeiro).toBe('123');
      expect(result?.params.servico).toBe('456');
    });
  });
});
