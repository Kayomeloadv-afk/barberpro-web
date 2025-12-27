import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import {
  getUnitGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  calculateGoalProgress,
  getGoalTypeName,
  getGoalTypeIcon,
  getGoalStatusColor,
  getGoalStatusName,
  formatGoalValue,
  getUnitGoalHistory,
} from '@/lib/goals';
import { getUnitById } from '@/lib/units';
import { UnitGoal, GoalProgress, GoalType, BarbershopUnit, GoalHistory } from '@/types';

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

const GOAL_TYPES: { type: GoalType; label: string; icon: any }[] = [
  { type: 'revenue', label: 'Faturamento', icon: 'dollarsign.circle.fill' },
  { type: 'appointments', label: 'Atendimentos', icon: 'calendar' },
  { type: 'new_clients', label: 'Novos Clientes', icon: 'person.badge.plus' },
  { type: 'average_ticket', label: 'Ticket Médio', icon: 'chart.bar.fill' },
];

export default function GoalsScreen() {
  const colors = useColors();
  const { unitId } = useLocalSearchParams<{ unitId: string }>();
  const [unit, setUnit] = useState<BarbershopUnit | null>(null);
  const [goals, setGoals] = useState<UnitGoal[]>([]);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [history, setHistory] = useState<GoalHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Form state para nova meta
  const [newGoalType, setNewGoalType] = useState<GoalType>('revenue');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const loadData = useCallback(async () => {
    if (!unitId) return;
    try {
      const [loadedUnit, loadedGoals, loadedHistory] = await Promise.all([
        getUnitById(unitId),
        getUnitGoals(unitId, selectedPeriod),
        getUnitGoalHistory(unitId),
      ]);
      setUnit(loadedUnit);
      setGoals(loadedGoals);
      setProgress(loadedGoals.map(calculateGoalProgress));
      setHistory(loadedHistory);
    } catch (error) {
      console.error('Erro ao carregar metas:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [unitId, selectedPeriod]);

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

  const handleAddGoal = async () => {
    if (!unitId) return;
    
    const targetValue = parseFloat(newGoalTarget.replace(/\D/g, ''));
    if (isNaN(targetValue) || targetValue <= 0) {
      Alert.alert('Erro', 'Digite um valor válido para a meta');
      return;
    }

    // Verificar se já existe meta deste tipo
    const existingGoal = goals.find((g) => g.type === newGoalType);
    if (existingGoal) {
      Alert.alert('Erro', 'Já existe uma meta deste tipo para este período');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await createGoal({
        unitId,
        type: newGoalType,
        period: selectedPeriod,
        targetValue,
        currentValue: 0,
      });

      setShowAddModal(false);
      setNewGoalTarget('');
      setNewGoalType('revenue');
      loadData();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível criar a meta');
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    Alert.alert(
      'Excluir Meta',
      'Tem certeza que deseja excluir esta meta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await deleteGoal(goalId);
            loadData();
          },
        },
      ]
    );
  };

  const getProgressColor = (percentage: number, isOnTrack: boolean) => {
    if (percentage >= 100) return colors.success;
    if (isOnTrack) return colors.primary;
    return colors.warning;
  };

  const formatInputValue = (text: string, type: GoalType) => {
    const numbers = text.replace(/\D/g, '');
    if (type === 'revenue' || type === 'average_ticket') {
      const value = parseInt(numbers) / 100;
      return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      });
    }
    return numbers;
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Metas',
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
          <Text className="text-muted text-lg">Carregando metas...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: unit?.name || 'Metas',
          headerShown: true,
          headerRight: () => (
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => setShowHistoryModal(true)}
                style={{ marginRight: 16 }}
                activeOpacity={0.7}
              >
                <IconSymbol name="clock.arrow.circlepath" size={22} color={colors.muted} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                style={{ marginRight: 8 }}
                activeOpacity={0.7}
              >
                <IconSymbol name="plus" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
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

          {/* Resumo Geral */}
          {progress.length > 0 && (
            <View className="bg-primary/10 rounded-2xl p-4 mb-4 border border-primary/30">
              <Text className="text-foreground font-semibold text-lg mb-3">
                Resumo do Mês
              </Text>
              <View className="flex-row justify-between">
                <View className="items-center">
                  <Text className="text-3xl font-bold text-primary">
                    {progress.filter((p) => p.status === 'achieved').length}
                  </Text>
                  <Text className="text-muted text-sm">Atingidas</Text>
                </View>
                <View className="items-center">
                  <Text className="text-3xl font-bold text-foreground">
                    {progress.filter((p) => p.status === 'in_progress' && p.isOnTrack).length}
                  </Text>
                  <Text className="text-muted text-sm">No Ritmo</Text>
                </View>
                <View className="items-center">
                  <Text className="text-3xl font-bold text-warning">
                    {progress.filter((p) => p.status === 'in_progress' && !p.isOnTrack).length}
                  </Text>
                  <Text className="text-muted text-sm">Atenção</Text>
                </View>
              </View>
            </View>
          )}

          {/* Lista de Metas */}
          {goals.length === 0 ? (
            <View className="items-center justify-center py-12">
              <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                <IconSymbol name="chart.bar.fill" size={40} color={colors.muted} />
              </View>
              <Text className="text-foreground font-semibold text-lg mb-2">
                Nenhuma Meta Definida
              </Text>
              <Text className="text-muted text-center mb-6 px-4">
                Defina metas mensais para acompanhar o desempenho desta unidade.
              </Text>
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                className="bg-primary px-6 py-3 rounded-full"
                activeOpacity={0.8}
              >
                <Text className="text-white font-semibold">Definir Meta</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="gap-4">
              {progress.map((p) => {
                const goal = goals.find((g) => g.id === p.goalId);
                if (!goal) return null;

                return (
                  <View
                    key={p.goalId}
                    className="bg-surface rounded-2xl p-4 border border-border"
                  >
                    <View className="flex-row items-center justify-between mb-3">
                      <View className="flex-row items-center">
                        <View
                          className="w-10 h-10 rounded-full items-center justify-center mr-3"
                          style={{ backgroundColor: `${colors.primary}20` }}
                        >
                          <IconSymbol
                            name={getGoalTypeIcon(p.type) as any}
                            size={20}
                            color={colors.primary}
                          />
                        </View>
                        <View>
                          <Text className="text-foreground font-semibold">
                            {getGoalTypeName(p.type)}
                          </Text>
                          <Text className="text-muted text-sm">
                            Meta: {formatGoalValue(p.targetValue, p.type)}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleDeleteGoal(p.goalId)}
                        className="p-2"
                        activeOpacity={0.7}
                      >
                        <IconSymbol name="trash" size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>

                    {/* Barra de Progresso */}
                    <View className="mb-3">
                      <View className="flex-row justify-between mb-1">
                        <Text className="text-foreground font-bold text-xl">
                          {formatGoalValue(p.currentValue, p.type)}
                        </Text>
                        <Text
                          className="font-bold text-xl"
                          style={{ color: getProgressColor(p.percentageComplete, p.isOnTrack) }}
                        >
                          {p.percentageComplete.toFixed(1)}%
                        </Text>
                      </View>
                      <View className="h-3 bg-border rounded-full overflow-hidden">
                        <View
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(p.percentageComplete, 100)}%`,
                            backgroundColor: getProgressColor(p.percentageComplete, p.isOnTrack),
                          }}
                        />
                      </View>
                    </View>

                    {/* Detalhes */}
                    <View className="flex-row justify-between pt-3 border-t border-border">
                      <View>
                        <Text className="text-muted text-xs">Faltam</Text>
                        <Text className="text-foreground font-semibold">
                          {formatGoalValue(p.remainingValue, p.type)}
                        </Text>
                      </View>
                      <View>
                        <Text className="text-muted text-xs">Dias Restantes</Text>
                        <Text className="text-foreground font-semibold">
                          {p.daysRemaining}
                        </Text>
                      </View>
                      <View>
                        <Text className="text-muted text-xs">Meta Diária</Text>
                        <Text className="text-foreground font-semibold">
                          {formatGoalValue(p.dailyTarget, p.type)}
                        </Text>
                      </View>
                    </View>

                    {/* Projeção */}
                    <View className="mt-3 p-3 bg-background rounded-xl">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                          <IconSymbol
                            name={p.isOnTrack ? 'checkmark.circle.fill' : 'exclamationmark.triangle.fill'}
                            size={16}
                            color={p.isOnTrack ? colors.success : colors.warning}
                          />
                          <Text className="text-muted text-sm ml-2">
                            {p.isOnTrack ? 'No ritmo para atingir' : 'Abaixo do esperado'}
                          </Text>
                        </View>
                        <Text className="text-muted text-sm">
                          Projeção: {formatGoalValue(p.projectedValue, p.type)}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Modal Adicionar Meta */}
        <Modal
          visible={showAddModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowAddModal(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="bg-background rounded-t-3xl p-6">
              <View className="flex-row items-center justify-between mb-6">
                <Text className="text-foreground font-bold text-xl">Nova Meta</Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)}>
                  <IconSymbol name="xmark" size={24} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <Text className="text-muted text-sm mb-2">Tipo de Meta</Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {GOAL_TYPES.filter(
                  (gt) => !goals.some((g) => g.type === gt.type)
                ).map((gt) => (
                  <TouchableOpacity
                    key={gt.type}
                    onPress={() => setNewGoalType(gt.type)}
                    className={`flex-row items-center px-4 py-2 rounded-full ${
                      newGoalType === gt.type
                        ? 'bg-primary'
                        : 'bg-surface border border-border'
                    }`}
                    activeOpacity={0.7}
                  >
                    <IconSymbol
                      name={gt.icon}
                      size={16}
                      color={newGoalType === gt.type ? '#fff' : colors.muted}
                    />
                    <Text
                      className={`ml-2 font-medium ${
                        newGoalType === gt.type ? 'text-white' : 'text-muted'
                      }`}
                    >
                      {gt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-muted text-sm mb-2">Valor da Meta</Text>
              <TextInput
                value={newGoalTarget}
                onChangeText={(text) => setNewGoalTarget(formatInputValue(text, newGoalType))}
                placeholder={
                  newGoalType === 'revenue' || newGoalType === 'average_ticket'
                    ? 'R$ 0,00'
                    : '0'
                }
                placeholderTextColor={colors.muted}
                className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground text-lg mb-6"
                style={{ color: colors.foreground }}
                keyboardType="numeric"
              />

              <TouchableOpacity
                onPress={handleAddGoal}
                className="bg-primary py-4 rounded-xl items-center"
                activeOpacity={0.8}
              >
                <Text className="text-white font-bold text-lg">Criar Meta</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Modal Histórico */}
        <Modal
          visible={showHistoryModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowHistoryModal(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="bg-background rounded-t-3xl p-6 max-h-[70%]">
              <View className="flex-row items-center justify-between mb-6">
                <Text className="text-foreground font-bold text-xl">Histórico de Metas</Text>
                <TouchableOpacity onPress={() => setShowHistoryModal(false)}>
                  <IconSymbol name="xmark" size={24} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {history.length === 0 ? (
                  <View className="items-center py-8">
                    <Text className="text-muted">Nenhum histórico disponível</Text>
                  </View>
                ) : (
                  <View className="gap-4">
                    {history.map((h) => (
                      <View
                        key={h.period}
                        className="bg-surface rounded-xl p-4 border border-border"
                      >
                        <Text className="text-foreground font-semibold mb-3">
                          {getMonthName(h.period)}
                        </Text>
                        {h.goals.map((g, idx) => (
                          <View
                            key={idx}
                            className="flex-row items-center justify-between py-2 border-b border-border last:border-b-0"
                          >
                            <Text className="text-muted">{getGoalTypeName(g.type)}</Text>
                            <View className="flex-row items-center">
                              <Text className="text-foreground mr-2">
                                {formatGoalValue(g.finalValue, g.type)} / {formatGoalValue(g.targetValue, g.type)}
                              </Text>
                              <View
                                className="px-2 py-1 rounded-full"
                                style={{
                                  backgroundColor:
                                    g.status === 'achieved'
                                      ? `${colors.success}20`
                                      : `${colors.error}20`,
                                }}
                              >
                                <Text
                                  className="text-xs font-medium"
                                  style={{
                                    color:
                                      g.status === 'achieved' ? colors.success : colors.error,
                                  }}
                                >
                                  {g.percentageAchieved.toFixed(0)}%
                                </Text>
                              </View>
                            </View>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </ScreenContainer>
    </>
  );
}
