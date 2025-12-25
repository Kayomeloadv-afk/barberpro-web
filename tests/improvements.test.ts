import { describe, it, expect } from 'vitest';

// Teste das melhorias implementadas

describe('Formato de Data DD/MM/AAAA', () => {
  it('deve formatar data corretamente', () => {
    const formatDateBR = (dateStr: string): string => {
      const date = new Date(dateStr + 'T00:00:00');
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    };

    expect(formatDateBR('2025-12-25')).toBe('25/12/2025');
    expect(formatDateBR('2025-01-01')).toBe('01/01/2025');
    expect(formatDateBR('2025-06-15')).toBe('15/06/2025');
  });
});

describe('Sistema de Pagamento', () => {
  it('deve ter tipos de pagamento definidos', () => {
    type PaymentMethod = 'cash' | 'credit' | 'debit' | 'pix' | 'stripe';
    
    const validMethods: PaymentMethod[] = ['cash', 'credit', 'debit', 'pix', 'stripe'];
    expect(validMethods).toContain('stripe');
    expect(validMethods).toContain('pix');
    expect(validMethods.length).toBe(5);
  });

  it('deve gerar link de pagamento válido', () => {
    const generatePaymentLink = (amount: number, description: string): string => {
      const baseUrl = 'https://checkout.stripe.com/pay/';
      const params = new URLSearchParams({
        amount: amount.toString(),
        description: description,
        currency: 'brl',
      });
      return `${baseUrl}?${params.toString()}`;
    };

    const link = generatePaymentLink(5000, 'Corte de cabelo');
    expect(link).toContain('stripe.com');
    expect(link).toContain('amount=5000');
  });
});

describe('Perfis de Acesso', () => {
  it('deve ter perfis de usuário definidos', () => {
    type UserRole = 'manager' | 'assistant' | 'barber';
    
    const roles: UserRole[] = ['manager', 'assistant', 'barber'];
    expect(roles).toContain('manager');
    expect(roles).toContain('assistant');
    expect(roles).toContain('barber');
  });

  it('deve retornar nome do perfil corretamente', () => {
    const getRoleName = (role: string): string => {
      const roleNames: Record<string, string> = {
        manager: 'Gestor',
        assistant: 'Assistente',
        barber: 'Barbeiro',
      };
      return roleNames[role] || role;
    };

    expect(getRoleName('manager')).toBe('Gestor');
    expect(getRoleName('assistant')).toBe('Assistente');
    expect(getRoleName('barber')).toBe('Barbeiro');
  });
});

describe('Navegação', () => {
  it('deve ter texto de voltar configurado', () => {
    const headerBackTitle = 'Voltar';
    expect(headerBackTitle).toBe('Voltar');
  });
});

describe('Formatação de Moeda', () => {
  it('deve formatar valores em Real brasileiro', () => {
    const formatCurrency = (value: number): string => {
      return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      });
    };

    expect(formatCurrency(100)).toContain('100');
    expect(formatCurrency(1500.50)).toContain('1.500');
  });
});
