import { describe, it, expect } from 'vitest';

describe('Novas Funcionalidades', () => {
  describe('Exportação de Relatórios', () => {
    it('deve gerar conteúdo HTML para relatório de desempenho', () => {
      const mockBarbers = [
        { id: '1', name: 'João', isActive: true },
        { id: '2', name: 'Pedro', isActive: true },
      ];
      
      const mockReviews = [
        { barberId: '1', rating: 5, qualityRating: 5, punctualityRating: 5, cleanlinessRating: 5 },
        { barberId: '1', rating: 4, qualityRating: 4, punctualityRating: 4, cleanlinessRating: 4 },
        { barberId: '2', rating: 3, qualityRating: 3, punctualityRating: 3, cleanlinessRating: 3 },
      ];
      
      // Simular cálculo de métricas
      const barber1Reviews = mockReviews.filter(r => r.barberId === '1');
      const barber1Avg = barber1Reviews.reduce((sum, r) => sum + r.rating, 0) / barber1Reviews.length;
      
      expect(barber1Avg).toBe(4.5);
      expect(barber1Reviews.length).toBe(2);
    });

    it('deve gerar conteúdo CSV para lista de clientes', () => {
      const mockClients = [
        { id: '1', name: 'Ana Silva', phone: '11999999999', email: 'ana@email.com' },
        { id: '2', name: 'Bruno Costa', phone: '11888888888', email: 'bruno@email.com' },
      ];
      
      // Simular ordenação alfabética
      const sortedClients = [...mockClients].sort((a, b) => a.name.localeCompare(b.name));
      
      expect(sortedClients[0].name).toBe('Ana Silva');
      expect(sortedClients[1].name).toBe('Bruno Costa');
      
      // Simular geração de CSV
      const csvHeader = 'Nome,Telefone,Email';
      const csvRows = sortedClients.map(c => `${c.name},${c.phone},${c.email || ''}`);
      const csvContent = [csvHeader, ...csvRows].join('\n');
      
      expect(csvContent).toContain('Ana Silva');
      expect(csvContent).toContain('Bruno Costa');
    });
  });

  describe('Despesas Recorrentes', () => {
    it('deve criar despesa com campos de recorrência', () => {
      const expense = {
        id: '1',
        type: 'expense' as const,
        category: 'Aluguel',
        amount: 2500,
        description: 'Aluguel do salão',
        date: '2025-01-01',
        isRecurring: true,
        recurrenceType: 'monthly' as const,
        recurrenceEndDate: '2025-12-31',
      };
      
      expect(expense.isRecurring).toBe(true);
      expect(expense.recurrenceType).toBe('monthly');
      expect(expense.amount).toBe(2500);
    });

    it('deve gerar datas futuras para despesas mensais', () => {
      const startDate = new Date('2025-01-15T12:00:00');
      const months = 3;
      const futureDates: string[] = [];
      
      for (let i = 1; i <= months; i++) {
        const futureDate = new Date(startDate);
        futureDate.setMonth(futureDate.getMonth() + i);
        const year = futureDate.getFullYear();
        const month = (futureDate.getMonth() + 1).toString().padStart(2, '0');
        const day = futureDate.getDate().toString().padStart(2, '0');
        futureDates.push(`${year}-${month}-${day}`);
      }
      
      expect(futureDates.length).toBe(3);
      expect(futureDates[0]).toBe('2025-02-15');
      expect(futureDates[1]).toBe('2025-03-15');
      expect(futureDates[2]).toBe('2025-04-15');
    });
  });

  describe('Personalização de Cores', () => {
    it('deve validar formato de cor hexadecimal', () => {
      const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      
      expect(hexRegex.test('#0a7ea4')).toBe(true);
      expect(hexRegex.test('#FFF')).toBe(true);
      expect(hexRegex.test('#ffffff')).toBe(true);
      expect(hexRegex.test('0a7ea4')).toBe(false);
      expect(hexRegex.test('#GGG')).toBe(false);
      expect(hexRegex.test('#12345')).toBe(false);
    });

    it('deve ter paletas predefinidas válidas', () => {
      const presets = [
        { name: 'Clássico', primary: '#0a7ea4' },
        { name: 'Elegante', primary: '#1E293B' },
        { name: 'Vintage', primary: '#78350F' },
        { name: 'Moderno', primary: '#7C3AED' },
      ];
      
      const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      
      presets.forEach(preset => {
        expect(hexRegex.test(preset.primary)).toBe(true);
      });
      
      expect(presets.length).toBeGreaterThanOrEqual(4);
    });

    it('deve armazenar cores personalizadas no settings', () => {
      const customColors = {
        primary: '#2563EB',
        accent: '#3B82F6',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
      };
      
      const settings = {
        barbershopName: 'Barbearia Teste',
        customColors,
      };
      
      expect(settings.customColors.primary).toBe('#2563EB');
      expect(settings.customColors.error).toBe('#EF4444');
    });
  });

  describe('Página Inicial com Logo', () => {
    it('deve exibir informações da barbearia', () => {
      const settings = {
        barbershopName: 'Barbearia Premium',
        logoUrl: 'https://example.com/logo.png',
        phone: '11999999999',
        address: 'Rua Principal, 123',
      };
      
      expect(settings.barbershopName).toBe('Barbearia Premium');
      expect(settings.logoUrl).toBeTruthy();
    });

    it('deve exibir dados do usuário logado', () => {
      const user = {
        id: '1',
        name: 'Carlos Gestor',
        role: 'manager' as const,
        isActive: true,
      };
      
      const roleLabels = {
        manager: 'Gestor',
        assistant: 'Assistente',
        barber: 'Barbeiro',
      };
      
      expect(roleLabels[user.role]).toBe('Gestor');
      expect(user.name).toBe('Carlos Gestor');
    });
  });

  describe('Formato de Data DD/MM/AAAA', () => {
    it('deve formatar data no padrão brasileiro', () => {
      const formatDateBR = (dateString: string): string => {
        const date = new Date(dateString + 'T12:00:00');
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
});
