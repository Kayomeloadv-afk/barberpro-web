/**
 * Serviço de Analytics e Rastreamento de Conversões
 * Rastreia origem dos agendamentos e gera métricas de conversão
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BookingSource,
  TrackingEvent,
  TrackingEventType,
  TrackedLink,
  MarketingCampaign,
  ConversionMetrics,
  SourceMetrics,
  ConversionReport,
  VisitorSession,
  AnalyticsSettings,
} from '@/types';

// Storage keys
const STORAGE_KEYS = {
  EVENTS: '@barberpro_tracking_events',
  LINKS: '@barberpro_tracked_links',
  CAMPAIGNS: '@barberpro_campaigns',
  SESSIONS: '@barberpro_sessions',
  SETTINGS: '@barberpro_analytics_settings',
  CURRENT_SESSION: '@barberpro_current_session',
};

// Nomes das fontes para exibição
export const SOURCE_NAMES: Record<BookingSource, string> = {
  direct: 'Agendamento Direto',
  online_link: 'Link Online',
  whatsapp: 'WhatsApp',
  referral: 'Indicação',
  qr_code: 'QR Code',
  social_media: 'Redes Sociais',
  instagram: 'Instagram',
  facebook: 'Facebook',
  google: 'Google',
  other: 'Outros',
};

// Cores das fontes para gráficos
export const SOURCE_COLORS: Record<BookingSource, string> = {
  direct: '#0a7ea4',
  online_link: '#22C55E',
  whatsapp: '#25D366',
  referral: '#F59E0B',
  qr_code: '#8B5CF6',
  social_media: '#EC4899',
  instagram: '#E4405F',
  facebook: '#1877F2',
  google: '#4285F4',
  other: '#6B7280',
};

// Gerar ID único
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Gerar código curto para links
function generateShortCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// ==================== EVENTOS ====================

/**
 * Registra um evento de rastreamento
 */
export async function trackEvent(
  type: TrackingEventType,
  source: BookingSource,
  metadata?: TrackingEvent['metadata']
): Promise<TrackingEvent> {
  const session = await getCurrentSession();
  
  const event: TrackingEvent = {
    id: generateId(),
    type,
    source,
    timestamp: new Date().toISOString(),
    sessionId: session?.id || generateId(),
    metadata,
  };

  const events = await getEvents();
  events.push(event);
  await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));

  // Atualizar sessão
  if (session) {
    session.events.push(event.id);
    session.lastActivityAt = event.timestamp;
    
    if (type === 'booking_completed' && metadata?.appointmentId) {
      session.convertedToBooking = true;
      session.bookingId = metadata.appointmentId;
      session.revenue = metadata.revenue;
    }
    
    await saveSession(session);
  }

  // Atualizar link se houver
  if (metadata?.linkId) {
    await incrementLinkStats(metadata.linkId, type, metadata.revenue);
  }

  return event;
}

/**
 * Obtém todos os eventos
 */
export async function getEvents(): Promise<TrackingEvent[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.EVENTS);
  return data ? JSON.parse(data) : [];
}

/**
 * Obtém eventos por período
 */
export async function getEventsByPeriod(
  startDate: string,
  endDate: string
): Promise<TrackingEvent[]> {
  const events = await getEvents();
  return events.filter(e => {
    const date = e.timestamp.split('T')[0];
    return date >= startDate && date <= endDate;
  });
}

// ==================== SESSÕES ====================

/**
 * Inicia uma nova sessão de visitante
 */
