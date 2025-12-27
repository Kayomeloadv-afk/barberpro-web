import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import {
  getUnits,
  getCurrentUnitId,
  setCurrentUnitId,
  clearCurrentUnit,
  formatUnitAddress,
  getUnitMetrics,
  getUnitQuickStats,
} from '@/lib/units';
import { BarbershopUnit, UnitMetrics } from '@/types';
// Função de formatação de moeda
const formatCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

export default function UnitsListScreen() {
  const colors = useColors();
  const { state } = useData();
  const [units, setUnits] = useState<BarbershopUnit[]>([]);
  const [currentUnitId, setCurrentUnitIdState] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<UnitMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [loadedUnits, loadedCurrentId, loadedMetrics] = await Promise.all([
        getUnits(),
        getCurrentUnitId(),
        getUnitMetrics(),
      ]);
      setUnits(loadedUnits);
      setCurrentUnitIdState(loadedCurrentId);
      setMetrics(loadedMetrics);
    } catch (error) {
      console.error('Erro ao carregar unidades:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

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
    setCurrentUnitIdState(unitId);
    Alert.alert(
      'Unidade Selecionada',
      'A unidade foi selecionada como ativa. Os dados do app agora mostrarão apenas esta unidade.',
      [{ text: 'OK' }]
    );
  };

  const handleViewConsolidated = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await clearCurrentUnit();
    setCurrentUnitIdState(null);
    router.push('/mais/unidades/dashboard' as any);
  };

  const handleAddUnit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/mais/unidades/nova' as any);
  };

  const handleEditUnit = (unitId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/mais/unidades/${unitId}` as any);
  };

  const getUnitMetricsData = (unitId: string): UnitMetrics | undefined => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return metrics.find((m) => m.unitId === unitId && m.period === currentMonth);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return colors.success;
      case 'inactive':
        return colors.error;
      case 'pending':
        return colors.warning;
      default:
        return colors.muted;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativa';
      case 'inactive':
        return 'Inativa';
      case 'pending':
        return 'Pendente';
      default:
        return status;
    }
  };

  // Calcular totais consolidados
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthMetrics = metrics.filter((m) => m.period === currentMonth);
  const totalRevenue = monthMetrics.reduce((sum, m) => sum + m.totalRevenue, 0);
  const totalProfit = monthMetrics.reduce((sum, m) => sum + m.netProfit, 0);
  const totalAppointments = monthMetrics.reduce((sum, m) => sum + m.appointmentsCount, 0);

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Unidades',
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
          <Text className="text-muted text-lg">Carregando unidades...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Minhas Unidades',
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
          headerRight: () => (
            <TouchableOpacity
              onPress={handleAddUnit}
              style={{ marginRight: 8 }}
              activeOpacity={0.7}
            >
              <IconSymbol name="plus" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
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
          {/* Header com totais */}
          {units.length > 1 && (
            <TouchableOpacity
              onPress={handleViewConsolidated}
              className="bg-primary/10 rounded-2xl p-4 mb-4 border border-primary/30"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-full bg-primary/20 items-center justify-center mr-3">
                    <IconSymbol name="chart.pie.fill" size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text className="text-foreground font-bold text-lg">
                      Visão Consolidada
                    </Text>
                    <Text className="text-muted text-sm">
                      {units.length} unidades
                    </Text>
                  </View>
                </View>
                <IconSymbol name="chevron.right" size={20} color={colors.muted} />
              </View>

              <View className="flex-row justify-between">
                <View className="flex-1">
                  <Text className="text-muted text-xs">Receita Total</Text>
                  <Text className="text-primary font-bold">
                    {formatCurrency(totalRevenue)}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-muted text-xs">Lucro Total</Text>
                  <Text className="text-success font-bold">
                    {formatCurrency(totalProfit)}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-muted text-xs">Atendimentos</Text>
                  <Text className="text-foreground font-bold">
                    {totalAppointments}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* Lista de Unidades */}
          {units.length === 0 ? (
            <View className="items-center justify-center py-12">
              <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                <IconSymbol name="building.2.fill" size={40} color={colors.muted} />
              </View>
              <Text className="text-foreground font-semibold text-lg mb-2">
                Nenhuma Unidade Cadastrada
              </Text>
              <Text className="text-muted text-center mb-6 px-4">
                Cadastre sua primeira unidade para começar a gerenciar múltiplas barbearias.
              </Text>
              <TouchableOpacity
                onPress={handleAddUnit}
                className="bg-primary px-6 py-3 rounded-full"
                activeOpacity={0.8}
              >
                <Text className="text-white font-semibold">Adicionar Unidade</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="gap-3">
              <Text className="text-foreground font-semibold text-lg mb-1">
                Suas Unidades
              </Text>

              {units.map((unit) => {
                const unitMetrics = getUnitMetricsData(unit.id);
                const isSelected = currentUnitId === unit.id;

                return (
                  <TouchableOpacity
                    key={unit.id}
                    onPress={() => handleSelectUnit(unit.id)}
                    onLongPress={() => handleEditUnit(unit.id)}
                    className={`bg-surface rounded-2xl p-4 border ${
                      isSelected ? 'border-primary' : 'border-border'
                    }`}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-start justify-between mb-3">
                      <View className="flex-row items-center flex-1">
                        <View
                          className="w-12 h-12 rounded-xl items-center justify-center mr-3"
                          style={{ backgroundColor: `${colors.primary}20` }}
                        >
                          <IconSymbol
                            name="building.fill"
                            size={24}
                            color={colors.primary}
                          />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center">
                            <Text className="text-foreground font-bold text-base mr-2">
                              {unit.name}
                            </Text>
                            {isSelected && (
                              <View className="bg-primary/20 px-2 py-0.5 rounded-full">
                                <Text className="text-primary text-xs font-medium">
                                  Ativa
                                </Text>
                              </View>
                            )}
                          </View>
                          <View className="flex-row items-center mt-1">
                            <View
                              className="w-2 h-2 rounded-full mr-1"
                              style={{ backgroundColor: getStatusColor(unit.status) }}
                            />
                            <Text className="text-muted text-sm">
                              {getStatusLabel(unit.status)}
                            </Text>
                            <Text className="text-muted text-sm mx-1">•</Text>
                            <Text className="text-muted text-sm">
                              {unit.type === 'owned' ? 'Própria' : 'Franquia'}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <View className="w-6" />
                    </View>

                    {/* Endereço */}
                    <View className="flex-row items-center mb-3">
                      <IconSymbol
                        name="location.fill"
                        size={14}
                        color={colors.muted}
                      />
                      <Text className="text-muted text-sm ml-1 flex-1" numberOfLines={1}>
                        {formatUnitAddress(unit)}
                      </Text>
                    </View>

                    {/* Botões de Ação */}
                    <View className="flex-row gap-2 mb-3">
                      <TouchableOpacity
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          router.push(`/mais/unidades/metas?unitId=${unit.id}` as any);
                        }}
                        className="flex-1 flex-row items-center justify-center bg-primary/10 py-2 rounded-xl"
                        activeOpacity={0.7}
                      >
                        <IconSymbol name="chart.bar.fill" size={16} color={colors.primary} />
                        <Text className="text-primary font-medium ml-2">Metas</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleEditUnit(unit.id)}
                        className="flex-1 flex-row items-center justify-center bg-surface border border-border py-2 rounded-xl"
                        activeOpacity={0.7}
                      >
                        <IconSymbol name="pencil" size={16} color={colors.muted} />
                        <Text className="text-muted font-medium ml-2">Editar</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Métricas da unidade */}
                    {unitMetrics && (
                      <View className="flex-row justify-between pt-3 border-t border-border">
                        <View>
                          <Text className="text-muted text-xs">Receita</Text>
                          <Text className="text-foreground font-semibold">
                            {formatCurrency(unitMetrics.totalRevenue)}
                          </Text>
                        </View>
                        <View>
                          <Text className="text-muted text-xs">Lucro</Text>
                          <Text
                            className={`font-semibold ${
                              unitMetrics.netProfit >= 0 ? 'text-success' : 'text-error'
                            }`}
                          >
                            {formatCurrency(unitMetrics.netProfit)}
                          </Text>
                        </View>
                        <View>
                          <Text className="text-muted text-xs">Atendimentos</Text>
                          <Text className="text-foreground font-semibold">
                            {unitMetrics.appointmentsCount}
                          </Text>
                        </View>
                        <View>
                          <Text className="text-muted text-xs">Ocupação</Text>
                          <Text className="text-foreground font-semibold">
                            {unitMetrics.occupancyRate.toFixed(0)}%
                          </Text>
                        </View>
                      </View>
                    )}

                    {!unitMetrics && (
                      <View className="pt-3 border-t border-border">
                        <Text className="text-muted text-sm text-center">
                          Sem dados para este mês
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Dica */}
          {units.length > 0 && (
            <View className="mt-6 p-4 bg-primary/5 rounded-xl border border-primary/20">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="lightbulb.fill" size={16} color={colors.primary} />
                <Text className="text-primary font-semibold ml-2">Dica</Text>
              </View>
              <Text className="text-muted text-sm">
                Toque em uma unidade para selecioná-la como ativa. Pressione e segure para editar os detalhes da unidade.
              </Text>
            </View>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
