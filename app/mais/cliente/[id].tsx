import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, FlatList, Image, Modal, Dimensions } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, formatDate, generateId } from "@/lib/data-context";
import { formatDateBR, formatDateTimeBR } from "@/lib/date-utils";
import { AppointmentStatus, PointsTransaction, RewardRedemption, Referral, HaircutPhoto } from "@/types";
import {
  getClientTier,
  getTotalPointsEarned,
  getPointsBalance,
  getPointsToNextTier,
  formatPoints,
  canRedeemReward,
  getRedemptionExpirationDate,
} from "@/lib/loyalty";
import {
  generateReferralCode,
  formatReferralCode,
  generateShareMessage,
  getReferralStats,
  findClientByReferralCode,
  canUseReferralCode,
} from '@/lib/referral';
import {
  isClientBirthdayMonth,
  isClientBirthdayToday,
  canReceiveBirthdayBonus,
  getClientAge,
  formatBirthday,
  getDaysUntilBirthday,
} from '@/lib/birthday';
import {
  openWhatsApp,
  generateContactMessage,
} from '@/lib/whatsapp';
import {
  extractInstagramUsername,
  getInstagramProfileUrl,
  generateMockAnalysis,
  formatAnalysisForDisplay,
  isAnalysisOutdated,
} from '@/lib/instagram-analysis';
import { Share, Platform, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';

const STATUS_COLORS: Record<AppointmentStatus, { bg: string; text: string; label: string }> = {
  scheduled: { bg: '#FEF3C7', text: '#92400E', label: 'Agendado' },
  confirmed: { bg: '#DBEAFE', text: '#1E40AF', label: 'Confirmado' },
  completed: { bg: '#D1FAE5', text: '#065F46', label: 'Concluído' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Cancelado' },
};

export default function ClientePerfilScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useData();

  const client = useMemo(() => {
    return state.clients.find((c) => c.id === id);
  }, [state.clients, id]);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(client?.name || '');
  const [editPhone, setEditPhone] = useState(client?.phone || '');
  const [editEmail, setEditEmail] = useState(client?.email || '');
  const [editBirthDate, setEditBirthDate] = useState(client?.birthDate || '');
  const [editNotes, setEditNotes] = useState(client?.notes || '');

  // Get all appointments for this client
  const clientAppointments = useMemo(() => {
    if (!client) return [];
    return state.appointments
      .filter((a) => a.clientId === client.id)
      .sort((a, b) => {
        // Sort by date descending, then by time descending
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.time.localeCompare(a.time);
      });
  }, [state.appointments, client]);

  // Calculate statistics
  const stats = useMemo(() => {
    const completed = clientAppointments.filter((a) => a.status === 'completed');
    const totalSpent = completed.reduce((sum, a) => sum + a.totalPrice, 0);
    const totalVisits = completed.length;
    const cancelled = clientAppointments.filter((a) => a.status === 'cancelled').length;
    const upcoming = clientAppointments.filter(
      (a) => a.status === 'scheduled' || a.status === 'confirmed'
    ).length;

    // Most used services
    const serviceCount: Record<string, number> = {};
    completed.forEach((appointment) => {
      appointment.serviceIds.forEach((serviceId) => {
        serviceCount[serviceId] = (serviceCount[serviceId] || 0) + 1;
      });
    });

    const favoriteServices = Object.entries(serviceCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([serviceId, count]) => {
        const service = state.services.find((s) => s.id === serviceId);
        return { service, count };
      })
      .filter((item) => item.service);

    // Preferred barber
    const barberCount: Record<string, number> = {};
    completed.forEach((appointment) => {
      barberCount[appointment.barberId] = (barberCount[appointment.barberId] || 0) + 1;
    });

    const preferredBarberId = Object.entries(barberCount).sort(([, a], [, b]) => b - a)[0]?.[0];
    const preferredBarber = state.barbers.find((b) => b.id === preferredBarberId);

    // Average ticket
    const averageTicket = totalVisits > 0 ? totalSpent / totalVisits : 0;

    // First and last visit
    const firstVisit = completed.length > 0 ? completed[completed.length - 1].date : null;
    const lastVisit = completed.length > 0 ? completed[0].date : null;

    return {
      totalSpent,
      totalVisits,
      cancelled,
      upcoming,
      averageTicket,
      favoriteServices,
      preferredBarber,
      firstVisit,
      lastVisit,
    };
  }, [clientAppointments, state.services, state.barbers]);

  const handleSave = () => {
    if (!client) return;

    if (!editName.trim()) {
      Alert.alert('Erro', 'O nome do cliente é obrigatório');
      return;
    }

    dispatch({
      type: 'UPDATE_CLIENT',
      payload: {
        ...client,
        name: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim() || undefined,
        birthDate: editBirthDate.trim() || undefined,
        notes: editNotes.trim() || undefined,
      },
    });

    setIsEditing(false);
    Alert.alert('Sucesso', 'Dados do cliente atualizados!');
  };

  const handleDelete = () => {
    Alert.alert(
      'Excluir Cliente',
      'Deseja excluir este cliente? Os agendamentos associados serão mantidos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_CLIENT', payload: id! });
            router.back();
          },
        },
      ]
    );
  };

  const getBarberName = (barberId: string) => {
    const barber = state.barbers.find((b) => b.id === barberId);
    return barber?.name || 'Barbeiro não encontrado';
  };

  const getServiceNames = (serviceIds: string[]) => {
    return serviceIds
      .map((id) => state.services.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  if (!client) {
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
            title: 'Cliente',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Cliente não encontrado</Text>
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
          title: isEditing ? 'Editar Cliente' : 'Perfil do Cliente',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () =>
            !isEditing ? (
              <TouchableOpacity onPress={() => setIsEditing(true)} className="mr-4">
                <IconSymbol name="pencil" size={22} color={colors.primary} />
              </TouchableOpacity>
            ) : null,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {isEditing ? (
            // Edit Form
            <View className="px-4 py-4">
              <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                <Text className="text-muted text-sm mb-2">Nome *</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border mb-4"
                  placeholder="Nome do cliente"
                  placeholderTextColor={colors.muted}
                  value={editName}
                  onChangeText={setEditName}
                />

                <Text className="text-muted text-sm mb-2">Telefone</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border mb-4"
                  placeholder="Telefone"
                  placeholderTextColor={colors.muted}
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                />

                <Text className="text-muted text-sm mb-2">Email</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border mb-4"
                  placeholder="Email"
                  placeholderTextColor={colors.muted}
                  value={editEmail}
                  onChangeText={setEditEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Text className="text-muted text-sm mb-2">Data de Nascimento</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border mb-4"
                  placeholder="AAAA-MM-DD (ex: 1990-05-15)"
                  placeholderTextColor={colors.muted}
                  value={editBirthDate}
                  onChangeText={setEditBirthDate}
                />

                <Text className="text-muted text-sm mb-2">Observações</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Observações sobre o cliente"
                  placeholderTextColor={colors.muted}
                  value={editNotes}
                  onChangeText={setEditNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 bg-muted/20 rounded-xl py-4 items-center"
                  onPress={() => {
                    setIsEditing(false);
                    setEditName(client.name);
                    setEditPhone(client.phone);
                    setEditEmail(client.email || '');
                    setEditBirthDate(client.birthDate || '');
                    setEditNotes(client.notes || '');
                  }}
                >
                  <Text className="text-muted font-semibold">Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 bg-primary rounded-xl py-4 items-center"
                  onPress={handleSave}
                >
                  <Text className="text-background font-semibold">Salvar</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                className="mt-6 bg-error/10 rounded-xl py-4 items-center border border-error/30"
                onPress={handleDelete}
              >
                <Text className="text-error font-semibold">Excluir Cliente</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Profile View
            <>
              {/* Client Info Header */}
              <View className="px-4 py-6 items-center border-b border-border">
                <View
                  className="w-20 h-20 rounded-full items-center justify-center mb-3"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Text className="text-primary text-3xl font-bold">
                    {client.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text className="text-foreground text-2xl font-bold">{client.name}</Text>
                {client.phone && (
                  <View className="flex-row items-center mt-2">
                    <IconSymbol name="phone.fill" size={16} color={colors.muted} />
                    <Text className="text-muted ml-2">{client.phone}</Text>
                  </View>
                )}
                {client.phone && (
                  <View className="flex-row gap-2 mt-3">
                    <TouchableOpacity
                      className="flex-row items-center bg-success/10 px-4 py-2 rounded-full border border-success/30 active:opacity-80"
                      onPress={() => {
                        const message = generateContactMessage(client.name, state.settings.barbershopName);
                        openWhatsApp(client.phone!, message).catch(() => {
                          Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
                        });
                      }}
                    >
                      <Text className="text-success font-medium">WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-row items-center bg-primary/10 px-4 py-2 rounded-full border border-primary/30 active:opacity-80"
                      onPress={() => {
                        Linking.openURL(`tel:${client.phone}`);
                      }}
                    >
                      <Text style={{ color: colors.primary }} className="font-medium">Ligar</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {client.email && (
                  <View className="flex-row items-center mt-1">
                    <IconSymbol name="envelope.fill" size={16} color={colors.muted} />
                    <Text className="text-muted ml-2">{client.email}</Text>
                  </View>
                )}
                {client.birthDate && (
                  <View className="flex-row items-center mt-1">
                    <IconSymbol name="gift.fill" size={16} color={isClientBirthdayMonth(client) ? colors.warning : colors.muted} />
                    <Text className={`ml-2 ${isClientBirthdayMonth(client) ? 'text-warning font-semibold' : 'text-muted'}`}>
                      {formatBirthday(client.birthDate)}
                      {isClientBirthdayToday(client) && ' 🎂 Hoje!'}
                      {isClientBirthdayMonth(client) && !isClientBirthdayToday(client) && ' (Aniversário este mês!)'}
                    </Text>
                  </View>
                )}
                <Text className="text-muted text-sm mt-2">
                  Cliente desde {formatDate(client.createdAt)}
                </Text>
              </View>

              {/* Statistics */}
              <View className="px-4 py-4">
                <Text className="text-lg font-semibold text-foreground mb-3">Resumo</Text>
                <View className="flex-row flex-wrap gap-3">
                  <View className="flex-1 min-w-[45%] bg-primary/10 rounded-2xl p-4 border border-primary/30">
                    <Text className="text-muted text-sm">Total Gasto</Text>
                    <Text className="text-primary text-xl font-bold">
                      {formatCurrency(stats.totalSpent)}
                    </Text>
                  </View>
                  <View className="flex-1 min-w-[45%] bg-success/10 rounded-2xl p-4 border border-success/30">
                    <Text className="text-muted text-sm">Visitas</Text>
                    <Text className="text-success text-xl font-bold">{stats.totalVisits}</Text>
                  </View>
                  <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
                    <Text className="text-muted text-sm">Ticket Médio</Text>
                    <Text className="text-foreground text-xl font-bold">
                      {formatCurrency(stats.averageTicket)}
                    </Text>
                  </View>
                  <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
                    <Text className="text-muted text-sm">Agendados</Text>
                    <Text className="text-foreground text-xl font-bold">{stats.upcoming}</Text>
                  </View>
                </View>
              </View>

              {/* Preferences */}
              {(stats.preferredBarber || stats.favoriteServices.length > 0) && (
                <View className="px-4 pb-4">
                  <Text className="text-lg font-semibold text-foreground mb-3">Preferências</Text>
                  <View className="bg-surface rounded-2xl p-4 border border-border">
                    {stats.preferredBarber && (
                      <View className="flex-row items-center justify-between py-2 border-b border-border">
                        <Text className="text-muted">Barbeiro Preferido</Text>
                        <Text className="text-foreground font-medium">
                          {stats.preferredBarber.name}
                        </Text>
                      </View>
                    )}
                    {stats.favoriteServices.length > 0 && (
                      <View className="py-2">
                        <Text className="text-muted mb-2">Serviços Favoritos</Text>
                        {stats.favoriteServices.map((item, index) => (
                          <View
                            key={item.service!.id}
                            className="flex-row items-center justify-between py-1"
                          >
                            <Text className="text-foreground">{item.service!.name}</Text>
                            <Text className="text-muted text-sm">{item.count}x</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Notes */}
              {client.notes && (
                <View className="px-4 pb-4">
                  <Text className="text-lg font-semibold text-foreground mb-3">Observações</Text>
                  <View className="bg-surface rounded-2xl p-4 border border-border">
                    <Text className="text-foreground">{client.notes}</Text>
                  </View>
                </View>
              )}

              {/* Loyalty Section */}
              {state.settings.loyaltyEnabled && (
                <LoyaltySection
                  clientId={client.id}
                  state={state}
                  dispatch={dispatch}
                  colors={colors}
                />)
              }

              {/* Referral Section */}
              {state.settings.referralEnabled && (
                <ReferralSection
                  client={client}
                  state={state}
                  dispatch={dispatch}
                  colors={colors}
                />)
              }

              {/* Birthday Bonus Section */}
              {state.settings.birthdayBonusEnabled && (
                <BirthdaySection
                  client={client}
                  state={state}
                  colors={colors}
                />)
              }

              {/* Instagram Analysis Section */}
              {client.instagramHandle && (
                <InstagramSection
                  client={client}
                  state={state}
                  dispatch={dispatch}
                  colors={colors}
                />)
              }

              {/* Client Haircut Gallery */}
              <ClientGallerySection
                clientId={client.id}
                state={state}
                colors={colors}
                router={router}
              />

              {/* Appointment History */}
              <View className="px-4 pb-8">
                <Text className="text-lg font-semibold text-foreground mb-3">
                  Histórico de Serviços ({clientAppointments.length})
                </Text>
                {clientAppointments.length === 0 ? (
                  <View className="bg-surface rounded-2xl p-6 border border-border items-center">
                    <IconSymbol name="calendar" size={32} color={colors.muted} />
                    <Text className="text-muted mt-2">Nenhum agendamento encontrado</Text>
                  </View>
                ) : (
                  <View className="gap-3">
                    {clientAppointments.map((appointment) => {
                      const statusInfo = STATUS_COLORS[appointment.status];
                      const review = state.serviceReviews.find(
                        (r: any) => r.appointmentId === appointment.id
                      );
                      return (
                        <TouchableOpacity
                          key={appointment.id}
                          className="bg-surface rounded-2xl p-4 border border-border active:opacity-80"
                          onPress={() => router.push(`/agenda/${appointment.id}` as any)}
                        >
                          <View className="flex-row items-start justify-between mb-2">
                            <View className="flex-1">
                              <Text className="text-foreground font-semibold">
                                {formatDate(appointment.date)} às {appointment.time}
                              </Text>
                              <Text className="text-muted text-sm mt-1">
                                {getBarberName(appointment.barberId)}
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
                          <Text className="text-muted text-sm" numberOfLines={1}>
                            {getServiceNames(appointment.serviceIds)}
                          </Text>
                          <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-border">
                            <Text className="text-muted text-sm">Total</Text>
                            <Text className="text-primary font-bold">
                              {formatCurrency(appointment.totalPrice)}
                            </Text>
                          </View>
                          {/* Review Stars */}
                          {review && (
                            <View className="flex-row items-center mt-2 pt-2 border-t border-border">
                              <Text className="text-muted text-sm mr-2">Avaliação:</Text>
                              <View className="flex-row">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <IconSymbol
                                    key={star}
                                    name={star <= review.rating ? 'star.fill' : 'star'}
                                    size={14}
                                    color={star <= review.rating ? '#FFD700' : colors.muted}
                                  />
                                ))}
                              </View>
                              {review.comment && (
                                <Text className="text-muted text-xs ml-2" numberOfLines={1}>
                                  &quot;{review.comment.substring(0, 30)}&hellip;&quot;
                                </Text>
                              )}
                            </View>
                          )}
                          {appointment.status === 'completed' && !review && (
                            <View className="flex-row items-center mt-2 pt-2 border-t border-border">
                              <IconSymbol name="star" size={14} color={colors.warning} />
                              <Text className="text-warning text-xs ml-1">Aguardando avaliação</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Quick Actions */}
              <View className="px-4 pb-8">
                <TouchableOpacity
                  className="bg-primary rounded-xl py-4 items-center active:opacity-80"
                  onPress={() => router.push('/agenda/novo' as any)}
                >
                  <Text className="text-background font-semibold text-lg">Novo Agendamento</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

// Loyalty Section Component
function LoyaltySection({
  clientId,
  state,
  dispatch,
  colors,
}: {
  clientId: string;
  state: any;
  dispatch: any;
  colors: any;
}) {
  const totalEarned = getTotalPointsEarned(state.pointsTransactions, clientId);
  const balance = getPointsBalance(state.pointsTransactions, clientId);
  const tier = getClientTier(totalEarned);
  const nextTierInfo = getPointsToNextTier(totalEarned);

  // Get client's points transactions
  const clientTransactions = state.pointsTransactions
    .filter((t: PointsTransaction) => t.clientId === clientId)
    .sort((a: PointsTransaction, b: PointsTransaction) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  // Get active redemptions
  const activeRedemptions = state.rewardRedemptions.filter(
    (r: RewardRedemption) => r.clientId === clientId && r.status === 'pending'
  );

  const handleRedeemReward = (rewardId: string) => {
    const reward = state.loyaltyRewards.find((r: any) => r.id === rewardId);
    if (!reward) return;

    const { canRedeem, message } = canRedeemReward(balance, reward.pointsCost);
    if (!canRedeem) {
      Alert.alert('Pontos Insuficientes', message);
      return;
    }

    Alert.alert(
      'Resgatar Recompensa',
      `Deseja resgatar "${reward.name}" por ${reward.pointsCost} pontos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Resgatar',
          onPress: () => {
            // Create points transaction
            const transaction: PointsTransaction = {
              id: generateId(),
              clientId,
              type: 'redeemed',
              points: -reward.pointsCost,
              description: `Resgate - ${reward.name}`,
              rewardId: reward.id,
              createdAt: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_POINTS_TRANSACTION', payload: transaction });

            // Create redemption record
            const redemption: RewardRedemption = {
              id: generateId(),
              clientId,
              rewardId: reward.id,
              pointsUsed: reward.pointsCost,
              status: 'pending',
              expiresAt: getRedemptionExpirationDate(30),
              createdAt: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_REWARD_REDEMPTION', payload: redemption });

            Alert.alert('Sucesso!', `Recompensa "${reward.name}" resgatada! Válida por 30 dias.`);
          },
        },
      ]
    );
  };

  const handleUseRedemption = (redemption: RewardRedemption) => {
    const reward = state.loyaltyRewards.find((r: any) => r.id === redemption.rewardId);
    Alert.alert(
      'Usar Recompensa',
      `Confirmar uso da recompensa "${reward?.name || 'Recompensa'}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Uso',
          onPress: () => {
            dispatch({
              type: 'UPDATE_REWARD_REDEMPTION',
              payload: {
                ...redemption,
                status: 'used',
                usedAt: new Date().toISOString(),
              },
            });
            Alert.alert('Sucesso!', 'Recompensa utilizada!');
          },
        },
      ]
    );
  };

  return (
    <View className="px-4 pb-4">
      <Text className="text-lg font-semibold text-foreground mb-3">Fidelidade</Text>

      {/* Tier Card */}
      <View
        className="rounded-2xl p-4 mb-4 border"
        style={{ backgroundColor: tier.color + '15', borderColor: tier.color + '40' }}
      >
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-3"
              style={{ backgroundColor: tier.color + '30' }}
            >
              <IconSymbol name="star.fill" size={24} color={tier.color} />
            </View>
            <View>
              <Text className="text-foreground font-bold text-lg">{tier.name}</Text>
              <Text className="text-muted text-sm">Nível atual</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-foreground text-2xl font-bold">{formatPoints(balance)}</Text>
            <Text className="text-muted text-sm">pontos</Text>
          </View>
        </View>

        {/* Progress to next tier */}
        {nextTierInfo.nextTier && (
          <View>
            <View className="flex-row justify-between mb-1">
              <Text className="text-muted text-xs">
                Próximo: {nextTierInfo.nextTier.name}
              </Text>
              <Text className="text-muted text-xs">
                Faltam {formatPoints(nextTierInfo.pointsNeeded)} pts
              </Text>
            </View>
            <View className="h-2 bg-background rounded-full overflow-hidden">
              <View
                className="h-full rounded-full"
                style={{
                  width: `${nextTierInfo.progress}%`,
                  backgroundColor: tier.color,
                }}
              />
            </View>
          </View>
        )}
      </View>

      {/* Active Redemptions */}
      {activeRedemptions.length > 0 && (
        <View className="mb-4">
          <Text className="text-foreground font-medium mb-2">Recompensas Disponíveis</Text>
          <View className="gap-2">
            {activeRedemptions.map((redemption: RewardRedemption) => {
              const reward = state.loyaltyRewards.find((r: any) => r.id === redemption.rewardId);
              if (!reward) return null;
              return (
                <TouchableOpacity
                  key={redemption.id}
                  className="bg-success/10 rounded-xl p-3 border border-success/30 flex-row items-center justify-between"
                  onPress={() => handleUseRedemption(redemption)}
                >
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{reward.name}</Text>
                    <Text className="text-muted text-xs">
                      Válido até {formatDateBR(redemption.expiresAt)}
                    </Text>
                  </View>
                  <View className="bg-success px-3 py-1 rounded-full">
                    <Text className="text-background text-sm font-medium">Usar</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Available Rewards */}
      {state.loyaltyRewards.filter((r: any) => r.isActive).length > 0 && (
        <View className="mb-4">
          <Text className="text-foreground font-medium mb-2">Resgatar Pontos</Text>
          <View className="gap-2">
            {state.loyaltyRewards
              .filter((r: any) => r.isActive)
              .map((reward: any) => {
                const { canRedeem } = canRedeemReward(balance, reward.pointsCost);
                return (
                  <TouchableOpacity
                    key={reward.id}
                    className={`bg-surface rounded-xl p-3 border border-border flex-row items-center justify-between ${
                      !canRedeem ? 'opacity-50' : ''
                    }`}
                    onPress={() => handleRedeemReward(reward.id)}
                    disabled={!canRedeem}
                  >
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{reward.name}</Text>
                      <Text className="text-muted text-xs">{reward.description}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <IconSymbol name="star.fill" size={14} color={colors.warning} />
                      <Text className="text-warning font-bold ml-1">{reward.pointsCost}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
          </View>
        </View>
      )}

      {/* Recent Transactions */}
      {clientTransactions.length > 0 && (
        <View>
          <Text className="text-foreground font-medium mb-2">Histórico de Pontos</Text>
          <View className="bg-surface rounded-xl border border-border overflow-hidden">
            {clientTransactions.map((transaction: PointsTransaction, index: number) => (
              <View
                key={transaction.id}
                className={`flex-row items-center justify-between p-3 ${
                  index < clientTransactions.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <View className="flex-1">
                  <Text className="text-foreground text-sm">{transaction.description}</Text>
                  <Text className="text-muted text-xs">
                    {formatDateBR(transaction.createdAt)}
                  </Text>
                </View>
                <Text
                  className={`font-bold ${
                    transaction.points > 0 ? 'text-success' : 'text-error'
                  }`}
                >
                  {transaction.points > 0 ? '+' : ''}{transaction.points}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// Referral Section Component
function ReferralSection({
  client,
  state,
  dispatch,
  colors,
}: {
  client: any;
  state: any;
  dispatch: any;
  colors: any;
}) {
  const [referralCodeInput, setReferralCodeInput] = useState('');

  // Generate referral code if client doesn't have one
  const handleGenerateCode = () => {
    const code = generateReferralCode(client.name);
    dispatch({
      type: 'UPDATE_CLIENT',
      payload: { ...client, referralCode: code },
    });
    Alert.alert('Sucesso!', `Código de indicação gerado: ${formatReferralCode(code)}`);
  };

  // Copy referral code
  const handleCopyCode = async () => {
    if (!client.referralCode) return;
    try {
      await Clipboard.setStringAsync(client.referralCode);
      Alert.alert('Copiado!', 'Código copiado para a área de transferência.');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível copiar o código.');
    }
  };

  // Share referral code
  const handleShare = async () => {
    if (!client.referralCode) return;
    const message = generateShareMessage(
      state.settings.barbershopName,
      client.referralCode,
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

  // Apply referral code
  const handleApplyReferralCode = () => {
    if (!referralCodeInput.trim()) {
      Alert.alert('Erro', 'Digite um código de indicação.');
      return;
    }

    const referrer = findClientByReferralCode(state.clients, referralCodeInput.trim());
    const { canUse, message } = canUseReferralCode(client, referrer);

    if (!canUse) {
      Alert.alert('Erro', message);
      return;
    }

    // Update client with referrer
    dispatch({
      type: 'UPDATE_CLIENT',
      payload: { ...client, referredBy: referrer!.id },
    });

    // Create referral record
    const referral: Referral = {
      id: generateId(),
      referrerId: referrer!.id,
      referredId: client.id,
      status: 'pending',
      referrerBonusAwarded: false,
      referredBonusAwarded: false,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_REFERRAL', payload: referral });

    setReferralCodeInput('');
    Alert.alert(
      'Sucesso!',
      `Você foi indicado por ${referrer!.name}! Complete seu primeiro atendimento para ganhar ${state.settings.referredBonusPoints || 50} pontos de bônus.`
    );
  };

  // Get referral stats
  const stats = getReferralStats(state.referrals, state.pointsTransactions, client.id);

  // Get who referred this client
  const referrer = client.referredBy
    ? state.clients.find((c: any) => c.id === client.referredBy)
    : null;

  // Get clients this client referred
  const referredClients = state.referrals
    .filter((r: Referral) => r.referrerId === client.id)
    .map((r: Referral) => ({
      ...r,
      referred: state.clients.find((c: any) => c.id === r.referredId),
    }));

  return (
    <View className="px-4 pb-4">
      <Text className="text-lg font-semibold text-foreground mb-3">Indicações</Text>

      {/* Referral Code Card */}
      <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
        {client.referralCode ? (
          <>
            <Text className="text-muted text-sm mb-2">Código de Indicação</Text>
            <View className="flex-row items-center bg-background rounded-xl p-3 border border-border mb-3">
              <Text className="flex-1 text-foreground font-mono text-xl font-bold text-center">
                {formatReferralCode(client.referralCode)}
              </Text>
            </View>
            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-muted/20 rounded-xl py-3 flex-row items-center justify-center"
                onPress={handleCopyCode}
              >
                <IconSymbol name="doc.on.doc" size={18} color={colors.foreground} />
                <Text className="text-foreground font-medium ml-2">Copiar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-primary rounded-xl py-3 flex-row items-center justify-center"
                onPress={handleShare}
              >
                <IconSymbol name="square.and.arrow.up" size={18} color={colors.background} />
                <Text className="text-background font-medium ml-2">Compartilhar</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <TouchableOpacity
            className="bg-primary rounded-xl py-4 items-center"
            onPress={handleGenerateCode}
          >
            <Text className="text-background font-semibold">Gerar Código de Indicação</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stats */}
      {client.referralCode && (
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 bg-success/10 rounded-xl p-3 border border-success/30 items-center">
            <Text className="text-success text-2xl font-bold">{stats.successfulReferrals}</Text>
            <Text className="text-muted text-xs">Concluídas</Text>
          </View>
          <View className="flex-1 bg-warning/10 rounded-xl p-3 border border-warning/30 items-center">
            <Text className="text-warning text-2xl font-bold">{stats.pendingReferrals}</Text>
            <Text className="text-muted text-xs">Pendentes</Text>
          </View>
          <View className="flex-1 bg-primary/10 rounded-xl p-3 border border-primary/30 items-center">
            <Text className="text-primary text-2xl font-bold">{stats.totalPointsEarned}</Text>
            <Text className="text-muted text-xs">Pontos</Text>
          </View>
        </View>
      )}

      {/* Apply Referral Code (if not already referred) */}
      {!client.referredBy && (
        <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
          <Text className="text-foreground font-medium mb-2">Foi indicado por alguém?</Text>
          <Text className="text-muted text-sm mb-3">
            Insira o código de indicação para ganhar{' '}
            <Text className="text-primary font-bold">
              {state.settings.referredBonusPoints || 50} pontos
            </Text>{' '}
            de bônus no seu primeiro atendimento!
          </Text>
          <View className="flex-row gap-2">
            <TextInput
              className="flex-1 bg-background rounded-xl px-4 py-3 text-foreground border border-border font-mono"
              placeholder="XXXX-XXXX"
              placeholderTextColor={colors.muted}
              value={referralCodeInput}
              onChangeText={(text) => setReferralCodeInput(text.toUpperCase())}
              autoCapitalize="characters"
              maxLength={9}
            />
            <TouchableOpacity
              className="bg-primary rounded-xl px-4 items-center justify-center"
              onPress={handleApplyReferralCode}
            >
              <Text className="text-background font-semibold">Aplicar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Referred By */}
      {referrer && (
        <View className="bg-success/10 rounded-2xl p-4 border border-success/30 mb-4">
          <View className="flex-row items-center">
            <IconSymbol name="checkmark.circle.fill" size={20} color="#22C55E" />
            <Text className="text-foreground font-medium ml-2">
              Indicado por {referrer.name}
            </Text>
          </View>
        </View>
      )}

      {/* Referred Clients List */}
      {referredClients.length > 0 && (
        <View>
          <Text className="text-foreground font-medium mb-2">
            Pessoas Indicadas ({referredClients.length})
          </Text>
          <View className="bg-surface rounded-xl border border-border overflow-hidden">
            {referredClients.map((item: any, index: number) => (
              <View
                key={item.id}
                className={`flex-row items-center justify-between p-3 ${
                  index < referredClients.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <View className="flex-1">
                  <Text className="text-foreground font-medium">
                    {item.referred?.name || 'Cliente'}
                  </Text>
                  <Text className="text-muted text-xs">
                    {formatDateBR(item.createdAt)}
                  </Text>
                </View>
                <View
                  className="px-2 py-1 rounded-full"
                  style={{
                    backgroundColor:
                      item.status === 'completed' ? '#D1FAE5' : '#FEF3C7',
                  }}
                >
                  <Text
                    style={{
                      color: item.status === 'completed' ? '#065F46' : '#92400E',
                      fontSize: 12,
                    }}
                  >
                    {item.status === 'completed' ? 'Concluída' : 'Pendente'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// Birthday Section Component
function BirthdaySection({
  client,
  state,
  colors,
}: {
  client: NonNullable<ReturnType<typeof useData>['state']['clients'][0]>;
  state: ReturnType<typeof useData>['state'];
  colors: ReturnType<typeof useColors>;
}) {
  const birthdayBonusPoints = state.settings.birthdayBonusPoints || 200;
  const isBirthdayMonth = isClientBirthdayMonth(client);
  const isBirthdayToday = isClientBirthdayToday(client);
  const canReceiveBonus = canReceiveBirthdayBonus(client);
  const age = client.birthDate ? getClientAge(client) : null;
  const daysUntil = client.birthDate ? getDaysUntilBirthday(client) : null;

  // Get birthday bonus transactions
  const birthdayTransactions = state.pointsTransactions.filter(
    (t) => t.clientId === client.id && t.type === 'birthday'
  );

  if (!client.birthDate) {
    return (
      <View className="px-4 py-4">
        <Text className="text-lg font-semibold text-foreground mb-3">Bônus de Aniversário</Text>
        <View className="bg-surface rounded-2xl p-4 border border-border">
          <View className="flex-row items-center">
            <IconSymbol name="gift.fill" size={24} color={colors.muted} />
            <View className="ml-3 flex-1">
              <Text className="text-foreground font-medium">Data de nascimento não cadastrada</Text>
              <Text className="text-muted text-sm mt-1">
                Cadastre a data de nascimento para receber {birthdayBonusPoints} pontos de bônus no mês do aniversário!
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="px-4 py-4">
      <Text className="text-lg font-semibold text-foreground mb-3">Bônus de Aniversário</Text>
      
      {/* Birthday Status Card */}
      <View 
        className={`rounded-2xl p-4 border mb-3 ${
          isBirthdayMonth 
            ? 'bg-warning/10 border-warning/30' 
            : 'bg-surface border-border'
        }`}
      >
        <View className="flex-row items-center">
          <View 
            className={`w-12 h-12 rounded-full items-center justify-center ${
              isBirthdayMonth ? 'bg-warning/20' : 'bg-muted/20'
            }`}
          >
            <Text className="text-2xl">{isBirthdayToday ? '🎂' : '🎁'}</Text>
          </View>
          <View className="ml-3 flex-1">
            <Text className={`font-semibold ${isBirthdayMonth ? 'text-warning' : 'text-foreground'}`}>
              {isBirthdayToday 
                ? 'Feliz Aniversário!' 
                : isBirthdayMonth 
                  ? 'Aniversário este mês!' 
                  : 'Próximo Aniversário'}
            </Text>
            <Text className="text-muted text-sm">
              {formatBirthday(client.birthDate)}
              {age !== null && ` • ${age} anos`}
            </Text>
            {!isBirthdayMonth && daysUntil !== null && (
              <Text className="text-muted text-sm">
                Faltam {daysUntil} {daysUntil === 1 ? 'dia' : 'dias'}
              </Text>
            )}
          </View>
          {isBirthdayMonth && (
            <View className="items-end">
              <Text className="text-warning font-bold text-lg">+{birthdayBonusPoints}</Text>
              <Text className="text-warning text-xs">pontos</Text>
            </View>
          )}
        </View>

        {/* Bonus Status */}
        {isBirthdayMonth && (
          <View className="mt-3 pt-3 border-t border-warning/20">
            {canReceiveBonus ? (
              <View className="flex-row items-center">
                <IconSymbol name="checkmark.circle.fill" size={16} color={colors.success} />
                <Text className="text-success ml-2 text-sm">
                  Bônus disponível! Será creditado no próximo atendimento.
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center">
                <IconSymbol name="checkmark.circle.fill" size={16} color={colors.success} />
                <Text className="text-success ml-2 text-sm">
                  Bônus de aniversário já recebido este ano!
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Birthday Bonus History */}
      {birthdayTransactions.length > 0 && (
        <View className="bg-surface rounded-2xl p-4 border border-border">
          <Text className="text-muted text-sm mb-3">Histórico de Bônus de Aniversário</Text>
          {birthdayTransactions.map((transaction) => (
            <View 
              key={transaction.id} 
              className="flex-row items-center justify-between py-2 border-b border-border last:border-b-0"
            >
              <View className="flex-row items-center flex-1">
                <Text className="text-lg mr-2">🎂</Text>
                <View>
                  <Text className="text-foreground text-sm">{transaction.description}</Text>
                  <Text className="text-muted text-xs">
                    {formatDateBR(transaction.createdAt)}
                  </Text>
                </View>
              </View>
              <Text className="text-success font-bold">+{transaction.points}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}


// Instagram Analysis Section Component
function InstagramSection({
  client,
  state,
  dispatch,
  colors,
}: {
  client: any;
  state: any;
  dispatch: any;
  colors: any;
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    if (!client.instagramHandle) return;

    setIsAnalyzing(true);

    // Simular delay de análise
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const username = extractInstagramUsername(client.instagramHandle);
    if (username) {
      const analysis = generateMockAnalysis(username);

      dispatch({
        type: 'UPDATE_CLIENT',
        payload: {
          ...client,
          instagramAnalysis: analysis,
        },
      });
    }

    setIsAnalyzing(false);
  };

  const handleOpenProfile = () => {
    if (client.instagramHandle) {
      const username = extractInstagramUsername(client.instagramHandle);
      if (username) {
        Linking.openURL(getInstagramProfileUrl(username));
      }
    }
  };

  const analysis = client.instagramAnalysis;
  const needsUpdate = analysis && isAnalysisOutdated(analysis);

  return (
    <View className="px-4 mb-6">
      <View className="bg-surface rounded-2xl p-4 border border-border">
        <View className="flex-row items-center mb-4">
          <View
            className="w-10 h-10 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: '#E1306C20' }}
          >
            <Text className="text-lg">📸</Text>
          </View>
          <View className="flex-1">
            <Text className="text-foreground font-semibold">Análise de Estilo</Text>
            <Text className="text-muted text-sm">
              @{extractInstagramUsername(client.instagramHandle)}
            </Text>
          </View>
          <TouchableOpacity
            className="px-3 py-2 rounded-lg active:opacity-80"
            style={{ backgroundColor: '#E1306C' }}
            onPress={handleOpenProfile}
          >
            <Text className="text-white text-sm font-medium">Ver Perfil</Text>
          </TouchableOpacity>
        </View>

        {analysis ? (
          <>
            {/* Estilos identificados */}
            <View className="mb-4">
              <Text className="text-muted text-sm mb-2">Estilos identificados:</Text>
              <View className="flex-row flex-wrap gap-2">
                {analysis.styles.map((style: string, index: number) => (
                  <View
                    key={index}
                    className="px-3 py-1 rounded-full"
                    style={{ backgroundColor: colors.primary + '20' }}
                  >
                    <Text className="text-primary text-sm">{style}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Cortes sugeridos */}
            <View className="mb-4">
              <Text className="text-muted text-sm mb-2">Cortes sugeridos:</Text>
              <View className="flex-row flex-wrap gap-2">
                {analysis.suggestedHaircuts.map((cut: string, index: number) => (
                  <View
                    key={index}
                    className="px-3 py-1 rounded-full bg-success/10"
                  >
                    <Text className="text-success text-sm">{cut}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Observações */}
            <View className="mb-4 p-3 rounded-xl bg-background">
              <Text className="text-foreground text-sm">{analysis.notes}</Text>
            </View>

            {/* Info da análise */}
            <View className="flex-row justify-between items-center">
              <Text className="text-muted text-xs">
                Analisado em {formatDateBR(analysis.analyzedAt)}
                {' • '}Confiança: {Math.round(analysis.confidence * 100)}%
              </Text>
              {needsUpdate && (
                <Text className="text-warning text-xs">Atualização recomendada</Text>
              )}
            </View>

            {/* Botão de reanálise */}
            <TouchableOpacity
              className="mt-4 py-3 rounded-xl items-center border border-border active:opacity-80"
              onPress={handleAnalyze}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <Text className="text-muted font-medium">Analisando...</Text>
              ) : (
                <Text className="text-primary font-medium">
                  {needsUpdate ? 'Atualizar Análise' : 'Reanalisar Perfil'}
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text className="text-muted text-sm mb-4">
              Analise o perfil do Instagram deste cliente para identificar seu estilo
              e receber sugestões de cortes personalizadas.
            </Text>
            <TouchableOpacity
              className="py-3 rounded-xl items-center active:opacity-80"
              style={{ backgroundColor: '#E1306C' }}
              onPress={handleAnalyze}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <Text className="text-white font-medium">Analisando perfil...</Text>
              ) : (
                <Text className="text-white font-medium">Analisar Perfil com IA</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

// Client Gallery Section Component
function ClientGallerySection({
  clientId,
  state,
  colors,
  router,
}: {
  clientId: string;
  state: any;
  colors: any;
  router: any;
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<HaircutPhoto | null>(null);
  const screenWidth = Dimensions.get('window').width;
  const photoSize = (screenWidth - 48) / 3; // 3 columns with padding

  // Get all photos for this client
  const clientPhotos = useMemo(() => {
    return (state.haircutPhotos || [])
      .filter((photo: HaircutPhoto) => photo.clientId === clientId)
      .sort((a: HaircutPhoto, b: HaircutPhoto) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [state.haircutPhotos, clientId]);

  const getBarberName = (barberId: string) => {
    const barber = state.barbers.find((b: any) => b.id === barberId);
    return barber?.name || 'Barbeiro';
  };

  const getServiceNames = (serviceIds: string[]) => {
    return serviceIds
      .map((id: string) => state.services.find((s: any) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  const formatPhotoDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  if (clientPhotos.length === 0) {
    return null;
  }

  return (
    <View className="px-4 pb-6">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-semibold text-foreground">
          Galeria de Cortes ({clientPhotos.length})
        </Text>
        <TouchableOpacity
          onPress={() => router.push(`/mais/galeria?clientId=${clientId}` as any)}
          className="active:opacity-70"
        >
          <Text className="text-primary text-sm font-medium">Ver Todos</Text>
        </TouchableOpacity>
      </View>

      {/* Photo Grid - Show up to 6 photos */}
      <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
        {clientPhotos.slice(0, 6).map((photo: HaircutPhoto) => (
          <TouchableOpacity
            key={photo.id}
            onPress={() => setSelectedPhoto(photo)}
            className="active:opacity-80"
            style={{
              width: photoSize,
              height: photoSize,
              padding: 4,
            }}
          >
            <Image
              source={{ uri: photo.photoUrl }}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 12,
              }}
              resizeMode="cover"
            />
            {photo.isFeatured && (
              <View
                className="absolute top-2 right-2 rounded-full p-1"
                style={{ backgroundColor: colors.warning }}
              >
                <IconSymbol name="star.fill" size={12} color="#FFF" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {clientPhotos.length > 6 && (
        <TouchableOpacity
          className="mt-3 py-2 items-center"
          onPress={() => router.push(`/mais/galeria?clientId=${clientId}` as any)}
        >
          <Text className="text-primary font-medium">
            Ver mais {clientPhotos.length - 6} fotos
          </Text>
        </TouchableOpacity>
      )}

      {/* Photo Detail Modal */}
      <Modal
        visible={selectedPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View className="flex-1 bg-black/90 justify-center">
          <TouchableOpacity
            className="absolute top-12 right-4 z-10 p-2"
            onPress={() => setSelectedPhoto(null)}
          >
            <IconSymbol name="xmark.circle.fill" size={32} color="#FFF" />
          </TouchableOpacity>

          {selectedPhoto && (
            <View className="flex-1 justify-center">
              <Image
                source={{ uri: selectedPhoto.photoUrl }}
                style={{
                  width: screenWidth,
                  height: screenWidth,
                }}
                resizeMode="contain"
              />
              <View className="px-6 py-4">
                <Text className="text-white text-lg font-semibold mb-1">
                  {getBarberName(selectedPhoto.barberId)}
                </Text>
                <Text className="text-white/70 text-sm mb-2">
                  {formatPhotoDate(selectedPhoto.createdAt)}
                </Text>
                {selectedPhoto.category && (
                  <Text className="text-white/60 text-sm">
                    {selectedPhoto.category.charAt(0).toUpperCase() + selectedPhoto.category.slice(1)}
                  </Text>
                )}
                {selectedPhoto.description && (
                  <Text className="text-white/80 text-sm mt-2 italic">
                    "{selectedPhoto.description}"
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
