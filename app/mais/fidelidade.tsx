import { ScrollView, Text, View, TouchableOpacity, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useMemo } from "react";
import { Stack, useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId, formatCurrency } from "@/lib/data-context";
import {
  LOYALTY_TIERS,
  getClientTier,
  getTotalPointsEarned,
  getPointsBalance,
  getPointsToNextTier,
  formatPoints,
  DEFAULT_REWARDS,
} from "@/lib/loyalty";
import { LoyaltyReward } from "@/types";

export default function FidelidadeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [showRewardModal, setShowRewardModal] = useState(false);
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(null);
  const [rewardName, setRewardName] = useState('');
  const [rewardDescription, setRewardDescription] = useState('');
  const [rewardPoints, setRewardPoints] = useState('');
  const [rewardType, setRewardType] = useState<'discount' | 'free_service' | 'gift'>('discount');
  const [discountValue, setDiscountValue] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');

  // Stats
  const stats = useMemo(() => {
    const totalClients = state.clients.length;
    const clientsWithPoints = state.clients.filter((c) => {
      const balance = getPointsBalance(state.pointsTransactions, c.id);
      return balance > 0;
    }).length;

    const totalPointsIssued = state.pointsTransactions
      .filter((t) => t.type === 'earned' || t.type === 'bonus')
      .reduce((sum, t) => sum + t.points, 0);

    const totalPointsRedeemed = state.pointsTransactions
      .filter((t) => t.type === 'redeemed')
      .reduce((sum, t) => sum + Math.abs(t.points), 0);

    const activeRedemptions = state.rewardRedemptions.filter(
      (r) => r.status === 'pending'
    ).length;

    return {
      totalClients,
      clientsWithPoints,
      totalPointsIssued,
      totalPointsRedeemed,
      activeRedemptions,
    };
  }, [state.clients, state.pointsTransactions, state.rewardRedemptions]);

  // Clients by tier
  const clientsByTier = useMemo(() => {
    const tiers: Record<string, number> = {
      bronze: 0,
      silver: 0,
      gold: 0,
      diamond: 0,
    };

    state.clients.forEach((client) => {
      const totalEarned = getTotalPointsEarned(state.pointsTransactions, client.id);
      const tier = getClientTier(totalEarned);
      tiers[tier.tier]++;
    });

    return tiers;
  }, [state.clients, state.pointsTransactions]);

  const openNewRewardModal = () => {
    setEditingReward(null);
    setRewardName('');
    setRewardDescription('');
    setRewardPoints('');
    setRewardType('discount');
    setDiscountValue('');
    setDiscountType('fixed');
    setShowRewardModal(true);
  };

  const openEditRewardModal = (reward: LoyaltyReward) => {
    setEditingReward(reward);
    setRewardName(reward.name);
    setRewardDescription(reward.description);
    setRewardPoints(reward.pointsCost.toString());
    setRewardType(reward.type);
    setDiscountValue(reward.discountValue?.toString() || '');
    setDiscountType(reward.discountType || 'fixed');
    setShowRewardModal(true);
  };

  const handleSaveReward = () => {
    if (!rewardName.trim()) {
      Alert.alert('Erro', 'Digite o nome da recompensa');
      return;
    }
    if (!rewardPoints || parseInt(rewardPoints) <= 0) {
      Alert.alert('Erro', 'Digite um valor válido de pontos');
      return;
    }
    if (rewardType === 'discount' && (!discountValue || parseFloat(discountValue) <= 0)) {
      Alert.alert('Erro', 'Digite um valor válido de desconto');
      return;
    }

    const rewardData: LoyaltyReward = {
      id: editingReward?.id || generateId(),
      name: rewardName.trim(),
      description: rewardDescription.trim(),
      pointsCost: parseInt(rewardPoints),
      type: rewardType,
      discountValue: rewardType === 'discount' ? parseFloat(discountValue) : undefined,
      discountType: rewardType === 'discount' ? discountType : undefined,
      isActive: true,
    };

    if (editingReward) {
      dispatch({ type: 'UPDATE_LOYALTY_REWARD', payload: rewardData });
    } else {
      dispatch({ type: 'ADD_LOYALTY_REWARD', payload: rewardData });
    }

    setShowRewardModal(false);
  };

  const handleDeleteReward = (reward: LoyaltyReward) => {
    Alert.alert('Excluir Recompensa', `Deseja excluir "${reward.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_LOYALTY_REWARD', payload: reward.id }),
      },
    ]);
  };

  const handleToggleReward = (reward: LoyaltyReward) => {
    dispatch({
      type: 'UPDATE_LOYALTY_REWARD',
      payload: { ...reward, isActive: !reward.isActive },
    });
  };

  const handleAddDefaultRewards = () => {
    Alert.alert(
      'Adicionar Recompensas Padrão',
      'Deseja adicionar as recompensas sugeridas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Adicionar',
          onPress: () => {
            DEFAULT_REWARDS.forEach((reward) => {
              const newReward: LoyaltyReward = {
                id: generateId(),
                ...reward,
                isActive: true,
              };
              dispatch({ type: 'ADD_LOYALTY_REWARD', payload: newReward });
            });
            Alert.alert('Sucesso', 'Recompensas adicionadas!');
          },
        },
      ]
    );
  };

  const handleToggleLoyalty = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        ...state.settings,
        loyaltyEnabled: !state.settings.loyaltyEnabled,
      },
    });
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
          title: 'Programa de Fidelidade',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Toggle */}
          <View className="bg-surface rounded-2xl p-4 border border-border my-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-4">
                <Text className="text-foreground font-semibold text-lg">
                  Programa Ativo
                </Text>
                <Text className="text-muted text-sm">
                  {state.settings.loyaltyEnabled
                    ? 'Clientes acumulam pontos a cada atendimento'
                    : 'Programa de fidelidade desativado'}
                </Text>
              </View>
              <TouchableOpacity
                className={`w-14 h-8 rounded-full justify-center ${
                  state.settings.loyaltyEnabled ? 'bg-primary' : 'bg-muted/30'
                }`}
                onPress={handleToggleLoyalty}
              >
                <View
                  className={`w-6 h-6 rounded-full bg-background mx-1 ${
                    state.settings.loyaltyEnabled ? 'self-end' : 'self-start'
                  }`}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats */}
          <View className="mb-4">
            <Text className="text-lg font-semibold text-foreground mb-3">Resumo</Text>
            <View className="flex-row flex-wrap gap-3">
              <View className="flex-1 min-w-[45%] bg-primary/10 rounded-2xl p-4 border border-primary/30">
                <Text className="text-muted text-sm">Pontos Emitidos</Text>
                <Text className="text-primary text-xl font-bold">
                  {formatPoints(stats.totalPointsIssued)}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-success/10 rounded-2xl p-4 border border-success/30">
                <Text className="text-muted text-sm">Pontos Resgatados</Text>
                <Text className="text-success text-xl font-bold">
                  {formatPoints(stats.totalPointsRedeemed)}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm">Clientes com Pontos</Text>
                <Text className="text-foreground text-xl font-bold">
                  {stats.clientsWithPoints}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm">Resgates Pendentes</Text>
                <Text className="text-foreground text-xl font-bold">
                  {stats.activeRedemptions}
                </Text>
              </View>
            </View>
          </View>

          {/* Tiers */}
          <View className="mb-4">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Níveis de Fidelidade
            </Text>
            <View className="bg-surface rounded-2xl border border-border overflow-hidden">
              {LOYALTY_TIERS.map((tier, index) => (
                <View
                  key={tier.tier}
                  className={`flex-row items-center p-4 ${
                    index < LOYALTY_TIERS.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: tier.color + '30' }}
                  >
                    <IconSymbol name="star.fill" size={20} color={tier.color} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-semibold">{tier.name}</Text>
                    <Text className="text-muted text-sm">
                      {tier.minPoints > 0
                        ? `A partir de ${formatPoints(tier.minPoints)} pontos`
                        : 'Nível inicial'}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground font-bold">
                      {clientsByTier[tier.tier]}
                    </Text>
                    <Text className="text-muted text-xs">clientes</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Rewards */}
          <View className="mb-4">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-semibold text-foreground">Recompensas</Text>
              {state.loyaltyRewards.length === 0 && (
                <TouchableOpacity onPress={handleAddDefaultRewards}>
                  <Text className="text-primary text-sm">Adicionar sugeridas</Text>
                </TouchableOpacity>
              )}
            </View>

            {state.loyaltyRewards.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 border border-border items-center">
                <IconSymbol name="gift.fill" size={32} color={colors.muted} />
                <Text className="text-muted mt-2 text-center">
                  Nenhuma recompensa cadastrada
                </Text>
                <TouchableOpacity
                  className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
                  onPress={openNewRewardModal}
                >
                  <Text className="text-background font-medium">Criar Recompensa</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-3">
                {state.loyaltyRewards.map((reward) => (
                  <TouchableOpacity
                    key={reward.id}
                    className={`bg-surface rounded-2xl p-4 border ${
                      reward.isActive ? 'border-border' : 'border-border opacity-50'
                    }`}
                    onPress={() => openEditRewardModal(reward)}
                  >
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 mr-3">
                        <Text className="text-foreground font-semibold">{reward.name}</Text>
                        <Text className="text-muted text-sm mt-1">{reward.description}</Text>
                        <View className="flex-row items-center mt-2">
                          <IconSymbol name="star.fill" size={14} color={colors.warning} />
                          <Text className="text-warning font-bold ml-1">
                            {reward.pointsCost} pontos
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-2">
                        <TouchableOpacity
                          onPress={() => handleToggleReward(reward)}
                          className="p-2"
                        >
                          <IconSymbol
                            name={reward.isActive ? 'checkmark.circle.fill' : 'circle'}
                            size={24}
                            color={reward.isActive ? colors.success : colors.muted}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteReward(reward)}
                          className="p-2"
                        >
                          <IconSymbol name="trash.fill" size={20} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Configuration */}
          <View className="mb-8">
            <Text className="text-lg font-semibold text-foreground mb-3">Configuração</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center justify-between py-2">
                <Text className="text-foreground">Pontos por R$1 gasto</Text>
                <Text className="text-primary font-bold">
                  {state.settings.pointsPerReal || 1} ponto(s)
                </Text>
              </View>
              <Text className="text-muted text-xs mt-2">
                Os multiplicadores de nível são aplicados automaticamente
              </Text>
            </View>
          </View>

          {/* FAB */}
          {state.loyaltyRewards.length > 0 && (
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={openNewRewardModal}
            >
              <Text className="text-background font-semibold text-lg">Nova Recompensa</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {/* Modal */}
        <Modal visible={showRewardModal} animationType="slide" transparent>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 justify-end bg-black/50"
          >
            <View className="bg-background rounded-t-3xl p-6 max-h-[90%]">
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View className="flex-row justify-between items-center mb-6">
                  <Text className="text-foreground text-xl font-bold">
                    {editingReward ? 'Editar Recompensa' : 'Nova Recompensa'}
                  </Text>
                  <TouchableOpacity onPress={() => setShowRewardModal(false)}>
                    <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                  </TouchableOpacity>
                </View>

                <View className="mb-4">
                  <Text className="text-foreground font-medium mb-2">Nome *</Text>
                  <TextInput
                    className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                    placeholder="Ex: Desconto de R$10"
                    placeholderTextColor={colors.muted}
                    value={rewardName}
                    onChangeText={setRewardName}
                  />
                </View>

                <View className="mb-4">
                  <Text className="text-foreground font-medium mb-2">Descrição</Text>
                  <TextInput
                    className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                    placeholder="Descrição da recompensa"
                    placeholderTextColor={colors.muted}
                    value={rewardDescription}
                    onChangeText={setRewardDescription}
                    multiline
                  />
                </View>

                <View className="mb-4">
                  <Text className="text-foreground font-medium mb-2">Pontos Necessários *</Text>
                  <TextInput
                    className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                    placeholder="100"
                    placeholderTextColor={colors.muted}
                    value={rewardPoints}
                    onChangeText={setRewardPoints}
                    keyboardType="numeric"
                  />
                </View>

                <View className="mb-4">
                  <Text className="text-foreground font-medium mb-2">Tipo de Recompensa</Text>
                  <View className="flex-row gap-2">
                    {[
                      { value: 'discount', label: 'Desconto' },
                      { value: 'free_service', label: 'Serviço Grátis' },
                      { value: 'gift', label: 'Brinde' },
                    ].map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        className={`flex-1 py-3 rounded-xl border ${
                          rewardType === option.value
                            ? 'bg-primary/10 border-primary'
                            : 'bg-surface border-border'
                        }`}
                        onPress={() => setRewardType(option.value as any)}
                      >
                        <Text
                          className={`text-center font-medium ${
                            rewardType === option.value ? 'text-primary' : 'text-foreground'
                          }`}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {rewardType === 'discount' && (
                  <>
                    <View className="mb-4">
                      <Text className="text-foreground font-medium mb-2">Valor do Desconto *</Text>
                      <TextInput
                        className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                        placeholder="10"
                        placeholderTextColor={colors.muted}
                        value={discountValue}
                        onChangeText={setDiscountValue}
                        keyboardType="numeric"
                      />
                    </View>

                    <View className="mb-6">
                      <Text className="text-foreground font-medium mb-2">Tipo de Desconto</Text>
                      <View className="flex-row gap-2">
                        <TouchableOpacity
                          className={`flex-1 py-3 rounded-xl border ${
                            discountType === 'fixed'
                              ? 'bg-primary/10 border-primary'
                              : 'bg-surface border-border'
                          }`}
                          onPress={() => setDiscountType('fixed')}
                        >
                          <Text
                            className={`text-center font-medium ${
                              discountType === 'fixed' ? 'text-primary' : 'text-foreground'
                            }`}
                          >
                            R$ (Fixo)
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          className={`flex-1 py-3 rounded-xl border ${
                            discountType === 'percentage'
                              ? 'bg-primary/10 border-primary'
                              : 'bg-surface border-border'
                          }`}
                          onPress={() => setDiscountType('percentage')}
                        >
                          <Text
                            className={`text-center font-medium ${
                              discountType === 'percentage' ? 'text-primary' : 'text-foreground'
                            }`}
                          >
                            % (Percentual)
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </>
                )}

                <TouchableOpacity
                  className="bg-primary rounded-xl py-4 items-center active:opacity-80 mb-6"
                  onPress={handleSaveReward}
                >
                  <Text className="text-background font-semibold text-lg">
                    {editingReward ? 'Salvar' : 'Criar Recompensa'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </ScreenContainer>
    </>
  );
}
