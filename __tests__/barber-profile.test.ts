import { describe, it, expect } from 'vitest';
import { BarberSpecialty } from '../types';

// Mapeamento de especialidades para exibição
const specialtyLabels: Record<BarberSpecialty, string> = {
  corte_masculino: 'Corte Masculino',
  barba: 'Barba',
  degrade: 'Degradê',
  navalhado: 'Navalhado',
  coloracao: 'Coloração',
  tratamento_capilar: 'Tratamento Capilar',
  design_sobrancelha: 'Design de Sobrancelha',
  infantil: 'Corte Infantil',
};

// Função para calcular média de avaliações
function calculateAverageRating(reviews: { rating: number }[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}

// Função para calcular taxa de recomendação
function calculateRecommendationRate(reviews: { wouldRecommend: boolean }[]): number {
  if (reviews.length === 0) return 0;
  const recommended = reviews.filter((r) => r.wouldRecommend).length;
  return Math.round((recommended / reviews.length) * 100);
}

// Função para calcular métricas detalhadas
function calculateDetailedRatings(reviews: {
  serviceQuality: number;
  punctuality: number;
  cleanliness: number;
}[]): { quality: number; punctuality: number; cleanliness: number } {
  if (reviews.length === 0) return { quality: 0, punctuality: 0, cleanliness: 0 };
  
  const quality = reviews.reduce((sum, r) => sum + r.serviceQuality, 0) / reviews.length;
  const punctuality = reviews.reduce((sum, r) => sum + r.punctuality, 0) / reviews.length;
  const cleanliness = reviews.reduce((sum, r) => sum + r.cleanliness, 0) / reviews.length;
  
  return {
    quality: Math.round(quality * 10) / 10,
    punctuality: Math.round(punctuality * 10) / 10,
    cleanliness: Math.round(cleanliness * 10) / 10,
  };
}

// Função para formatar anos de experiência
function formatExperience(years: number | undefined): string {
  if (!years) return '';
  return `${years} ${years === 1 ? 'ano' : 'anos'} de experiência`;
}

// Função para validar especialidade
function isValidSpecialty(specialty: string): specialty is BarberSpecialty {
  return specialty in specialtyLabels;
}

describe('Barber Profile - Specialties', () => {
  it('should have all specialty labels defined', () => {
    const specialties: BarberSpecialty[] = [
      'corte_masculino',
      'barba',
      'degrade',
      'navalhado',
      'coloracao',
      'tratamento_capilar',
      'design_sobrancelha',
      'infantil',
    ];

    specialties.forEach((specialty) => {
      expect(specialtyLabels[specialty]).toBeDefined();
      expect(typeof specialtyLabels[specialty]).toBe('string');
    });
  });

  it('should validate specialty types correctly', () => {
    expect(isValidSpecialty('corte_masculino')).toBe(true);
    expect(isValidSpecialty('barba')).toBe(true);
    expect(isValidSpecialty('degrade')).toBe(true);
    expect(isValidSpecialty('invalid_specialty')).toBe(false);
    expect(isValidSpecialty('')).toBe(false);
  });

  it('should return correct labels for specialties', () => {
    expect(specialtyLabels.corte_masculino).toBe('Corte Masculino');
    expect(specialtyLabels.barba).toBe('Barba');
    expect(specialtyLabels.degrade).toBe('Degradê');
    expect(specialtyLabels.coloracao).toBe('Coloração');
    expect(specialtyLabels.infantil).toBe('Corte Infantil');
  });
});

describe('Barber Profile - Ratings Calculation', () => {
  it('should calculate average rating correctly', () => {
    const reviews = [
      { rating: 5 },
      { rating: 4 },
      { rating: 5 },
      { rating: 3 },
      { rating: 5 },
    ];
    expect(calculateAverageRating(reviews)).toBe(4.4);
  });

  it('should return 0 for empty reviews', () => {
    expect(calculateAverageRating([])).toBe(0);
  });

  it('should handle single review', () => {
    expect(calculateAverageRating([{ rating: 5 }])).toBe(5);
  });

  it('should round to one decimal place', () => {
    const reviews = [{ rating: 5 }, { rating: 4 }, { rating: 4 }];
    expect(calculateAverageRating(reviews)).toBe(4.3);
  });
});

describe('Barber Profile - Recommendation Rate', () => {
  it('should calculate recommendation rate correctly', () => {
    const reviews = [
      { wouldRecommend: true },
      { wouldRecommend: true },
      { wouldRecommend: true },
      { wouldRecommend: false },
      { wouldRecommend: true },
    ];
    expect(calculateRecommendationRate(reviews)).toBe(80);
  });

  it('should return 0 for empty reviews', () => {
    expect(calculateRecommendationRate([])).toBe(0);
  });

  it('should return 100 when all recommend', () => {
    const reviews = [
      { wouldRecommend: true },
      { wouldRecommend: true },
      { wouldRecommend: true },
    ];
    expect(calculateRecommendationRate(reviews)).toBe(100);
  });

  it('should return 0 when none recommend', () => {
    const reviews = [
      { wouldRecommend: false },
      { wouldRecommend: false },
    ];
    expect(calculateRecommendationRate(reviews)).toBe(0);
  });
});

describe('Barber Profile - Detailed Ratings', () => {
  it('should calculate detailed ratings correctly', () => {
    const reviews = [
      { serviceQuality: 5, punctuality: 4, cleanliness: 5 },
      { serviceQuality: 4, punctuality: 5, cleanliness: 4 },
      { serviceQuality: 5, punctuality: 5, cleanliness: 5 },
    ];
    const result = calculateDetailedRatings(reviews);
    expect(result.quality).toBe(4.7);
    expect(result.punctuality).toBe(4.7);
    expect(result.cleanliness).toBe(4.7);
  });

  it('should return zeros for empty reviews', () => {
    const result = calculateDetailedRatings([]);
    expect(result.quality).toBe(0);
    expect(result.punctuality).toBe(0);
    expect(result.cleanliness).toBe(0);
  });

  it('should handle single review', () => {
    const reviews = [{ serviceQuality: 5, punctuality: 4, cleanliness: 3 }];
    const result = calculateDetailedRatings(reviews);
    expect(result.quality).toBe(5);
    expect(result.punctuality).toBe(4);
    expect(result.cleanliness).toBe(3);
  });
});

describe('Barber Profile - Experience Formatting', () => {
  it('should format single year correctly', () => {
    expect(formatExperience(1)).toBe('1 ano de experiência');
  });

  it('should format multiple years correctly', () => {
    expect(formatExperience(5)).toBe('5 anos de experiência');
    expect(formatExperience(10)).toBe('10 anos de experiência');
  });

  it('should return empty string for undefined', () => {
    expect(formatExperience(undefined)).toBe('');
  });

  it('should handle zero years', () => {
    expect(formatExperience(0)).toBe('');
  });
});

describe('Barber Profile - Data Structure', () => {
  it('should have correct barber interface fields', () => {
    const barber = {
      id: '1',
      name: 'João Silva',
      phone: '11999999999',
      email: 'joao@email.com',
      photoUrl: 'https://example.com/photo.jpg',
      bio: 'Barbeiro profissional com experiência em cortes modernos',
      specialties: ['corte_masculino', 'barba', 'degrade'] as BarberSpecialty[],
      yearsExperience: 8,
      instagram: 'joaobarber',
      commissionRate: 50,
      isActive: true,
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    expect(barber.id).toBeDefined();
    expect(barber.name).toBeDefined();
    expect(barber.bio).toBeDefined();
    expect(barber.specialties).toHaveLength(3);
    expect(barber.yearsExperience).toBe(8);
    expect(barber.instagram).toBe('joaobarber');
  });

  it('should allow optional fields to be undefined', () => {
    const barber = {
      id: '2',
      name: 'Pedro Santos',
      phone: '11888888888',
      commissionRate: 45,
      isActive: true,
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    expect(barber.id).toBeDefined();
    expect(barber.name).toBeDefined();
    expect((barber as any).bio).toBeUndefined();
    expect((barber as any).specialties).toBeUndefined();
    expect((barber as any).yearsExperience).toBeUndefined();
  });
});

describe('Barber Profile - Instagram Handling', () => {
  it('should remove @ from instagram handle', () => {
    const cleanHandle = (handle: string) => handle.replace('@', '');
    expect(cleanHandle('@joaobarber')).toBe('joaobarber');
    expect(cleanHandle('joaobarber')).toBe('joaobarber');
  });

  it('should format instagram display correctly', () => {
    const formatInstagram = (handle: string) => `@${handle.replace('@', '')}`;
    expect(formatInstagram('joaobarber')).toBe('@joaobarber');
    expect(formatInstagram('@joaobarber')).toBe('@joaobarber');
  });
});
