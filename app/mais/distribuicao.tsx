import { ScrollView, Text, View, TouchableOpacity, Alert } from "react-native";
import { useState, useMemo } from "react";
import { router, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, generateId } from "@/lib/data-context";
import { formatDateTimeBR } from "@/lib/date-utils";
import { ProfitDistribution } from "@/types";

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function DistribuicaoScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const selectedPeriod = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;

  const periodData = useMemo(() => {
    const periodRecords = state.financialRecords.filter((r) =>
      r.date.startsWith(selectedPeriod)
    );

    const totalRevenue = periodRecords
      .filter((r) => r.type === 'income')
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpenses = periodRecords
      .filter((r) => r.type === 'expense')
      .reduce((sum, r) => sum + r.amount, 0);

    // Calculate commissions for the period
    const periodAppointments = state.appointments.filter(
      (a) => a.date.startsWith(selectedPeriod) && a.status === 'completed'
    );

    let totalCommissions = 0;
    periodAppointments.forEach((appointment) => {
      const barber = state.barbers.find((b) => b.id === appointment.barberId);
      if (barber) {
        totalCommissions += appointment.totalPrice * (barber.commissionRate / 100);
      }
    });

    const netProfit = totalRevenue - totalExpenses - totalCommissions;

    return {
      totalRevenue,
      totalExpenses,
      totalCommissions,
      netProfit,
    };
  }, [state.financialRecords, state.appointments, state.barbers, selectedPeriod]);

  const activePartners = state.partners.filter((p) => p.isActive);

  const distributions = useMemo(() => {
    return activePartners.map((partner) => ({
      partnerId: partner.id,
      partnerName: partner.name,
      percentage: partner.sharePercentage,
      amount: periodData.netProfit > 0 
        ? periodData.netProfit * (partner.sharePercentage / 100)
        : 0,
    }));
  }, [activePartners, periodData.netProfit]);

  const existingDistribution = useMemo(() => {
    return state.profitDistributions.find((d) => d.period === selectedPeriod);
  }, [state.profitDistributions, selectedPeriod]);

  const handleDistribute = () => {
    if (periodData.netProfit <= 0) {
      Alert.alert('Atenção', 'Não há lucro para distribuir neste período.');
      return;
    }

    if (activePartners.length === 0) {
      Alert.alert('Atenção', 'Cadastre pelo menos um sócio ativo para distribuir lucros.');
      return;
    }

    const totalPercentage = activePartners.reduce((sum, p) => sum + p.sharePercentage, 0);
    if (totalPercentage !== 100) {
      Alert.alert(
        'Atenção',
        `A soma das participações deve ser 100%. Atual: ${totalPercentage.toFixed(1)}%`
      );
      return;
    }

    Alert.alert(
      'Confirmar Distribuição',
      `Deseja registrar a distribuição de lucros de ${formatCurrency(periodData.netProfit)} para ${MONTHS[selectedMonth - 1]}/${selectedYear}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            const newDistribution: ProfitDistribution = {
              id: generateId(),
              period: selectedPeriod,
              totalRevenue: periodData.totalRevenue,
              totalExpenses: periodData.totalExpenses,
              totalCommissions: periodData.totalCommissions,
              netProfit: periodData.netProfit,
              distributions: distributions.map((d) => ({
                partnerId: d.partnerId,
                amount: d.amount,
              })),
              status: 'distributed',
              distributedAt: new Date().toISOString(),
            };

            dispatch({ type: 'ADD_PROFIT_DISTRIBUTION', payload: newDistribution });
            Alert.alert('Sucesso', 'Distribuição de lucros registrada com sucesso!');
          },
        },
      ]
    );
  };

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
          title: 'Distribuição de Lucros',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Period Selector */}
          <View className="flex-row items-center justify-between bg-surface rounded-2xl p-4 border border-border my-4">
            <TouchableOpacity onPress={goToPreviousMonth} className="p-2">
              <IconSymbol name="arrow.left" size={20} color={colors.foreground} />
            </TouchableOpacity>
            <Text className="text-foreground font-semibold text-lg">
              {MONTHS[selectedMonth - 1]} {selectedYear}
            </Text>
            <TouchableOpacity onPress={goToNextMonth} className="p-2">
              <IconSymbol name="chevron.right" size={20} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Financial Summary */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-4">Resumo Financeiro</Text>

            <View className="flex-row justify-between items-center py-2 border-b border-border">
              <Text className="text-foreground">Receita Total</Text>
              <Text className="text-success font-medium">
                {formatCurrency(periodData.totalRevenue)}
              </Text>
            </View>

            <View className="flex-row justify-between items-center py-2 border-b border-border">
              <Text className="text-foreground">Despesas</Text>
              <Text className="text-error font-medium">
                - {formatCurrency(periodData.totalExpenses)}
              </Text>
            </View>

            <View className="flex-row justify-between items-center py-2 border-b border-border">
              <Text className="text-foreground">Comissões</Text>
              <Text className="text-warning font-medium">
                - {formatCurrency(periodData.totalCommissions)}
              </Text>
            </View>

            <View className="flex-row justify-between items-center pt-3 mt-2">
              <Text className="text-foreground font-semibold text-lg">Lucro Líquido</Text>
              <Text
                className={`font-bold text-xl ${
                  periodData.netProfit >= 0 ? 'text-success' : 'text-error'
                }`}
              >
                {formatCurrency(periodData.netProfit)}
              </Text>
            </View>
          </View>

          {/* Distribution Preview */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-4">Distribuição por Sócio</Text>

            {activePartners.length === 0 ? (
              <Text className="text-muted text-center py-4">
                Nenhum sócio ativo cadastrado
              </Text>
            ) : (
              distributions.map((dist) => (
                <View
                  key={dist.partnerId}
                  className="flex-row justify-between items-center py-3 border-b border-border last:border-b-0"
                >
                  <View className="flex-row items-center flex-1">
                    <View
                      className="w-10 h-10 rounded-full items-center justify-center mr-3"
                      style={{ backgroundColor: colors.primary + '20' }}
                    >
                      <Text className="text-primary font-bold">
                        {dist.partnerName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text className="text-foreground font-medium">{dist.partnerName}</Text>
                      <Text className="text-muted text-sm">{dist.percentage}%</Text>
                    </View>
                  </View>
                  <Text className="text-primary font-bold text-lg">
                    {formatCurrency(dist.amount)}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Distribution Status */}
          {existingDistribution ? (
            <View className="bg-success/10 rounded-2xl p-4 border border-success/30 mb-4">
              <View className="flex-row items-center">
                <IconSymbol name="checkmark.circle.fill" size={24} color={colors.success} />
                <View className="ml-3">
                  <Text className="text-success font-semibold">Distribuição Registrada</Text>
                  <Text className="text-muted text-sm">
                    {formatDateTimeBR(existingDistribution.distributedAt!)}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              className={`rounded-xl py-4 items-center mb-4 active:opacity-80 ${
                periodData.netProfit > 0 && activePartners.length > 0
                  ? 'bg-primary'
                  : 'bg-muted/30'
              }`}
              onPress={handleDistribute}
              disabled={periodData.netProfit <= 0 || activePartners.length === 0}
            >
              <Text
                className={`font-semibold text-lg ${
                  periodData.netProfit > 0 && activePartners.length > 0
                    ? 'text-background'
                    : 'text-muted'
                }`}
              >
                Registrar Distribuição
              </Text>
            </TouchableOpacity>
          )}

          {/* History */}
          <View className="mb-8">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Histórico de Distribuições
            </Text>

            {state.profitDistributions.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 border border-border items-center">
                <IconSymbol name="chart.bar.fill" size={40} color={colors.muted} />
                <Text className="text-muted text-center mt-3">
                  Nenhuma distribuição registrada
                </Text>
              </View>
            ) : (
              state.profitDistributions
                .sort((a, b) => b.period.localeCompare(a.period))
                .slice(0, 6)
                .map((dist) => {
                  const [year, month] = dist.period.split('-');
                  return (
                    <View
                      key={dist.id}
                      className="bg-surface rounded-2xl p-4 border border-border mb-3"
                    >
                      <View className="flex-row justify-between items-center">
                        <View>
                          <Text className="text-foreground font-medium">
                            {MONTHS[parseInt(month) - 1]} {year}
                          </Text>
                          <Text className="text-muted text-sm">
                            Lucro: {formatCurrency(dist.netProfit)}
                          </Text>
                        </View>
                        <View className="bg-success/20 px-3 py-1 rounded-full">
                          <Text className="text-success text-sm font-medium">Distribuído</Text>
                        </View>
                      </View>
                    </View>
                  );
                })
            )}
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
