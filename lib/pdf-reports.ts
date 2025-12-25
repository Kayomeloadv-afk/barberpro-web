import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Alert } from 'react-native';
import {
  FinancialRecord,
  Commission,
  Barber,
  ShopSettings,
  Appointment,
  Client,
  Service,
} from '@/types';

// Format currency
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

// Format date
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr + 'T12:00:00');
  return date.toLocaleDateString('pt-BR');
};

// Get month name
const getMonthName = (period: string): string => {
  const [year, month] = period.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};

// Base HTML styles
const getBaseStyles = (primaryColor: string = '#1E3A5F') => `
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      color: #333;
      line-height: 1.5;
      padding: 20px;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 2px solid ${primaryColor};
    }
    .header h1 {
      color: ${primaryColor};
      font-size: 24px;
      margin-bottom: 5px;
    }
    .header .subtitle {
      color: #666;
      font-size: 14px;
    }
    .header .period {
      color: ${primaryColor};
      font-size: 16px;
      font-weight: bold;
      margin-top: 10px;
    }
    .summary-cards {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
      gap: 15px;
    }
    .summary-card {
      flex: 1;
      background: #f8f9fa;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
      border: 1px solid #e9ecef;
    }
    .summary-card.income {
      border-left: 4px solid #22C55E;
    }
    .summary-card.expense {
      border-left: 4px solid #EF4444;
    }
    .summary-card.profit {
      border-left: 4px solid ${primaryColor};
    }
    .summary-card.commission {
      border-left: 4px solid #F59E0B;
    }
    .summary-card .label {
      color: #666;
      font-size: 11px;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .summary-card .value {
      font-size: 18px;
      font-weight: bold;
    }
    .summary-card.income .value { color: #22C55E; }
    .summary-card.expense .value { color: #EF4444; }
    .summary-card.profit .value { color: ${primaryColor}; }
    .summary-card.commission .value { color: #F59E0B; }
    .section {
      margin-bottom: 25px;
    }
    .section-title {
      color: ${primaryColor};
      font-size: 16px;
      font-weight: bold;
      margin-bottom: 15px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e9ecef;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th, td {
      padding: 10px 8px;
      text-align: left;
      border-bottom: 1px solid #e9ecef;
    }
    th {
      background: #f8f9fa;
      font-weight: 600;
      color: #555;
      font-size: 11px;
      text-transform: uppercase;
    }
    tr:hover {
      background: #f8f9fa;
    }
    .text-right {
      text-align: right;
    }
    .text-center {
      text-align: center;
    }
    .text-success { color: #22C55E; }
    .text-danger { color: #EF4444; }
    .text-warning { color: #F59E0B; }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 10px;
      font-weight: 600;
    }
    .badge-success {
      background: #D1FAE5;
      color: #065F46;
    }
    .badge-warning {
      background: #FEF3C7;
      color: #92400E;
    }
    .badge-danger {
      background: #FEE2E2;
      color: #991B1B;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e9ecef;
      text-align: center;
      color: #999;
      font-size: 10px;
    }
    .page-break {
      page-break-before: always;
    }
  </style>
`;

