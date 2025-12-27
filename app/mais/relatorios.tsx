import { ScrollView, Text, View, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { exportFinancialReport, exportCommissionReport } from "@/lib/pdf-reports";

const MONTHS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
];

const FULL_MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

type ReportPeriod = 'week' | 'month' | 'year';

export default function RelatoriosScreen() {
  const colors = useColors();
  const { state } = useData();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [period, setPeriod] = useState<ReportPeriod>('month');

  const selectedPeriod = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
  const [isExporting, setIsExporting] = useState(false);

  // Export handlers
  const handleExportFinancial = useCallback(async (action: 'share' | 'print') => {
    setIsExporting(true);
    try {
      const periodRecords = state.financialRecords.filter(
        (r) => r.date.startsWith(selectedPeriod)
      );
      await exportFinancialReport(
        state.settings,
        periodRecords,
        selectedPeriod,
        state.barbers,
        action
      );
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, [state.financialRecords, state.settings, state.barbers, selectedPeriod]);

  const handleExportCommissions = useCallback(async (action: 'share' | 'print') => {
    setIsExporting(true);
    try {
      await exportCommissionReport(
        state.settings,
        state.commissions.filter((c) => c.period === selectedPeriod),
        state.barbers,
        selectedPeriod,
        state.financialRecords,
        action
      );
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, [state.commissions, state.settings, state.barbers, selectedPeriod, state.financialRecords]);

  const showExportOptions = useCallback((type: 'financial' | 'commissions') => {
    Alert.alert(
      'Exportar Relatório',
      'Escolha como deseja exportar:',
      [
        {
          text: 'Compartilhar PDF',
          onPress: () => type === 'financial' ? handleExportFinancial('share') : handleExportCommissions('share'),
        },
        {
          text: 'Imprimir',
          onPress: () => type === 'financial' ? handleExportFinancial('print') : handleExportCommissions('print'),
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  }, [handleExportFinancial, handleExportCommissions]);

  // Calculate metrics based on selected period
  const metrics = useMemo(() => {
    let startDate: string;
    let endDate: string;

    if (period === 'week') {
      const today = new Date();
      const dayOfWeek = today.getDay();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - dayOfWeek);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);

      startDate = startOfWeek.toISOString().split('T')[0];
      endDate = endOfWeek.toISOString().split('T')[0];
    } else if (period === 'month') {
      startDate = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      endDate = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${lastDay}`;
    } else {
      startDate = `${selectedYear}-01-01`;
      endDate = `${selectedYear}-12-31`;
    }

    // Filter appointments
    const periodAppointments = state.appointments.filter(
      (a) => a.date >= startDate && a.date <= endDate
    );

    const completedAppointments = periodAppointments.filter((a) => a.status === 'completed');
    const cancelledAppointments = periodAppointments.filter((a) => a.status === 'cancelled');

    // Financial records
    const periodRecords = state.financialRecords.filter(
      (r) => r.date >= startDate && r.date <= endDate
    );

    const totalRevenue = periodRecords
      .filter((r) => r.type === 'income')
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpenses = periodRecords
      .filter((r) => r.type === 'expense')
      .reduce((sum, r) => sum + r.amount, 0);

    // Commissions
    let totalCommissions = 0;
    completedAppointments.forEach((appointment) => {
      const barber = state.barbers.find((b) => b.id === appointment.barberId);
      if (barber) {
        totalCommissions += appointment.totalPrice * (barber.commissionRate / 100);
      }
    });

    const netProfit = totalRevenue - totalExpenses - totalCommissions;

    // Barber performance
    const barberStats = state.barbers.map((barber) => {
      const barberAppointments = completedAppointments.filter(
        (a) => a.barberId === barber.id
      );
      const sales = barberAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
      const commission = sales * (barber.commissionRate / 100);

      return {
        barber,
        appointmentsCount: barberAppointments.length,
        sales,
        commission,
      };
    }).sort((a, b) => b.sales - a.sales);

    // Service popularity
    const serviceStats = state.services.map((service) => {
      let count = 0;
      let revenue = 0;

      completedAppointments.forEach((appointment) => {
        if (appointment.serviceIds.includes(service.id)) {
          count++;
          revenue += service.price;
        }
      });

      return { service, count, revenue };
    }).sort((a, b) => b.count - a.count);

    // Daily breakdown for charts (last 7 days or month days)
    const dailyData: { date: string; revenue: number; appointments: number }[] = [];

    if (period === 'week') {
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        const dayAppointments = completedAppointments.filter((a) => a.date === dateStr);
        const dayRevenue = dayAppointments.reduce((sum, a) => sum + a.totalPrice, 0);

        dailyData.push({
          date: dateStr,
          revenue: dayRevenue,
          appointments: dayAppointments.length,
        });
      }
    }

    // Average ticket
    const averageTicket = completedAppointments.length > 0
      ? totalRevenue / completedAppointments.length
      : 0;

    // Cancellation rate
    const cancellationRate = periodAppointments.length > 0
      ? (cancelledAppointments.length / periodAppointments.length) * 100
      : 0;

    return {
      totalAppointments: periodAppointments.length,
      completedAppointments: completedAppointments.length,
      cancelledAppointments: cancelledAppointments.length,
      totalRevenue,
      totalExpenses,
      totalCommissions,
      netProfit,
      averageTicket,
      cancellationRate,
      barberStats,
      serviceStats,
      dailyData,
    };
  }, [state, selectedYear, selectedMonth, period]);

  const goToPreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackTitle: 'Voltar',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ marginLeft: 8 }}
              activeOpacity={0.7}
            >
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
          title: 'Relatórios',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Period Selector */}
          <View className="flex-row gap-2 my-4">
            {(['week', 'month', 'year'] as ReportPeriod[]).map((p) => (
              <TouchableOpacity
                key={p}
                className={`flex-1 rounded-xl py-3 items-center border ${
                  period === p
                    ? 'bg-primary/10 border-primary'
                    : 'bg-surface border-border'
                }`}
                onPress={() => setPeriod(p)}
              >
                <Text
                  className={`font-medium ${
                    period === p ? 'text-primary' : 'text-foreground'
                  }`}
                >
                  {p === 'week' ? 'Semana' : p === 'month' ? 'Mês' : 'Ano'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Month/Year Selector */}
          {period !== 'week' && (
            <View className="flex-row items-center justify-between bg-surface rounded-2xl p-4 border border-border mb-4">
              <TouchableOpacity onPress={goToPreviousMonth} className="p-2">
                <IconSymbol name="arrow.left" size={20} color={colors.foreground} />
              </TouchableOpacity>
              <Text className="text-foreground font-semibold text-lg">
                {period === 'month'
                  ? `${FULL_MONTHS[selectedMonth - 1]} ${selectedYear}`
                  : selectedYear}
              </Text>
              <TouchableOpacity onPress={goToNextMonth} className="p-2">
                <IconSymbol name="chevron.right" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>
          )}

          {/* Main Metrics */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-success/10 rounded-2xl p-4 border border-success/30">
              <Text className="text-muted text-sm">Receita</Text>
              <Text className="text-success text-xl font-bold">
                {formatCurrency(metrics.totalRevenue)}
              </Text>
            </View>
            <View className="flex-1 bg-error/10 rounded-2xl p-4 border border-error/30">
              <Text className="text-muted text-sm">Despesas</Text>
              <Text className="text-error text-xl font-bold">
                {formatCurrency(metrics.totalExpenses)}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-warning/10 rounded-2xl p-4 border border-warning/30">
              <Text className="text-muted text-sm">Comissões</Text>
              <Text className="text-warning text-xl font-bold">
                {formatCurrency(metrics.totalCommissions)}
              </Text>
            </View>
            <View
              className={`flex-1 rounded-2xl p-4 border ${
                metrics.netProfit >= 0
                  ? 'bg-primary/10 border-primary/30'
                  : 'bg-error/10 border-error/30'
              }`}
            >
              <Text className="text-muted text-sm">Lucro Líquido</Text>
              <Text
                className={`text-xl font-bold ${
                  metrics.netProfit >= 0 ? 'text-primary' : 'text-error'
                }`}
              >
                {formatCurrency(metrics.netProfit)}
              </Text>
            </View>
          </View>

          {/* Appointments Stats */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-4">Atendimentos</Text>
            <View className="flex-row justify-between mb-3">
              <View className="items-center flex-1">
                <Text className="text-foreground text-2xl font-bold">
                  {metrics.totalAppointments}
                </Text>
                <Text className="text-muted text-xs">Total</Text>
              </View>
              <View className="items-center flex-1">
                <Text className="text-success text-2xl font-bold">
                  {metrics.completedAppointments}
                </Text>
                <Text className="text-muted text-xs">Concluídos</Text>
              </View>
              <View className="items-center flex-1">
                <Text className="text-error text-2xl font-bold">
                  {metrics.cancelledAppointments}
                </Text>
                <Text className="text-muted text-xs">Cancelados</Text>
              </View>
            </View>
            <View className="flex-row justify-between pt-3 border-t border-border">
              <View className="items-center flex-1">
                <Text className="text-primary text-lg font-bold">
                  {formatCurrency(metrics.averageTicket)}
                </Text>
                <Text className="text-muted text-xs">Ticket Médio</Text>
              </View>
              <View className="items-center flex-1">
                <Text className="text-warning text-lg font-bold">
                  {metrics.cancellationRate.toFixed(1)}%
                </Text>
                <Text className="text-muted text-xs">Taxa Cancelamento</Text>
              </View>
            </View>
          </View>

          {/* Barber Performance */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-4">Desempenho por Barbeiro</Text>
            {metrics.barberStats.length === 0 ? (
              <Text className="text-muted text-center py-4">Nenhum dado disponível</Text>
            ) : (
              metrics.barberStats.slice(0, 5).map((stat, index) => (
                <View
                  key={stat.barber.id}
                  className="flex-row items-center py-3 border-b border-border last:border-b-0"
                >
                  <View
                    className="w-8 h-8 rounded-full items-center justify-center mr-3"
                    style={{
                      backgroundColor:
                        index === 0
                          ? colors.primary + '30'
                          : index === 1
                          ? colors.success + '30'
                          : colors.muted + '20',
                    }}
                  >
                    <Text
                      className={`font-bold text-sm ${
                        index === 0
                          ? 'text-primary'
                          : index === 1
                          ? 'text-success'
                          : 'text-muted'
                      }`}
                    >
                      {index + 1}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{stat.barber.name}</Text>
                    <Text className="text-muted text-xs">
                      {stat.appointmentsCount} atendimentos
                    </Text>
                  </View>
                  <Text className="text-primary font-bold">
                    {formatCurrency(stat.sales)}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Export Buttons */}
          <View className="flex-row gap-3 mb-4">
            <TouchableOpacity
              className="flex-1 bg-primary rounded-2xl p-4 flex-row items-center justify-center gap-2"
              onPress={() => showExportOptions('financial')}
              disabled={isExporting}
            >
              {isExporting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <IconSymbol name="doc.text" size={20} color="#fff" />
                  <Text className="text-background font-semibold">Exportar Financeiro</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View className="flex-row gap-3 mb-4">
            <TouchableOpacity
              className="flex-1 bg-warning rounded-2xl p-4 flex-row items-center justify-center gap-2"
              onPress={() => showExportOptions('commissions')}
              disabled={isExporting}
            >
              {isExporting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <IconSymbol name="doc.text" size={20} color="#fff" />
                  <Text className="text-background font-semibold">Exportar Comissões</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Service Popularity */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-8">
            <Text className="text-muted text-sm mb-4">Serviços Mais Populares</Text>
            {metrics.serviceStats.length === 0 ? (
              <Text className="text-muted text-center py-4">Nenhum dado disponível</Text>
            ) : (
              metrics.serviceStats
                .filter((s) => s.count > 0)
                .slice(0, 5)
                .map((stat) => (
                  <View
                    key={stat.service.id}
                    className="flex-row items-center justify-between py-3 border-b border-border last:border-b-0"
                  >
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{stat.service.name}</Text>
                      <Text className="text-muted text-xs">{stat.count} vezes</Text>
                    </View>
                    <Text className="text-success font-bold">
                      {formatCurrency(stat.revenue)}
                    </Text>
                  </View>
                ))
            )}
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