export async function startSession(
  source: BookingSource,
  options?: {
    referralCode?: string;
    linkId?: string;
    utmParams?: VisitorSession['utmParams'];
  }
): Promise<VisitorSession> {
  const session: VisitorSession = {
    id: generateId(),
    startedAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    source,
    referralCode: options?.referralCode,
    linkId: options?.linkId,
    utmParams: options?.utmParams,
    events: [],
    convertedToBooking: false,
  };

  await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(session));
  
  // Salvar na lista de sessões
  const sessions = await getSessions();
  sessions.push(session);
  await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

  // Registrar evento de início
  await trackEvent('page_view', source, {
    referralCode: options?.referralCode,
    linkId: options?.linkId,
    utmSource: options?.utmParams?.source,
    utmMedium: options?.utmParams?.medium,
    utmCampaign: options?.utmParams?.campaign,
  });

  return session;
}

/**
 * Obtém a sessão atual
 */
export async function getCurrentSession(): Promise<VisitorSession | null> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_SESSION);
  if (!data) return null;

  const session: VisitorSession = JSON.parse(data);
  const settings = await getAnalyticsSettings();
  
  // Verificar se a sessão expirou
  const lastActivity = new Date(session.lastActivityAt);
  const now = new Date();
  const minutesDiff = (now.getTime() - lastActivity.getTime()) / (1000 * 60);
  
  if (minutesDiff > settings.sessionTimeout) {
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
    return null;
  }

  return session;
}

/**
 * Salva a sessão atual
 */
async function saveSession(session: VisitorSession): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(session));
  
  // Atualizar na lista de sessões
  const sessions = await getSessions();
  const index = sessions.findIndex(s => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }
}

/**
 * Obtém todas as sessões
 */
export async function getSessions(): Promise<VisitorSession[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
  return data ? JSON.parse(data) : [];
}

// ==================== LINKS RASTREÁVEIS ====================

/**
 * Cria um link rastreável
 */
export async function createTrackedLink(
  name: string,
  source: BookingSource,
  baseUrl: string,
  options?: {
    unitId?: string;
    campaignId?: string;
    expiresAt?: string;
  }
): Promise<TrackedLink> {
  const shortCode = generateShortCode();
  
  const link: TrackedLink = {
    id: generateId(),
    name,
    shortCode,
    fullUrl: `${baseUrl}?ref=${shortCode}`,
    source,
    unitId: options?.unitId,
    campaignId: options?.campaignId,
    clicks: 0,
    uniqueClicks: 0,
    conversions: 0,
    revenue: 0,
    isActive: true,
    expiresAt: options?.expiresAt,
    createdAt: new Date().toISOString(),
  };

  const links = await getTrackedLinks();
  links.push(link);
  await AsyncStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));

  return link;
}

/**
 * Obtém todos os links rastreáveis
 */
export async function getTrackedLinks(): Promise<TrackedLink[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.LINKS);
  return data ? JSON.parse(data) : [];
}

/**
 * Obtém link por código curto
 */
export async function getLinkByShortCode(shortCode: string): Promise<TrackedLink | null> {
  const links = await getTrackedLinks();
  return links.find(l => l.shortCode === shortCode) || null;
}

/**
 * Incrementa estatísticas do link
 */
async function incrementLinkStats(
  linkId: string,
  eventType: TrackingEventType,
  revenue?: number
): Promise<void> {
  const links = await getTrackedLinks();
  const link = links.find(l => l.id === linkId);
  
  if (link) {
    if (eventType === 'link_click') {
      link.clicks++;
    } else if (eventType === 'booking_completed') {
      link.conversions++;
      if (revenue) {
        link.revenue += revenue;
      }
    }
    
    await AsyncStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
  }
}

/**
 * Atualiza um link rastreável
 */
export async function updateTrackedLink(
  linkId: string,
  updates: Partial<TrackedLink>
): Promise<TrackedLink | null> {
  const links = await getTrackedLinks();
  const index = links.findIndex(l => l.id === linkId);
  
  if (index >= 0) {
    links[index] = { ...links[index], ...updates };
    await AsyncStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
    return links[index];
  }
  
  return null;
}

/**
 * Exclui um link rastreável
 */
