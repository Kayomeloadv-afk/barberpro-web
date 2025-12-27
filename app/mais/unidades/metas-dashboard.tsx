import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { getConsolidatedGoalsSummary } from '@/lib/goals';
import { ConsolidatedGoalsSummary } from '@/types';

// Meses para seleção
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// Função de formatação de moeda
const formatCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

export default function GoalsDashboardScreen() {
  const colors = useColors();
  const [summary, setSummary] = useState<ConsolidatedGoalsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const loadData = useCallback(async () => {
    try {
      const data = await getConsolidatedGoalsSummary(selectedPeriod);
      setSummary(data);
    } catch (error) {
      console.error('Erro ao carregar resumo de metas:', error);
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
    setSelectedPeriod(
      `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    );
  };

  const getMonthName = (period: string) => {
    const [year, month] = period.split('-').map(Number);
    return `${MONTHS[month - 1]} ${year}`;
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return colors.success;
    if (percentage >= 70) return colors.primary;
    if (percentage >= 50) return colors.warning;
    return colors.error;
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Dashboard de Metas',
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
          <Text className="text-muted text-lg">Carregando...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Dashboard de Metas',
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

          {!summary || summary.unitBreakdown.length === 0 ? (
            <View className="items-center justify-center py-12">
              <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                <IconSymbol name="chart.bar.fill" size={40} color={colors.muted} />
              </View>
              <Text className="text-foreground font-semibold text-lg mb-2">
                Nenhuma Meta Definida
              </Text>
              <Text className="text-muted text-center mb-6 px-4">
                Defina metas para suas unidades para visualizar o dashboard consolidado.
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/mais/unidades' as any)}
                className="bg-primary px-6 py-3 rounded-full"
                activeOpacity={0.8}
              >
                <Text className="text-white font-semibold">Ver Unidades</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Resumo Geral de Faturamento */}
              <View className="bg-primary rounded-2xl p-5 mb-4">
                <Text className="text-white/80 text-sm mb-1">Meta de Faturamento Total</Text>
                <Text className="text-white font-bold text-3xl mb-2">
                  {formatCurrency(summary.totalRevenueCurrent)}
                </Text>
                <Text className="text-white/60 text-sm mb-3">
                  de {formatCurrency(summary.totalRevenueTarget)}
                </Text>
                
                {/* Barra de Progresso */}
                <View className="h-3 bg-white/20 rounded-full overflow-hidden mb-2">
                  <View
                    className="h-full rounded-full bg-white"
                    style={{
                      width: `${Math.min(summary.totalRevenuePercentage, 100)}%`,
                    }}
                  />
                </View>
                <Text className="text-white font-semibold text-right">
                  {summary.totalRevenuePercentage.toFixed(1)}%
                </Text>
              </View>

              {/* Status das Unidades */}
              <View className="flex-row gap-3 mb-4">
                <View className="flex-1 bg-success/10 rounded-xl p-4 border border-success/30">
                  <View className="flex-row items-center mb-2">
                    <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                    <Text className="text-success font-semibold ml-2">Atingidas</Text>
                  </View>
                  <Text className="text-3xl font-bold text-success">
                    {summary.unitsAchieved}
                  </Text>
                </View>
                <View className="flex-1 bg-primary/10 rounded-xl p-4 border border-primary/30">
                  <View className="flex-row items-center mb-2">
                    <IconSymbol name="arrow.up.circle.fill" size={20} color={colors.primary} />
                    <Text className="text-primary font-semibold ml-2">No Ritmo</Text>
                  </View>
                  <Text className="text-3xl font-bold text-primary">
                    {summary.unitsOnTrack}
                  </Text>
                </View>
                <View className="flex-1 bg-warning/10 rounded-xl p-4 border border-warning/30">
                  <View className="flex-row items-center mb-2">
                    <IconSymbol name="exclamationmark.triangle.fill" size={20} color={colors.warning} />
                    <Text className="text-warning font-semibold ml-2">Atenção</Text>
                  </View>
                  <Text className="text-3xl font-bold text-warning">
                    {summary.unitsBehind}
                  </Text>
                </View>
              </View>

              {/* Ranking de Unidades */}
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-foreground font-semibold text-lg mb-4">
                  Ranking de Unidades
                </Text>
                <View className="gap-3">
                  {summary.unitBreakdown.map((unit, index) => (
                    <TouchableOpacity
                      key={unit.unitId}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        router.push(`/mais/unidades/metas?unitId=${unit.unitId}` as any);
                      }}
                      className="flex-row items-center bg-background rounded-xl p-3"
                      activeOpacity={0.7}
                    >
                      {/* Posição */}
                      <View
                        className="w-8 h-8 rounded-full items-center justify-center mr-3"
                        style={{
                          backgroundColor:
                            index === 0
                              ? '#FFD700'
                              : index === 1
                              ? '#C0C0C0'
                              : index === 2
                              ? '#CD7F32'
                              : colors.border,
                        }}
                      >
                        <Text
                          className="font-bold"
                          style={{
                            color: index < 3 ? '#000' : colors.muted,
                          }}
                        >
                          {index + 1}
                        </Text>
                      </View>

                      {/* Info da Unidade */}
                      <View className="flex-1">
                        <Text className="text-foreground font-semibold">
                          {unit.unitName}
                        </Text>
                        <View className="flex-row items-center mt-1">
                          <Text className="text-muted text-sm">
                            {formatCurrency(unit.revenueCurrent)} / {formatCurrency(unit.revenueTarget)}
                          </Text>
                        </View>
                        {/* Mini Barra de Progresso */}
                        <View className="h-2 bg-border rounded-full overflow-hidden mt-2">
                          <View
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(unit.revenuePercentage, 100)}%`,
                              backgroundColor: getProgressColor(unit.revenuePercentage),
                            }}
                          />
                        </View>
                      </View>

                      {/* Percentual */}
                      <View className="items-end ml-3">
                        <Text
                          className="font-bold text-lg"
                          style={{ color: getProgressColor(unit.revenuePercentage) }}
                        >
                          {unit.revenuePercentage.toFixed(0)}%
                        </Text>
                        <View className="flex-row items-center">
                          <IconSymbol
                            name={unit.isOnTrack ? 'checkmark.circle.fill' : 'exclamationmark.triangle.fill'}
                            size={12}
                            color={unit.isOnTrack ? colors.success : colors.warning}
                          />
                          <Text
                            className="text-xs ml-1"
                            style={{ color: unit.isOnTrack ? colors.success : colors.warning }}
                          >
                            {unit.isOnTrack ? 'No ritmo' : 'Atenção'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Meta de Atendimentos (se houver) */}
              {summary.totalAppointmentsTarget > 0 && (
                <View className="bg-surface rounded-2xl p-4 mt-4 border border-border">
                  <View className="flex-row items-center justify-between mb-3">
                    <View className="flex-row items-center">
                      <IconSymbol name="calendar" size={20} color={colors.primary} />
                      <Text className="text-foreground font-semibold ml-2">
                        Meta de Atendimentos
                      </Text>
                    </View>
                    <Text
                      className="font-bold"
                      style={{ color: getProgressColor(summary.totalAppointmentsPercentage) }}
                    >
                      {summary.totalAppointmentsPercentage.toFixed(0)}%
                    </Text>
                  </View>
                  <View className="flex-row justify-between mb-2">
                    <Text className="text-foreground font-bold text-xl">
                      {summary.totalAppointmentsCurrent}
                    </Text>
                    <Text className="text-muted">
                      de {summary.totalAppointmentsTarget}
                    </Text>
                  </View>
                  <View className="h-2 bg-border rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(summary.totalAppointmentsPercentage, 100)}%`,
                        backgroundColor: getProgressColor(summary.totalAppointmentsPercentage),
                      }}
                    />
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
