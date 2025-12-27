import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import {
  getUnits,
  getConsolidatedMetrics,
  getUnitMetrics,
  setCurrentUnitId,
} from '@/lib/units';
import { BarbershopUnit, UnitMetrics } from '@/types';

const SCREEN_WIDTH = Dimensions.get('window').width;

// Função de formatação de moeda
const formatCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

// Meses para seleção
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export default function ConsolidatedDashboardScreen() {
  const colors = useColors();
  const [units, setUnits] = useState<BarbershopUnit[]>([]);
  const [metrics, setMetrics] = useState<UnitMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [consolidated, setConsolidated] = useState<{
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    totalAppointments: number;
    totalNewClients: number;
    averageTicket: number;
    unitBreakdown: { unitId: string; unitName: string; revenue: number; profit: number }[];
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [loadedUnits, loadedMetrics, loadedConsolidated] = await Promise.all([
        getUnits(),
        getUnitMetrics(),
        getConsolidatedMetrics(selectedPeriod),
      ]);
      setUnits(loadedUnits);
      setMetrics(loadedMetrics);
      setConsolidated(loadedConsolidated);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleSelectUnit = async (unitId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setCurrentUnitId(unitId);
    router.replace('/(tabs)' as any);
  };

  const handlePreviousMonth = () => {
    const [year, month] = selectedPeriod.split('-').map(Number);
    const newDate = new Date(year, month - 2, 1);
    setSelectedPeriod(
      `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    );
  };

  const handleNextMonth = () => {
    const [year, month] = selectedPeriod.split('-').map(Number);
    const newDate = new Date(year, month, 1);
    const now = new Date();
    if (newDate <= now) {
      setSelectedPeriod(
        `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
      );
    }
  };

  const getMonthName = (period: string) => {
    const [year, month] = period.split('-').map(Number);
    return `${MONTHS[month - 1]} ${year}`;
  };

  const getUnitMetricsForPeriod = (unitId: string): UnitMetrics | undefined => {
    return metrics.find((m) => m.unitId === unitId && m.period === selectedPeriod);
  };

  // Calcular percentual de cada unidade
  const getUnitPercentage = (revenue: number): number => {
    if (!consolidated || consolidated.totalRevenue === 0) return 0;
    return (revenue / consolidated.totalRevenue) * 100;
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Dashboard',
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
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Carregando dados...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Visão Consolidada',
          headerShown: true,
        }}
      />
      <ScreenContainer>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Seletor de Período */}
          <View className="flex-row items-center justify-between bg-surface rounded-2xl p-3 mb-4 border border-border">
            <TouchableOpacity
              onPress={handlePreviousMonth}
              className="p-2"
              activeOpacity={0.7}
            >
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
            <Text className="text-foreground font-semibold text-lg">
              {getMonthName(selectedPeriod)}
            </Text>
            <TouchableOpacity
              onPress={handleNextMonth}
              className="p-2"
              activeOpacity={0.7}
            >
              <IconSymbol name="chevron.right" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Cards de Resumo */}
          <View className="flex-row flex-wrap gap-3 mb-4">
            <View className="flex-1 min-w-[45%] bg-primary/10 rounded-2xl p-4 border border-primary/30">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="dollarsign.circle.fill" size={20} color={colors.primary} />
                <Text className="text-muted text-sm ml-2">Receita Total</Text>
              </View>
              <Text className="text-primary text-2xl font-bold">
                {formatCurrency(consolidated?.totalRevenue || 0)}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-success/10 rounded-2xl p-4 border border-success/30">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="chart.bar.fill" size={20} color={colors.success} />
                <Text className="text-muted text-sm ml-2">Lucro Líquido</Text>
              </View>
              <Text className="text-success text-2xl font-bold">
                {formatCurrency(consolidated?.netProfit || 0)}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-warning/10 rounded-2xl p-4 border border-warning/30">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="calendar" size={20} color={colors.warning} />
                <Text className="text-muted text-sm ml-2">Atendimentos</Text>
              </View>
              <Text className="text-warning text-2xl font-bold">
                {consolidated?.totalAppointments || 0}
              </Text>
            </View>

            <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="person.badge.plus" size={20} color={colors.foreground} />
                <Text className="text-muted text-sm ml-2">Novos Clientes</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {consolidated?.totalNewClients || 0}
              </Text>
            </View>
          </View>

          {/* Ticket Médio */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-muted text-sm">Ticket Médio Geral</Text>
                <Text className="text-foreground text-xl font-bold">
                  {formatCurrency(consolidated?.averageTicket || 0)}
                </Text>
              </View>
              <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center">
                <IconSymbol name="chart.pie.fill" size={24} color={colors.primary} />
              </View>
            </View>
          </View>

          {/* Ranking de Unidades */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-foreground font-semibold text-lg mb-4">
              Desempenho por Unidade
            </Text>

            {consolidated?.unitBreakdown && consolidated.unitBreakdown.length > 0 ? (
              <View className="gap-3">
                {consolidated.unitBreakdown.map((item, index) => {
                  const unit = units.find((u) => u.id === item.unitId);
                  const percentage = getUnitPercentage(item.revenue);

                  return (
                    <TouchableOpacity
                      key={item.unitId}
                      onPress={() => handleSelectUnit(item.unitId)}
                      className="bg-background rounded-xl p-3 border border-border"
                      activeOpacity={0.7}
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                          <View
                            className="w-8 h-8 rounded-full items-center justify-center mr-3"
                            style={{
                              backgroundColor:
                                index === 0
                                  ? `${colors.warning}30`
                                  : index === 1
                                  ? `${colors.muted}30`
                                  : `${colors.primary}20`,
                            }}
                          >
                            <Text
                              className="font-bold"
                              style={{
                                color:
                                  index === 0
                                    ? colors.warning
                                    : index === 1
                                    ? colors.muted
                                    : colors.primary,
                              }}
                            >
                              {index + 1}
                            </Text>
                          </View>
                          <View className="flex-1">
                            <Text className="text-foreground font-semibold">
                              {item.unitName}
                            </Text>
                            <Text className="text-muted text-xs">
                              {unit?.city}, {unit?.state}
                            </Text>
                          </View>
                        </View>
                        <IconSymbol name="chevron.right" size={18} color={colors.muted} />
                      </View>

                      {/* Barra de progresso */}
                      <View className="h-2 bg-border rounded-full overflow-hidden mb-2">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </View>

                      <View className="flex-row justify-between">
                        <View>
                          <Text className="text-muted text-xs">Receita</Text>
                          <Text className="text-foreground font-semibold">
                            {formatCurrency(item.revenue)}
                          </Text>
                        </View>
                        <View>
                          <Text className="text-muted text-xs">Lucro</Text>
                          <Text
                            className={`font-semibold ${
                              item.profit >= 0 ? 'text-success' : 'text-error'
                            }`}
                          >
                            {formatCurrency(item.profit)}
                          </Text>
                        </View>
                        <View>
                          <Text className="text-muted text-xs">Participação</Text>
                          <Text className="text-primary font-semibold">
                            {percentage.toFixed(1)}%
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View className="items-center py-6">
                <IconSymbol name="chart.bar.fill" size={40} color={colors.muted} />
                <Text className="text-muted text-center mt-2">
                  Nenhum dado disponível para este período
                </Text>
              </View>
            )}
          </View>

          {/* Comparativo Mensal */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-foreground font-semibold text-lg mb-4">
              Resumo Financeiro
            </Text>

            <View className="gap-3">
              <View className="flex-row items-center justify-between py-2 border-b border-border">
                <View className="flex-row items-center">
                  <View className="w-3 h-3 rounded-full bg-success mr-2" />
                  <Text className="text-foreground">Receitas</Text>
                </View>
                <Text className="text-success font-semibold">
                  {formatCurrency(consolidated?.totalRevenue || 0)}
                </Text>
              </View>

              <View className="flex-row items-center justify-between py-2 border-b border-border">
                <View className="flex-row items-center">
                  <View className="w-3 h-3 rounded-full bg-error mr-2" />
                  <Text className="text-foreground">Despesas</Text>
                </View>
                <Text className="text-error font-semibold">
                  {formatCurrency(consolidated?.totalExpenses || 0)}
                </Text>
              </View>

              <View className="flex-row items-center justify-between py-2">
                <View className="flex-row items-center">
                  <View className="w-3 h-3 rounded-full bg-primary mr-2" />
                  <Text className="text-foreground font-semibold">Lucro Líquido</Text>
                </View>
                <Text
                  className={`font-bold text-lg ${
                    (consolidated?.netProfit || 0) >= 0 ? 'text-success' : 'text-error'
                  }`}
                >
                  {formatCurrency(consolidated?.netProfit || 0)}
                </Text>
              </View>
            </View>
          </View>

          {/* Ações Rápidas */}
          <View className="bg-surface rounded-2xl p-4 border border-border">
            <Text className="text-foreground font-semibold text-lg mb-4">
              Ações Rápidas
            </Text>

            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => router.push('/mais/unidades' as any)}
                className="flex-1 bg-primary/10 rounded-xl p-4 items-center"
                activeOpacity={0.7}
              >
                <IconSymbol name="building.2.fill" size={24} color={colors.primary} />
                <Text className="text-primary font-medium mt-2">Gerenciar Unidades</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/mais/relatorios' as any)}
                className="flex-1 bg-success/10 rounded-xl p-4 items-center"
                activeOpacity={0.7}
              >
                <IconSymbol name="doc.text.fill" size={24} color={colors.success} />
                <Text className="text-success font-medium mt-2">Relatórios</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