// Financial Report HTML Template
export const generateFinancialReportHTML = (
  settings: ShopSettings,
  records: FinancialRecord[],
  period: string,
  barbers: Barber[]
): string => {
  const income = records
    .filter((r) => r.type === 'income')
    .reduce((sum, r) => sum + r.amount, 0);
  
  const expenses = records
    .filter((r) => r.type === 'expense')
    .reduce((sum, r) => sum + r.amount, 0);
  
  const profit = income - expenses;

  // Group by category
  const incomeByCategory: Record<string, number> = {};
  const expenseByCategory: Record<string, number> = {};
  
  records.forEach((r) => {
    if (r.type === 'income') {
      incomeByCategory[r.category] = (incomeByCategory[r.category] || 0) + r.amount;
    } else {
      expenseByCategory[r.category] = (expenseByCategory[r.category] || 0) + r.amount;
    }
  });

  // Get barber name helper
  const getBarberName = (barberId?: string) => {
    if (!barberId) return '-';
    const barber = barbers.find((b) => b.id === barberId);
    return barber?.name || '-';
  };

  const incomeRecords = records.filter((r) => r.type === 'income').sort((a, b) => b.date.localeCompare(a.date));
  const expenseRecords = records.filter((r) => r.type === 'expense').sort((a, b) => b.date.localeCompare(a.date));

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Relatório Financeiro - ${settings.barbershopName}</title>
      ${getBaseStyles()}
    </head>
    <body>
      <div class="header">
        <h1>${settings.barbershopName}</h1>
        <div class="subtitle">Relatório Financeiro</div>
        <div class="period">${getMonthName(period)}</div>
      </div>

      <div class="summary-cards">
        <div class="summary-card income">
          <div class="label">Receitas</div>
          <div class="value">${formatCurrency(income)}</div>
        </div>
        <div class="summary-card expense">
          <div class="label">Despesas</div>
          <div class="value">${formatCurrency(expenses)}</div>
        </div>
        <div class="summary-card profit">
          <div class="label">Lucro</div>
          <div class="value">${formatCurrency(profit)}</div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Resumo por Categoria</div>
        <table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th class="text-right">Receitas</th>
              <th class="text-right">Despesas</th>
            </tr>
          </thead>
          <tbody>
            ${[...new Set([...Object.keys(incomeByCategory), ...Object.keys(expenseByCategory)])]
              .map((cat) => `
                <tr>
                  <td>${cat}</td>
                  <td class="text-right text-success">${incomeByCategory[cat] ? formatCurrency(incomeByCategory[cat]) : '-'}</td>
                  <td class="text-right text-danger">${expenseByCategory[cat] ? formatCurrency(expenseByCategory[cat]) : '-'}</td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>

      ${incomeRecords.length > 0 ? `
        <div class="section">
          <div class="section-title">Receitas (${incomeRecords.length})</div>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Barbeiro</th>
                <th class="text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${incomeRecords.map((r) => `
                <tr>
                  <td>${formatDate(r.date)}</td>
                  <td>${r.description}</td>
                  <td>${r.category}</td>
                  <td>${getBarberName(r.barberId)}</td>
                  <td class="text-right text-success">${formatCurrency(r.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${expenseRecords.length > 0 ? `
        <div class="section">
          <div class="section-title">Despesas (${expenseRecords.length})</div>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th class="text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${expenseRecords.map((r) => `
                <tr>
                  <td>${formatDate(r.date)}</td>
                  <td>${r.description}</td>
                  <td>${r.category}</td>
                  <td class="text-right text-danger">${formatCurrency(r.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <div class="footer">
        Relatório gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}
        <br>
        BarberPro - Sistema de Gestão para Barbearias
      </div>
    </body>
    </html>
  `;
};

// Commission Report HTML Template
export const generateCommissionReportHTML = (
  settings: ShopSettings,
  commissions: Commission[],
  barbers: Barber[],
  period: string,
  financialRecords: FinancialRecord[]
): string => {
  const totalCommissions = commissions.reduce((sum, c) => sum + c.commissionAmount, 0);
  const totalSales = commissions.reduce((sum, c) => sum + c.totalSales, 0);
  const paidCommissions = commissions.filter((c) => c.status === 'paid').reduce((sum, c) => sum + c.commissionAmount, 0);
  const pendingCommissions = commissions.filter((c) => c.status === 'pending').reduce((sum, c) => sum + c.commissionAmount, 0);

  // Get barber name helper
  const getBarberName = (barberId: string) => {
    const barber = barbers.find((b) => b.id === barberId);
    return barber?.name || 'Barbeiro';
  };

  // Get barber details with appointments
  const barberDetails = barbers.map((barber) => {
    const barberCommission = commissions.find((c) => c.barberId === barber.id);
    const barberRecords = financialRecords.filter(
      (r) => r.barberId === barber.id && r.type === 'income' && r.date.startsWith(period)
    );
    
    return {
      barber,
      commission: barberCommission,
      records: barberRecords,
      totalSales: barberRecords.reduce((sum, r) => sum + r.amount, 0),
    };
  }).filter((d) => d.records.length > 0 || d.commission);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Relatório de Comissões - ${settings.barbershopName}</title>
      ${getBaseStyles()}
    </head>
    <body>
      <div class="header">
        <h1>${settings.barbershopName}</h1>
        <div class="subtitle">Relatório de Comissões</div>
        <div class="period">${getMonthName(period)}</div>
      </div>

      <div class="summary-cards">
        <div class="summary-card income">
          <div class="label">Total em Vendas</div>
          <div class="value">${formatCurrency(totalSales)}</div>
        </div>
        <div class="summary-card commission">
          <div class="label">Total Comissões</div>
          <div class="value">${formatCurrency(totalCommissions)}</div>
        </div>
        <div class="summary-card profit">
          <div class="label">Comissões Pagas</div>
          <div class="value">${formatCurrency(paidCommissions)}</div>
        </div>
        <div class="summary-card expense">
          <div class="label">Comissões Pendentes</div>
          <div class="value">${formatCurrency(pendingCommissions)}</div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Resumo por Barbeiro</div>
        <table>
          <thead>
            <tr>
              <th>Barbeiro</th>
              <th class="text-center">Taxa</th>
              <th class="text-right">Vendas</th>
              <th class="text-right">Comissão</th>
              <th class="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            ${barberDetails.map((d) => `
              <tr>
                <td><strong>${d.barber.name}</strong></td>
                <td class="text-center">${d.commission?.commissionRate || d.barber.commissionRate}%</td>
                <td class="text-right">${formatCurrency(d.commission?.totalSales || d.totalSales)}</td>
                <td class="text-right text-warning">${formatCurrency(d.commission?.commissionAmount || (d.totalSales * d.barber.commissionRate / 100))}</td>
                <td class="text-center">
                  ${d.commission?.status === 'paid' 
                    ? '<span class="badge badge-success">Pago</span>' 
                    : '<span class="badge badge-warning">Pendente</span>'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      ${barberDetails.map((d) => d.records.length > 0 ? `
        <div class="section">
          <div class="section-title">Detalhes - ${d.barber.name}</div>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th class="text-right">Valor</th>
                <th class="text-right">Comissão (${d.barber.commissionRate}%)</th>
              </tr>
            </thead>
            <tbody>
              ${d.records.map((r) => `
                <tr>
                  <td>${formatDate(r.date)}</td>
                  <td>${r.description}</td>
                  <td class="text-right">${formatCurrency(r.amount)}</td>
                  <td class="text-right text-warning">${formatCurrency(r.amount * d.barber.commissionRate / 100)}</td>
                </tr>
              `).join('')}
              <tr style="background: #f8f9fa; font-weight: bold;">
                <td colspan="2">Total</td>
                <td class="text-right">${formatCurrency(d.totalSales)}</td>
                <td class="text-right text-warning">${formatCurrency(d.totalSales * d.barber.commissionRate / 100)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ` : '').join('')}

      <div class="footer">
        Relatório gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}
        <br>
        BarberPro - Sistema de Gestão para Barbearias
      </div>
    </body>
    </html>
  `;
};

// Generate and share PDF
export const generateAndSharePDF = async (
  html: string,
  filename: string
): Promise<void> => {
  try {
    // Generate PDF
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // Check if sharing is available
    if (Platform.OS === 'web') {
      // On web, open print dialog
      await Print.printAsync({ html });
    } else if (await Sharing.isAvailableAsync()) {
      // On mobile, share the file
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Compartilhar ${filename}`,
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('Erro', 'Compartilhamento não disponível neste dispositivo.');
    }
  } catch (error) {
    console.error('Error generating PDF:', error);
    Alert.alert('Erro', 'Não foi possível gerar o PDF. Tente novamente.');
    throw error;
  }
};

// Print PDF directly
export const printPDF = async (html: string): Promise<void> => {
  try {
    await Print.printAsync({ html });
  } catch (error) {
    console.error('Error printing:', error);
    Alert.alert('Erro', 'Não foi possível imprimir. Tente novamente.');
    throw error;
  }
};

// Generate Financial Report PDF
export const exportFinancialReport = async (
  settings: ShopSettings,
  records: FinancialRecord[],
  period: string,
  barbers: Barber[],
  action: 'share' | 'print' = 'share'
): Promise<void> => {
  const html = generateFinancialReportHTML(settings, records, period, barbers);
  const filename = `Relatorio_Financeiro_${period}.pdf`;
  
  if (action === 'print') {
    await printPDF(html);
  } else {
    await generateAndSharePDF(html, filename);
  }
};

// Generate Commission Report PDF
export const exportCommissionReport = async (
  settings: ShopSettings,
  commissions: Commission[],
  barbers: Barber[],
  period: string,
  financialRecords: FinancialRecord[],
  action: 'share' | 'print' = 'share'
): Promise<void> => {
  const html = generateCommissionReportHTML(settings, commissions, barbers, period, financialRecords);
  const filename = `Relatorio_Comissoes_${period}.pdf`;
  
  if (action === 'print') {
    await printPDF(html);
  } else {
    await generateAndSharePDF(html, filename);
  }
};