export async function deleteTrackedLink(linkId: string): Promise<boolean> {
  const links = await getTrackedLinks();
  const filtered = links.filter(l => l.id !== linkId);
  
  if (filtered.length < links.length) {
    await AsyncStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(filtered));
    return true;
  }
  
  return false;
}

// ==================== CAMPANHAS ====================

/**
 * Cria uma campanha de marketing
 */
export async function createCampaign(
  name: string,
  source: BookingSource,
  options?: {
    description?: string;
    unitId?: string;
    startDate?: string;
    endDate?: string;
    budget?: number;
  }
): Promise<MarketingCampaign> {
  const campaign: MarketingCampaign = {
    id: generateId(),
    name,
    description: options?.description,
    source,
    unitId: options?.unitId,
    startDate: options?.startDate || new Date().toISOString().split('T')[0],
    endDate: options?.endDate,
    budget: options?.budget,
    spent: 0,
    isActive: true,
    links: [],
    createdAt: new Date().toISOString(),
  };

  const campaigns = await getCampaigns();
  campaigns.push(campaign);
  await AsyncStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(campaigns));

  return campaign;
}

/**
 * Obtém todas as campanhas
 */
export async function getCampaigns(): Promise<MarketingCampaign[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.CAMPAIGNS);
  return data ? JSON.parse(data) : [];
}

/**
 * Atualiza uma campanha
 */
export async function updateCampaign(
  campaignId: string,
  updates: Partial<MarketingCampaign>
): Promise<MarketingCampaign | null> {
  const campaigns = await getCampaigns();
  const index = campaigns.findIndex(c => c.id === campaignId);
  
  if (index >= 0) {
    campaigns[index] = { ...campaigns[index], ...updates };
    await AsyncStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(campaigns));
    return campaigns[index];
  }
  
  return null;
}

// ==================== MÉTRICAS E RELATÓRIOS ====================

/**
 * Calcula métricas de conversão
 */
export async function calculateConversionMetrics(
  startDate: string,
  endDate: string,
  source?: BookingSource
): Promise<ConversionMetrics> {
  const events = await getEventsByPeriod(startDate, endDate);
  const sessions = await getSessions();
  
  // Filtrar por fonte se especificado
  const filteredEvents = source 
    ? events.filter(e => e.source === source)
    : events;
  
  const filteredSessions = source
    ? sessions.filter(s => s.source === source && s.startedAt >= startDate && s.startedAt <= endDate + 'T23:59:59')
    : sessions.filter(s => s.startedAt >= startDate && s.startedAt <= endDate + 'T23:59:59');

  const pageViews = filteredEvents.filter(e => e.type === 'page_view').length;
  const uniqueVisitors = new Set(filteredEvents.map(e => e.sessionId)).size;
  const bookingsStarted = filteredEvents.filter(e => e.type === 'booking_started').length;
  const bookingsCompleted = filteredEvents.filter(e => e.type === 'booking_completed').length;
  
  // Calcular receita
  const revenueGenerated = filteredEvents
    .filter(e => e.type === 'booking_completed' && e.metadata?.revenue)
    .reduce((sum, e) => sum + (e.metadata?.revenue || 0), 0);

  // Calcular tempo médio de conversão
  const convertedSessions = filteredSessions.filter(s => s.convertedToBooking);
  let averageTimeToConvert = 0;
  
  if (convertedSessions.length > 0) {
    const totalTime = convertedSessions.reduce((sum, s) => {
      const start = new Date(s.startedAt).getTime();
      const end = new Date(s.lastActivityAt).getTime();
      return sum + (end - start);
    }, 0);
    averageTimeToConvert = Math.round(totalTime / convertedSessions.length / (1000 * 60)); // Em minutos
  }

  const conversionRate = pageViews > 0 
    ? Math.round((bookingsCompleted / pageViews) * 10000) / 100 
    : 0;

  return {
    totalVisits: pageViews,
    uniqueVisitors,
    bookingsStarted,
    bookingsCompleted,
    conversionRate,
    averageTimeToConvert,
    revenueGenerated,
  };
}

