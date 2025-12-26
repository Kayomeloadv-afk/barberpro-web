import { ServiceReview, Barber, Appointment } from '@/types';

// Métricas de um barbeiro
export interface BarberPerformanceMetrics {
  barberId: string;
  barberName: string;
  totalReviews: number;
  averageRating: number;
  serviceQuality: number;
  punctuality: number;
  cleanliness: number;
  recommendationRate: number; // % de clientes que recomendariam
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  completionRate: number;
  revenueGenerated: number;
  recentReviews: ServiceReview[];
  ratingTrend: 'up' | 'down' | 'stable';
  monthlyRatings: { month: string; rating: number }[];
}

// Métricas gerais da barbearia
export interface ShopPerformanceMetrics {
  totalReviews: number;
  averageRating: number;
  serviceQuality: number;
  punctuality: number;
  cleanliness: number;
  recommendationRate: number;
  npsScore: number; // Net Promoter Score
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  completionRate: number;
  totalRevenue: number;
  topBarbers: BarberPerformanceMetrics[];
  ratingDistribution: { stars: number; count: number; percentage: number }[];
  monthlyTrend: { month: string; rating: number; appointments: number }[];
  recentReviews: ServiceReview[];
}

// Calcular métricas de um barbeiro específico
export function calculateBarberMetrics(
  barberId: string,
  barberName: string,
  reviews: ServiceReview[],
  appointments: Appointment[]
): BarberPerformanceMetrics {
  const barberReviews = reviews.filter((r) => r.barberId === barberId);
  const barberAppointments = appointments.filter((a) => a.barberId === barberId);

  const totalReviews = barberReviews.length;
  const totalAppointments = barberAppointments.length;
  const completedAppointments = barberAppointments.filter((a) => a.status === 'completed').length;
  const cancelledAppointments = barberAppointments.filter((a) => a.status === 'cancelled').length;

  // Calcular médias de avaliação
  let averageRating = 0;
  let qualityRating = 0;
  let punctualityRating = 0;
  let cleanlinessRating = 0;
  let recommendCount = 0;

  if (totalReviews > 0) {
    averageRating = barberReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
    
    const qualityReviews = barberReviews.filter((r) => r.serviceQuality !== undefined);
    if (qualityReviews.length > 0) {
      qualityRating = qualityReviews.reduce((sum, r) => sum + (r.serviceQuality || 0), 0) / qualityReviews.length;
    }

    const punctualityReviews = barberReviews.filter((r) => r.punctuality !== undefined);
    if (punctualityReviews.length > 0) {
      punctualityRating = punctualityReviews.reduce((sum, r) => sum + (r.punctuality || 0), 0) / punctualityReviews.length;
    }

    const cleanlinessReviews = barberReviews.filter((r) => r.cleanliness !== undefined);
    if (cleanlinessReviews.length > 0) {
      cleanlinessRating = cleanlinessReviews.reduce((sum, r) => sum + (r.cleanliness || 0), 0) / cleanlinessReviews.length;
    }

    recommendCount = barberReviews.filter((r) => r.wouldRecommend).length;
  }

  // Calcular receita gerada
  const revenueGenerated = barberAppointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + (a.totalPrice || 0), 0);

  // Calcular tendência (comparar últimos 30 dias com 30 dias anteriores)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const recentReviewsForTrend = barberReviews.filter(
    (r) => new Date(r.createdAt) >= thirtyDaysAgo
  );
  const olderReviewsForTrend = barberReviews.filter(
    (r) => new Date(r.createdAt) >= sixtyDaysAgo && new Date(r.createdAt) < thirtyDaysAgo
  );

  let ratingTrend: 'up' | 'down' | 'stable' = 'stable';
  if (recentReviewsForTrend.length > 0 && olderReviewsForTrend.length > 0) {
    const recentAvg = recentReviewsForTrend.reduce((sum, r) => sum + r.rating, 0) / recentReviewsForTrend.length;
    const olderAvg = olderReviewsForTrend.reduce((sum, r) => sum + r.rating, 0) / olderReviewsForTrend.length;
    if (recentAvg > olderAvg + 0.2) ratingTrend = 'up';
    else if (recentAvg < olderAvg - 0.2) ratingTrend = 'down';
  }

  // Calcular avaliações mensais (últimos 6 meses)
  const monthlyRatings = calculateMonthlyRatings(barberReviews, 6);

  // Ordenar avaliações recentes
  const recentReviews = [...barberReviews]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return {
    barberId,
    barberName,
    totalReviews,
    averageRating: Math.round(averageRating * 10) / 10,
    serviceQuality: Math.round(qualityRating * 10) / 10,
    punctuality: Math.round(punctualityRating * 10) / 10,
    cleanliness: Math.round(cleanlinessRating * 10) / 10,
    recommendationRate: totalReviews > 0 ? Math.round((recommendCount / totalReviews) * 100) : 0,
    totalAppointments,
    completedAppointments,
    cancelledAppointments,
    completionRate: totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0,
    revenueGenerated,
    recentReviews,
    ratingTrend,
    monthlyRatings,
  };
}

