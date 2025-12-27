import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import * as Clipboard from 'expo-clipboard';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import { formatDateBR } from '@/lib/date-utils';
import {
  formatReferralCode,
  generateShareMessage,
  getReferralStats,
} from '@/lib/referral';

export default function IndicacoesScreen() {
  const colors = useColors();
  const { state } = useData();

  // Get all clients with referral codes for admin view
  const clientsWithReferrals = useMemo(() => {
    return state.clients.filter((c) => c.referralCode);
  }, [state.clients]);

  // Get referral statistics
  const overallStats = useMemo(() => {
    const totalReferrals = state.referrals.length;
    const completedReferrals = state.referrals.filter((r) => r.status === 'completed').length;
    const pendingReferrals = state.referrals.filter((r) => r.status === 'pending').length;
    const totalPointsAwarded = state.pointsTransactions
      .filter((t) => t.type === 'referral')
      .reduce((sum, t) => sum + t.points, 0);

    return {
      totalReferrals,
      completedReferrals,
      pendingReferrals,
      totalPointsAwarded,
    };
  }, [state.referrals, state.pointsTransactions]);

  // Get recent referrals
  const recentReferrals = useMemo(() => {
    return state.referrals
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((referral) => {
        const referrer = state.clients.find((c) => c.id === referral.referrerId);
        const referred = state.clients.find((c) => c.id === referral.referredId);
        return { ...referral, referrer, referred };
      });
  }, [state.referrals, state.clients]);

  // Top referrers
  const topReferrers = useMemo(() => {
    const referrerCounts: Record<string, number> = {};
    state.referrals
      .filter((r) => r.status === 'completed')
      .forEach((r) => {
        referrerCounts[r.referrerId] = (referrerCounts[r.referrerId] || 0) + 1;
      });

    return Object.entries(referrerCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([clientId, count]) => {
        const client = state.clients.find((c) => c.id === clientId);
        const stats = getReferralStats(state.referrals, state.pointsTransactions, clientId);
        return { client, count, stats };
      })
      .filter((item) => item.client);
  }, [state.referrals, state.clients, state.pointsTransactions]);

  const handleCopyCode = async (code: string) => {
    try {
      await Clipboard.setStringAsync(code);
      Alert.alert('Copiado!', 'Código copiado para a área de transferência.');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível copiar o código.');
    }
  };

  const handleShare = async (clientName: string, code: string) => {
    const message = generateShareMessage(
      state.settings.barbershopName,
      code,
      state.settings.referredBonusPoints || 50
    );

    try {
      if (Platform.OS === 'web') {
        await Clipboard.setStringAsync(message);
        Alert.alert('Copiado!', 'Mensagem de indicação copiada para a área de transferência.');
      } else {
        await Share.share({ message });
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return { bg: '#D1FAE5', text: '#065F46', label: 'Concluída' };
      case 'pending':
        return { bg: '#FEF3C7', text: '#92400E', label: 'Pendente' };
      case 'expired':
        return { bg: '#FEE2E2', text: '#991B1B', label: 'Expirada' };
      default:
        return { bg: '#E5E7EB', text: '#374151', label: status };
    }
  };

  if (!state.settings.referralEnabled) {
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
            title: 'Indicações',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center p-6">
          <IconSymbol name="person.2.fill" size={64} color={colors.muted} />
          <Text className="text-foreground text-xl font-bold mt-4 text-center">
            Programa de Indicações Desativado
          </Text>
          <Text className="text-muted text-center mt-2">
            Ative o programa de indicações nas configurações para permitir que clientes indiquem
            amigos e ganhem pontos de bônus.
          </Text>
        </ScreenContainer>
      </>
    );
  }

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
          title: 'Indicações',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Header Info */}
          <View className="px-4 py-4 bg-primary/10 border-b border-primary/20">
            <View className="flex-row items-center mb-2">
              <IconSymbol name="person.2.fill" size={24} color={colors.primary} />
              <Text className="text-foreground text-lg font-bold ml-2">
                Programa de Indicações
              </Text>
            </View>
            <Text className="text-muted text-sm">
              Clientes ganham{' '}
              <Text className="text-primary font-bold">
                {state.settings.referralBonusPoints || 100} pontos
              </Text>{' '}
              por cada indicação bem-sucedida. Indicados ganham{' '}
              <Text className="text-primary font-bold">
                {state.settings.referredBonusPoints || 50} pontos
              </Text>{' '}
              de bônus de boas-vindas.
            </Text>
          </View>

          {/* Statistics */}
          <View className="px-4 py-4">
            <Text className="text-lg font-semibold text-foreground mb-3">Estatísticas Gerais</Text>
            <View className="flex-row flex-wrap gap-3">
              <View className="flex-1 min-w-[45%] bg-primary/10 rounded-2xl p-4 border border-primary/30">
                <Text className="text-muted text-sm">Total de Indicações</Text>
                <Text className="text-primary text-2xl font-bold">
                  {overallStats.totalReferrals}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-success/10 rounded-2xl p-4 border border-success/30">
                <Text className="text-muted text-sm">Concluídas</Text>
                <Text className="text-success text-2xl font-bold">
                  {overallStats.completedReferrals}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-warning/10 rounded-2xl p-4 border border-warning/30">
                <Text className="text-muted text-sm">Pendentes</Text>
                <Text className="text-warning text-2xl font-bold">
                  {overallStats.pendingReferrals}
                </Text>
              </View>
              <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm">Pontos Distribuídos</Text>
                <Text className="text-foreground text-2xl font-bold">
                  {overallStats.totalPointsAwarded}
                </Text>
              </View>
            </View>
          </View>

          {/* Top Referrers */}
          {topReferrers.length > 0 && (
            <View className="px-4 pb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Top Indicadores
              </Text>
              <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                {topReferrers.map((item, index) => (
                  <View
                    key={item.client!.id}
                    className={`flex-row items-center p-4 ${
                      index < topReferrers.length - 1 ? 'border-b border-border' : ''
                    }`}
                  >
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
                            : colors.muted + '30',
                      }}
                    >
                      <Text
                        className="font-bold"
                        style={{
                          color: index < 3 ? '#000' : colors.foreground,
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{item.client!.name}</Text>
                      <Text className="text-muted text-sm">
                        {item.stats.totalPointsEarned} pontos ganhos
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-primary font-bold text-lg">{item.count}</Text>
                      <Text className="text-muted text-xs">indicações</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Clients with Referral Codes */}
          <View className="px-4 pb-4">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Códigos de Indicação ({clientsWithReferrals.length})
            </Text>
            {clientsWithReferrals.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 border border-border items-center">
                <IconSymbol name="person.fill.questionmark" size={32} color={colors.muted} />
                <Text className="text-muted mt-2 text-center">
                  Nenhum cliente possui código de indicação ainda.
                </Text>
                <Text className="text-muted text-sm mt-1 text-center">
                  Códigos são gerados automaticamente no perfil do cliente.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {clientsWithReferrals.slice(0, 10).map((client) => {
                  const stats = getReferralStats(
                    state.referrals,
                    state.pointsTransactions,
                    client.id
                  );
                  return (
                    <View
                      key={client.id}
                      className="bg-surface rounded-2xl p-4 border border-border"
                    >
                      <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-1">
                          <Text className="text-foreground font-semibold">{client.name}</Text>
                          <Text className="text-muted text-sm">{client.phone}</Text>
                        </View>
                        <View className="items-end">
                          <Text className="text-success font-bold">
                            {stats.successfulReferrals} ✓
                          </Text>
                          {stats.pendingReferrals > 0 && (
                            <Text className="text-warning text-sm">
                              {stats.pendingReferrals} pendente
                            </Text>
                          )}
                        </View>
                      </View>

                      <View className="flex-row items-center bg-background rounded-xl p-3 border border-border">
                        <View className="flex-1">
                          <Text className="text-muted text-xs">Código de Indicação</Text>
                          <Text className="text-foreground font-mono text-lg font-bold">
                            {formatReferralCode(client.referralCode!)}
                          </Text>
                        </View>
                        <TouchableOpacity
                          className="p-2 mr-2"
                          onPress={() => handleCopyCode(client.referralCode!)}
                        >
                          <IconSymbol name="doc.on.doc" size={20} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          className="bg-primary p-2 rounded-lg"
                          onPress={() => handleShare(client.name, client.referralCode!)}
                        >
                          <IconSymbol name="square.and.arrow.up" size={20} color={colors.background} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Recent Referrals */}
          {recentReferrals.length > 0 && (
            <View className="px-4 pb-8">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Indicações Recentes
              </Text>
              <View className="gap-3">
                {recentReferrals.map((referral) => {
                  const statusInfo = getStatusColor(referral.status);
                  return (
                    <View
                      key={referral.id}
                      className="bg-surface rounded-2xl p-4 border border-border"
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                          <IconSymbol name="person.fill" size={16} color={colors.primary} />
                          <Text className="text-foreground font-medium ml-2">
                            {referral.referrer?.name || 'Cliente'}
                          </Text>
                        </View>
                        <View
                          className="px-2 py-1 rounded-full"
                          style={{ backgroundColor: statusInfo.bg }}
                        >
                          <Text style={{ color: statusInfo.text, fontSize: 12 }}>
                            {statusInfo.label}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row items-center">
                        <Text className="text-muted text-sm">indicou</Text>
                        <IconSymbol
                          name="chevron.right"
                          size={12}
                          color={colors.muted}
                          style={{ marginHorizontal: 4 }}
                        />
                        <Text className="text-foreground font-medium">
                          {referral.referred?.name || 'Novo cliente'}
                        </Text>
                      </View>
                      <Text className="text-muted text-xs mt-2">
                        {formatDateBR(referral.createdAt)}
                        {referral.completedAt && (
                          <Text>
                            {' '}
                            • Concluída em{' '}
                            {formatDateBR(referral.completedAt)}
                          </Text>
                        )}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