/**
 * Calcula métricas por fonte
 */
export async function calculateMetricsBySource(
  startDate: string,
  endDate: string
): Promise<SourceMetrics[]> {
  const sources: BookingSource[] = [
    'direct', 'online_link', 'whatsapp', 'referral', 
    'qr_code', 'social_media', 'google', 'other'
  ];

  const results: SourceMetrics[] = [];

  // Calcular período anterior para comparação
  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);
  const periodDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24));
  
  const prevEndDate = new Date(startDateObj);
  prevEndDate.setDate(prevEndDate.getDate() - 1);
  const prevStartDate = new Date(prevEndDate);
  prevStartDate.setDate(prevStartDate.getDate() - periodDays);

  for (const source of sources) {
    const currentMetrics = await calculateConversionMetrics(startDate, endDate, source);
    const previousMetrics = await calculateConversionMetrics(
      prevStartDate.toISOString().split('T')[0],
      prevEndDate.toISOString().split('T')[0],
      source
    );

    // Calcular tendência
    let trend: 'up' | 'down' | 'stable' = 'stable';
    let percentChange = 0;

    if (previousMetrics.bookingsCompleted > 0) {
      percentChange = Math.round(
        ((currentMetrics.bookingsCompleted - previousMetrics.bookingsCompleted) / 
        previousMetrics.bookingsCompleted) * 100
      );
      
      if (percentChange > 5) trend = 'up';
      else if (percentChange < -5) trend = 'down';
    } else if (currentMetrics.bookingsCompleted > 0) {
      trend = 'up';
      percentChange = 100;
    }

    results.push({
      source,
      sourceName: SOURCE_NAMES[source],
      metrics: currentMetrics,
      trend,
      percentChange,
    });
  }

  // Ordenar por conversões (maior primeiro)
  return results.sort((a, b) => b.metrics.bookingsCompleted - a.metrics.bookingsCompleted);
}

/**
 * Gera relatório completo de conversões
 */
export async function generateConversionReport(
  startDate: string,
  endDate: string
): Promise<ConversionReport> {
  const overall = await calculateConversionMetrics(startDate, endDate);
  const bySource = await calculateMetricsBySource(startDate, endDate);
  
  // Top referenciadores
  const events = await getEventsByPeriod(startDate, endDate);
  const referralEvents = events.filter(
    e => e.type === 'booking_completed' && e.source === 'referral' && e.metadata?.referralCode
  );
  
  const referrerMap = new Map<string, { conversions: number; revenue: number }>();
  referralEvents.forEach(e => {
    const code = e.metadata?.referralCode || '';
    const current = referrerMap.get(code) || { conversions: 0, revenue: 0 };
    referrerMap.set(code, {
      conversions: current.conversions + 1,
      revenue: current.revenue + (e.metadata?.revenue || 0),
    });
  });

  const topReferrers = Array.from(referrerMap.entries())
    .map(([code, data]) => ({
      clientId: code, // Seria necessário mapear para o ID real do cliente
      clientName: `Código: ${code}`,
      conversions: data.conversions,
      revenue: data.revenue,
    }))
    .sort((a, b) => b.conversions - a.conversions)
    .slice(0, 10);

  // Top campanhas
  const campaigns = await getCampaigns();
  const links = await getTrackedLinks();
  
  const topCampaigns = campaigns
    .filter(c => c.startDate <= endDate && (!c.endDate || c.endDate >= startDate))
    .map(campaign => {
      const campaignLinks = links.filter(l => l.campaignId === campaign.id);
      const conversions = campaignLinks.reduce((sum, l) => sum + l.conversions, 0);
      const revenue = campaignLinks.reduce((sum, l) => sum + l.revenue, 0);
      const roi = campaign.budget && campaign.budget > 0 
        ? Math.round(((revenue - campaign.budget) / campaign.budget) * 100)
        : undefined;

      return {
        campaignId: campaign.id,
        campaignName: campaign.name,
        conversions,
        revenue,
        roi,
      };
    })
    .sort((a, b) => b.conversions - a.conversions)
    .slice(0, 10);

  // Tendência diária
  const dailyTrend: ConversionReport['dailyTrend'] = [];
  const currentDate = new Date(startDate);
  const endDateObj = new Date(endDate);

  while (currentDate <= endDateObj) {
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayEvents = events.filter(e => e.timestamp.startsWith(dateStr));
    
    dailyTrend.push({
      date: dateStr,
      visits: dayEvents.filter(e => e.type === 'page_view').length,
      conversions: dayEvents.filter(e => e.type === 'booking_completed').length,
      revenue: dayEvents
        .filter(e => e.type === 'booking_completed')
        .reduce((sum, e) => sum + (e.metadata?.revenue || 0), 0),
    });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return {
    period: { start: startDate, end: endDate },
    overall,
    bySource,
    topReferrers,
    topCampaigns,
    dailyTrend,
  };
}

// ==================== CONFIGURAÇÕES ====================

/**
 * Obtém configurações de analytics
 */
export async function getAnalyticsSettings(): Promise<AnalyticsSettings> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
  
  if (data) {
    return JSON.parse(data);
  }

  // Configurações padrão
  return {
    trackingEnabled: true,
    sessionTimeout: 30, // 30 minutos
    excludeInternalTraffic: true,
    retentionDays: 90,
    notifyOnConversion: false,
    dailyReportEnabled: false,
    weeklyReportEnabled: true,
  };
}