// Calcular métricas gerais da barbearia
export function calculateShopMetrics(
  barbers: Barber[],
  reviews: ServiceReview[],
  appointments: Appointment[]
): ShopPerformanceMetrics {
  const totalReviews = reviews.length;
  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter((a) => a.status === 'completed').length;
  const cancelledAppointments = appointments.filter((a) => a.status === 'cancelled').length;

  // Calcular médias gerais
  let averageRating = 0;
  let qualityRating = 0;
  let punctualityRating = 0;
  let cleanlinessRating = 0;
  let recommendCount = 0;
  let promoters = 0;
  let detractors = 0;

  if (totalReviews > 0) {
    averageRating = reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;

    const qualityReviews = reviews.filter((r) => r.serviceQuality !== undefined);
    if (qualityReviews.length > 0) {
      qualityRating = qualityReviews.reduce((sum, r) => sum + (r.serviceQuality || 0), 0) / qualityReviews.length;
    }

    const punctualityReviews = reviews.filter((r) => r.punctuality !== undefined);
    if (punctualityReviews.length > 0) {
      punctualityRating = punctualityReviews.reduce((sum, r) => sum + (r.punctuality || 0), 0) / punctualityReviews.length;
    }

    const cleanlinessReviews = reviews.filter((r) => r.cleanliness !== undefined);
    if (cleanlinessReviews.length > 0) {
      cleanlinessRating = cleanlinessReviews.reduce((sum, r) => sum + (r.cleanliness || 0), 0) / cleanlinessReviews.length;
    }

    recommendCount = reviews.filter((r) => r.wouldRecommend).length;

    // NPS: Promoters (5 estrelas) - Detractors (1-2 estrelas)
    promoters = reviews.filter((r) => r.rating >= 5).length;
    detractors = reviews.filter((r) => r.rating <= 2).length;
  }

  // Calcular NPS (-100 a 100)
  const npsScore = totalReviews > 0
    ? Math.round(((promoters - detractors) / totalReviews) * 100)
    : 0;

  // Calcular receita total
  const totalRevenue = appointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + (a.totalPrice || 0), 0);

  // Calcular métricas por barbeiro e ordenar por avaliação
  const barberMetrics = barbers
    .filter((b) => b.isActive)
    .map((b) => calculateBarberMetrics(b.id, b.name, reviews, appointments))
    .sort((a, b) => b.averageRating - a.averageRating);

  // Distribuição de avaliações
  const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
    return {
      stars,
      count,
      percentage: totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
    };
  });

  // Tendência mensal (últimos 6 meses)
  const monthlyTrend = calculateMonthlyTrend(reviews, appointments, 6);

  // Avaliações recentes
  const recentReviews = [...reviews]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  return {
    totalReviews,
    averageRating: Math.round(averageRating * 10) / 10,
    serviceQuality: Math.round(qualityRating * 10) / 10,
    punctuality: Math.round(punctualityRating * 10) / 10,
    cleanliness: Math.round(cleanlinessRating * 10) / 10,
    recommendationRate: totalReviews > 0 ? Math.round((recommendCount / totalReviews) * 100) : 0,
    npsScore,
    totalAppointments,
    completedAppointments,
    cancelledAppointments,
    completionRate: totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0,
    totalRevenue,
    topBarbers: barberMetrics,
    ratingDistribution,
    monthlyTrend,
    recentReviews,
  };
}

// Calcular avaliações mensais
function calculateMonthlyRatings(
  reviews: ServiceReview[],
  months: number
): { month: string; rating: number }[] {
  const result: { month: string; rating: number }[] = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const monthReviews = reviews.filter((r) => {
      const reviewDate = new Date(r.createdAt);
      return reviewDate >= monthStart && reviewDate <= monthEnd;
    });

    const monthLabel = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const avgRating = monthReviews.length > 0
      ? monthReviews.reduce((sum, r) => sum + r.rating, 0) / monthReviews.length
      : 0;

    result.push({
      month: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
      rating: Math.round(avgRating * 10) / 10,
    });
  }

  return result;
}

// Calcular tendência mensal com agendamentos
function calculateMonthlyTrend(
  reviews: ServiceReview[],
  appointments: Appointment[],
  months: number
): { month: string; rating: number; appointments: number }[] {
  const result: { month: string; rating: number; appointments: number }[] = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const monthReviews = reviews.filter((r) => {
      const reviewDate = new Date(r.createdAt);
      return reviewDate >= monthStart && reviewDate <= monthEnd;
    });

    const monthAppointments = appointments.filter((a) => {
      const aptDate = new Date(a.date);
      return aptDate >= monthStart && aptDate <= monthEnd && a.status === 'completed';
    });

    const monthLabel = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const avgRating = monthReviews.length > 0
      ? monthReviews.reduce((sum, r) => sum + r.rating, 0) / monthReviews.length
      : 0;

    result.push({
      month: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
      rating: Math.round(avgRating * 10) / 10,
      appointments: monthAppointments.length,
    });
  }

  return result;
}

// Obter cor baseada na avaliação
export function getRatingColor(rating: number): string {
  if (rating >= 4.5) return '#22C55E'; // Verde
  if (rating >= 4.0) return '#84CC16'; // Verde claro
  if (rating >= 3.5) return '#EAB308'; // Amarelo
  if (rating >= 3.0) return '#F97316'; // Laranja
  return '#EF4444'; // Vermelho
}

// Obter cor do NPS
export function getNPSColor(nps: number): string {
  if (nps >= 50) return '#22C55E'; // Excelente
  if (nps >= 0) return '#EAB308'; // Bom
  return '#EF4444'; // Precisa melhorar
}

// Obter label do NPS
export function getNPSLabel(nps: number): string {
  if (nps >= 70) return 'Excelente';
  if (nps >= 50) return 'Muito Bom';
  if (nps >= 30) return 'Bom';
  if (nps >= 0) return 'Razoável';
  return 'Precisa Melhorar';
}

// Formatar estrelas
export function formatStars(rating: number): string {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;
  return '★'.repeat(fullStars) + (hasHalfStar ? '½' : '') + '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
}
