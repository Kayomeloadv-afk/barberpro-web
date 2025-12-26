import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { BarberPerformanceMetrics, ShopPerformanceMetrics } from './performance';
import { Client, Appointment, FinancialRecord } from '@/types';
import { formatDateBR } from './date-utils';

// Função auxiliar para formatar moeda
const formatCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

// Função auxiliar para formatar estrelas
const formatStars = (rating: number): string => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;
  let stars = '★'.repeat(fullStars);
  if (hasHalfStar) stars += '½';
  stars += '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
  return stars;
};

// Gerar HTML do relatório de desempenho
export function generatePerformanceReportHTML(
  shopMetrics: ShopPerformanceMetrics,
  barberMetrics: BarberPerformanceMetrics[],
  barbershopName: string
): string {
  const today = formatDateBR(new Date().toISOString().split('T')[0]);

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Relatório de Desempenho - ${barbershopName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #333; }
    .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #0a7ea4; padding-bottom: 20px; }
    .header h1 { color: #0a7ea4; font-size: 28px; margin-bottom: 8px; }
    .header p { color: #666; font-size: 14px; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 18px; font-weight: bold; color: #0a7ea4; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 8px; }
    .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px; }
    .metric-card { background: #f8f9fa; border-radius: 8px; padding: 15px; text-align: center; }
    .metric-value { font-size: 28px; font-weight: bold; color: #0a7ea4; }
    .metric-label { font-size: 12px; color: #666; margin-top: 5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; font-weight: 600; color: #333; }
    tr:hover { background: #f8f9fa; }
    .stars { color: #FBBF24; letter-spacing: 2px; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-error { background: #fee2e2; color: #991b1b; }
    .footer { margin-top: 40px; text-align: center; color: #999; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
    .rating-bar { display: flex; align-items: center; gap: 10px; margin: 5px 0; }
    .rating-bar-fill { height: 8px; background: #0a7ea4; border-radius: 4px; }
    .rating-bar-bg { flex: 1; height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden; }
    @media print { body { padding: 20px; } .metrics-grid { grid-template-columns: repeat(2, 1fr); } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${barbershopName}</h1>
    <p>Relatório de Desempenho - Gerado em ${today}</p>
  </div>

  <div class="section">
    <h2 class="section-title">Visão Geral</h2>
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-value">${shopMetrics.averageRating.toFixed(1)}</div>
        <div class="metric-label">Avaliação Média</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${shopMetrics.totalReviews}</div>
        <div class="metric-label">Total de Avaliações</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${shopMetrics.npsScore}</div>
        <div class="metric-label">Score NPS</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${shopMetrics.completedAppointments}</div>
        <div class="metric-label">Atendimentos Concluídos</div>
      </div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Distribuição de Avaliações</h2>
    ${shopMetrics.ratingDistribution.map(d => `
      <div class="rating-bar">
        <span style="width: 60px;">${d.stars} estrelas</span>
        <div class="rating-bar-bg">
          <div class="rating-bar-fill" style="width: ${d.percentage}%;"></div>
        </div>
        <span style="width: 80px; text-align: right;">${d.count} (${d.percentage}%)</span>
      </div>
    `).join('')}
  </div>

  <div class="section">
    <h2 class="section-title">Desempenho por Barbeiro</h2>
    <table>
      <thead>
        <tr>
          <th>Barbeiro</th>
          <th>Avaliação</th>
          <th>Avaliações</th>
          <th>Qualidade</th>
          <th>Pontualidade</th>
          <th>Limpeza</th>
          <th>Recomendação</th>
          <th>Receita</th>
        </tr>
      </thead>
      <tbody>
        ${barberMetrics.map(b => `
          <tr>
            <td><strong>${b.barberName}</strong></td>
            <td><span class="stars">${formatStars(b.averageRating)}</span> ${b.averageRating.toFixed(1)}</td>
            <td>${b.totalReviews}</td>
            <td>${b.serviceQuality.toFixed(1)}</td>
            <td>${b.punctuality.toFixed(1)}</td>
            <td>${b.cleanliness.toFixed(1)}</td>
            <td>
              <span class="badge ${b.recommendationRate >= 80 ? 'badge-success' : b.recommendationRate >= 50 ? 'badge-warning' : 'badge-error'}">
                ${b.recommendationRate}%
              </span>
            </td>
            <td>${formatCurrency(b.revenueGenerated)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>

  <div class="footer">
    <p>Relatório gerado automaticamente pelo BarberPro</p>
    <p>${today}</p>
  </div>
</body>
</html>
  `;
}

// Gerar HTML do relatório de clientes
export function generateClientsReportHTML(
  clients: Client[],
  appointments: Appointment[],
  barbershopName: string
): string {
  const today = formatDateBR(new Date().toISOString().split('T')[0]);

  // Ordenar clientes alfabeticamente
  const sortedClients = [...clients].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Calcular estatísticas por cliente
  const clientStats = sortedClients.map(client => {
    const clientAppointments = appointments.filter(a => a.clientId === client.id);
    const completedAppointments = clientAppointments.filter(a => a.status === 'completed');
    const totalSpent = completedAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
    const lastVisit = completedAppointments.length > 0
      ? completedAppointments.sort((a, b) => b.date.localeCompare(a.date))[0].date
      : null;

    return {
      ...client,
      totalAppointments: completedAppointments.length,
      totalSpent,
      lastVisit,
    };
  });

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lista de Clientes - ${barbershopName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #333; }
    .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #0a7ea4; padding-bottom: 20px; }
    .header h1 { color: #0a7ea4; font-size: 28px; margin-bottom: 8px; }
    .header p { color: #666; font-size: 14px; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; }
    .summary-card { background: #f8f9fa; border-radius: 8px; padding: 15px; text-align: center; }
    .summary-value { font-size: 24px; font-weight: bold; color: #0a7ea4; }
    .summary-label { font-size: 12px; color: #666; margin-top: 5px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #eee; font-size: 13px; }
    th { background: #f8f9fa; font-weight: 600; color: #333; }
    tr:hover { background: #f8f9fa; }
    .footer { margin-top: 40px; text-align: center; color: #999; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
    @media print { body { padding: 20px; } th, td { padding: 6px; font-size: 11px; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${barbershopName}</h1>
    <p>Lista de Clientes - Gerado em ${today}</p>
  </div>

  <div class="summary">
    <div class="summary-card">
      <div class="summary-value">${clients.length}</div>
      <div class="summary-label">Total de Clientes</div>
    </div>
    <div class="summary-card">
      <div class="summary-value">${clientStats.filter(c => c.totalAppointments > 0).length}</div>
      <div class="summary-label">Clientes Ativos</div>
    </div>
    <div class="summary-card">
      <div class="summary-value">${formatCurrency(clientStats.reduce((sum, c) => sum + c.totalSpent, 0))}</div>
      <div class="summary-label">Receita Total</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Nome</th>
        <th>Telefone</th>
        <th>Email</th>
        <th>Aniversário</th>
        <th>Visitas</th>
        <th>Total Gasto</th>
        <th>Última Visita</th>
      </tr>
    </thead>
    <tbody>
      ${clientStats.map((client, index) => `
        <tr>
          <td>${index + 1}</td>
          <td><strong>${client.name}</strong></td>
          <td>${client.phone || '-'}</td>
          <td>${client.email || '-'}</td>
          <td>${client.birthDate ? formatDateBR(client.birthDate) : '-'}</td>
          <td>${client.totalAppointments}</td>
          <td>${formatCurrency(client.totalSpent)}</td>
          <td>${client.lastVisit ? formatDateBR(client.lastVisit) : '-'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    <p>Relatório gerado automaticamente pelo BarberPro</p>
    <p>${today}</p>
  </div>
</body>
</html>
  `;
}

// Gerar CSV de clientes
export function generateClientsCSV(
  clients: Client[],
  appointments: Appointment[]
): string {
  // Ordenar clientes alfabeticamente
  const sortedClients = [...clients].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const headers = ['Nome', 'Telefone', 'Email', 'Aniversário', 'Visitas', 'Total Gasto', 'Última Visita'];
  
  const rows = sortedClients.map(client => {
    const clientAppointments = appointments.filter(a => a.clientId === client.id && a.status === 'completed');
    const totalSpent = clientAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
    const lastVisit = clientAppointments.length > 0
      ? clientAppointments.sort((a, b) => b.date.localeCompare(a.date))[0].date
      : '';

    return [
      `"${client.name}"`,
      client.phone || '',
      client.email || '',
      client.birthDate ? formatDateBR(client.birthDate) : '',
      clientAppointments.length.toString(),
      totalSpent.toFixed(2),
      lastVisit ? formatDateBR(lastVisit) : '',
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

// Exportar arquivo
export async function exportFile(
  content: string,
  filename: string,
  mimeType: string
): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      // Para web, criar download direto
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    }

    // Para mobile, salvar e compartilhar
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType,
        dialogTitle: `Exportar ${filename}`,
      });
    }

    return true;
  } catch (error) {
    console.error('Erro ao exportar arquivo:', error);
    return false;
  }
}

// Exportar relatório de desempenho em PDF (via HTML)
export async function exportPerformanceReport(
  shopMetrics: ShopPerformanceMetrics,
  barberMetrics: BarberPerformanceMetrics[],
  barbershopName: string
): Promise<boolean> {
  const html = generatePerformanceReportHTML(shopMetrics, barberMetrics, barbershopName);
  const filename = `relatorio-desempenho-${new Date().toISOString().split('T')[0]}.html`;
  return exportFile(html, filename, 'text/html');
}

// Exportar lista de clientes em HTML
export async function exportClientsHTML(
  clients: Client[],
  appointments: Appointment[],
  barbershopName: string
): Promise<boolean> {
  const html = generateClientsReportHTML(clients, appointments, barbershopName);
  const filename = `lista-clientes-${new Date().toISOString().split('T')[0]}.html`;
  return exportFile(html, filename, 'text/html');
}

// Exportar lista de clientes em CSV
export async function exportClientsCSV(
  clients: Client[],
  appointments: Appointment[]
): Promise<boolean> {
  const csv = generateClientsCSV(clients, appointments);
  const filename = `lista-clientes-${new Date().toISOString().split('T')[0]}.csv`;
  return exportFile(csv, filename, 'text/csv');
}
