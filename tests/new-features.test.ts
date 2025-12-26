import { describe, it, expect } from 'vitest';

describe('Sistema de Avaliações', () => {
  it('deve ter estrutura correta de ServiceReview', () => {
    const review = {
      id: 'review-1',
      appointmentId: 'apt-1',
      clientId: 'client-1',
      barberId: 'barber-1',
      rating: 5,
      serviceQuality: 5,
      punctuality: 4,
      cleanliness: 5,
      wouldRecommend: true,
      comment: 'Excelente atendimento!',
      createdAt: new Date().toISOString(),
    };

    expect(review.rating).toBeGreaterThanOrEqual(1);
    expect(review.rating).toBeLessThanOrEqual(5);
    expect(review.serviceQuality).toBeGreaterThanOrEqual(1);
    expect(review.serviceQuality).toBeLessThanOrEqual(5);
    expect(review.punctuality).toBeGreaterThanOrEqual(1);
    expect(review.punctuality).toBeLessThanOrEqual(5);
    expect(review.cleanliness).toBeGreaterThanOrEqual(1);
    expect(review.cleanliness).toBeLessThanOrEqual(5);
    expect(typeof review.wouldRecommend).toBe('boolean');
  });

  it('deve calcular média de avaliações corretamente', () => {
    const reviews = [
      { rating: 5 },
      { rating: 4 },
      { rating: 5 },
      { rating: 3 },
      { rating: 5 },
    ];

    const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    expect(average).toBe(4.4);
  });
});

describe('Sistema de Indicações', () => {
  it('deve ter configurações de indicação', () => {
    const settings = {
      referralEnabled: true,
      referralBonusPoints: 100,
      referredBonusPoints: 50,
    };

    expect(settings.referralEnabled).toBe(true);
    expect(settings.referralBonusPoints).toBeGreaterThan(0);
    expect(settings.referredBonusPoints).toBeGreaterThan(0);
  });

  it('deve gerar código de indicação válido', () => {
    const generateReferralCode = (clientName: string): string => {
      const cleanName = clientName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase()
        .substring(0, 4);
      const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
      return `${cleanName}${randomPart}`;
    };

    const code = generateReferralCode('João Silva');
    expect(code.length).toBe(8);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });
});

describe('Compartilhamento de Agendamento', () => {
  it('deve formatar mensagem de compartilhamento corretamente', () => {
    const appointment = {
      date: '2025-12-25',
      time: '14:00',
      totalPrice: 50,
      status: 'scheduled' as const,
    };
    const client = { name: 'João Silva' };
    const barber = { name: 'Carlos' };
    const services = ['Corte', 'Barba'];
    const settings = {
      barbershopName: 'Barbearia Teste',
      address: 'Rua Teste, 123',
      phone: '11999999999',
    };

    const [year, month, day] = appointment.date.split('-');
    const formattedDate = `${day}/${month}/${year}`;

    const message = `💈 *Agendamento - ${settings.barbershopName}*

📅 Data: ${formattedDate}
⏰ Horário: ${appointment.time}
👤 Cliente: ${client.name}
✂️ Barbeiro: ${barber.name}
📝 Serviços: ${services.join(', ')}
💰 Valor: R$ ${appointment.totalPrice.toFixed(2).replace('.', ',')}`;

    expect(message).toContain('25/12/2025');
    expect(message).toContain('14:00');
    expect(message).toContain('João Silva');
    expect(message).toContain('Carlos');
    expect(message).toContain('R$ 50,00');
  });
});

describe('Histórico de Serviços', () => {
  it('deve ordenar agendamentos por data decrescente', () => {
    const appointments = [
      { id: '1', date: '2025-12-20', time: '10:00' },
      { id: '2', date: '2025-12-25', time: '14:00' },
      { id: '3', date: '2025-12-22', time: '09:00' },
    ];

    const sorted = [...appointments].sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`);
      const dateB = new Date(`${b.date}T${b.time}`);
      return dateB.getTime() - dateA.getTime();
    });

    expect(sorted[0].id).toBe('2');
    expect(sorted[1].id).toBe('3');
    expect(sorted[2].id).toBe('1');
  });

  it('deve filtrar agendamentos por status', () => {
    const appointments = [
      { id: '1', status: 'completed' },
      { id: '2', status: 'scheduled' },
      { id: '3', status: 'completed' },
      { id: '4', status: 'cancelled' },
    ];

    const completed = appointments.filter((a) => a.status === 'completed');
    expect(completed.length).toBe(2);

    const scheduled = appointments.filter((a) => a.status === 'scheduled');
    expect(scheduled.length).toBe(1);
  });
});