/**
 * Salva configurações de analytics
 */
export async function saveAnalyticsSettings(
  settings: AnalyticsSettings
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// ==================== UTILITÁRIOS ====================

/**
 * Limpa dados antigos de analytics
 */
export async function cleanupOldData(): Promise<void> {
  const settings = await getAnalyticsSettings();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - settings.retentionDays);
  const cutoffStr = cutoffDate.toISOString();

  // Limpar eventos antigos
  const events = await getEvents();
  const recentEvents = events.filter(e => e.timestamp >= cutoffStr);
  await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(recentEvents));

  // Limpar sessões antigas
  const sessions = await getSessions();
  const recentSessions = sessions.filter(s => s.startedAt >= cutoffStr);
  await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(recentSessions));
}

/**
 * Exporta dados de analytics
 */
export async function exportAnalyticsData(): Promise<{
  events: TrackingEvent[];
  sessions: VisitorSession[];
  links: TrackedLink[];
  campaigns: MarketingCampaign[];
}> {
  return {
    events: await getEvents(),
    sessions: await getSessions(),
    links: await getTrackedLinks(),
    campaigns: await getCampaigns(),
  };
}

/**
 * Registra conversão de agendamento
 */
export async function trackBookingConversion(
  source: BookingSource,
  appointmentId: string,
  revenue: number,
  metadata?: {
    referralCode?: string;
    linkId?: string;
    campaignId?: string;
    barberId?: string;
    serviceIds?: string[];
  }
): Promise<void> {
  await trackEvent('booking_completed', source, {
    appointmentId,
    revenue,
    ...metadata,
  });
}

/**
 * Registra início de agendamento
 */
export async function trackBookingStarted(
  source: BookingSource,
  metadata?: {
    barberId?: string;
    serviceIds?: string[];
  }
): Promise<void> {
  await trackEvent('booking_started', source, metadata);
}

/**
 * Registra clique em link
 */
export async function trackLinkClick(
  linkId: string,
  source: BookingSource
): Promise<void> {
  await trackEvent('link_click', source, { linkId });
}

/**
 * Registra compartilhamento de link
 */
export async function trackLinkShared(
  source: BookingSource,
  linkId?: string
): Promise<void> {
  await trackEvent('link_shared', source, { linkId });
}
