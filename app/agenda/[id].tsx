import { View, Text, ScrollView, TouchableOpacity, Alert, Share, Platform } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useMemo, useCallback } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, generateId } from "@/lib/data-context";
import { AppointmentStatus, FinancialRecord, PointsTransaction, Referral } from "@/types";
import { cancelAppointmentNotifications } from "@/lib/notifications";
import {
  getClientTier,
  getTotalPointsEarned,
  calculatePointsToEarn,
} from "@/lib/loyalty";
import { hasCompletedFirstAppointment } from '@/lib/referral';
import { canReceiveBirthdayBonus } from '@/lib/birthday';
import {
  prepareAppointmentData,
  generateMessage,
  openWhatsApp,
  WhatsAppMessageType,
} from '@/lib/whatsapp';
import { findMatchingEntries } from '@/lib/waitlist';

const STATUS_COLORS: Record<AppointmentStatus, { bg: string; text: string; label: string }> = {
  scheduled: { bg: '#FEF3C7', text: '#92400E', label: 'Agendado' },
  confirmed: { bg: '#DBEAFE', text: '#1E40AF', label: 'Confirmado' },
  completed: { bg: '#D1FAE5', text: '#065F46', label: 'Concluído' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Cancelado' },
};

export default function AgendamentoDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useData();

  const appointment = useMemo(() => {
    return state.appointments.find((a) => a.id === id);
  }, [state.appointments, id]);

  const client = useMemo(() => {
    if (!appointment) return null;
    return state.clients.find((c) => c.id === appointment.clientId);
  }, [state.clients, appointment]);

  const barber = useMemo(() => {
    if (!appointment) return null;
    return state.barbers.find((b) => b.id === appointment.barberId);
  }, [state.barbers, appointment]);

  const services = useMemo(() => {
    if (!appointment) return [];
    return appointment.serviceIds
      .map((id) => state.services.find((s) => s.id === id))
      .filter(Boolean);
  }, [state.services, appointment]);

  const updateStatus = useCallback(
    (newStatus: AppointmentStatus) => {
      if (!appointment) return;

      dispatch({
        type: 'UPDATE_APPOINTMENT',
        payload: { ...appointment, status: newStatus },
      });

      // If completed, create financial record and commission
      if (newStatus === 'completed' && barber) {
        const financialRecord: FinancialRecord = {
          id: generateId(),
          type: 'income',
          category: 'Atendimento',
          amount: appointment.totalPrice,
          description: `Atendimento - ${client?.name || 'Cliente'}`,
          appointmentId: appointment.id,
          barberId: barber.id,
          date: appointment.date,
          createdAt: new Date().toISOString(),
        };

        dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: financialRecord });

        // Award loyalty points if enabled
        if (state.settings.loyaltyEnabled && client) {
          const totalEarned = getTotalPointsEarned(state.pointsTransactions, client.id);
          const tier = getClientTier(totalEarned);
          const pointsPerReal = state.settings.pointsPerReal || 1;
          const pointsToAdd = calculatePointsToEarn(
            appointment.totalPrice,
            pointsPerReal,
            tier.pointsMultiplier
          );

          if (pointsToAdd > 0) {
            const serviceNames = services.map((s) => s?.name).filter(Boolean).join(', ');
            const pointsTransaction: PointsTransaction = {
              id: generateId(),
              clientId: client.id,
              type: 'earned',
              points: pointsToAdd,
              description: `Pontos ganhos - ${serviceNames || 'Atendimento'}`,
              appointmentId: appointment.id,
              createdAt: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_POINTS_TRANSACTION', payload: pointsTransaction });
          }
        }

        // Process referral bonus if this is the first completed appointment
        if (state.settings.referralEnabled && client) {
          // Check if this is the client's first completed appointment
          const completedAppointments = state.appointments.filter(
            (a) => a.clientId === client.id && a.status === 'completed'
          );
          
          // If this is the first (only the current one being completed), process referral
          if (completedAppointments.length === 0) {
            // Find pending referral where this client is the referred
            const pendingReferral = state.referrals.find(
              (r: Referral) => r.referredId === client.id && r.status === 'pending'
            );

            if (pendingReferral) {
              const referrerBonusPoints = state.settings.referralBonusPoints || 100;
              const referredBonusPoints = state.settings.referredBonusPoints || 50;

              // Award bonus to referrer
              if (!pendingReferral.referrerBonusAwarded) {
                const referrer = state.clients.find((c) => c.id === pendingReferral.referrerId);
                if (referrer) {
                  const referrerTransaction: PointsTransaction = {
                    id: generateId(),
                    clientId: referrer.id,
                    type: 'referral',
                    points: referrerBonusPoints,
                    description: `Bônus de indicação - ${client.name}`,
                    referralId: pendingReferral.id,
                    createdAt: new Date().toISOString(),
                  };
                  dispatch({ type: 'ADD_POINTS_TRANSACTION', payload: referrerTransaction });
                }
              }

              // Award bonus to referred (this client)
              if (!pendingReferral.referredBonusAwarded) {
                const referredTransaction: PointsTransaction = {
                  id: generateId(),
                  clientId: client.id,
                  type: 'referral',
                  points: referredBonusPoints,
                  description: 'Bônus de boas-vindas por indicação',
                  referralId: pendingReferral.id,
                  createdAt: new Date().toISOString(),
                };
                dispatch({ type: 'ADD_POINTS_TRANSACTION', payload: referredTransaction });
              }

              // Update referral status to completed
              dispatch({
                type: 'UPDATE_REFERRAL',
                payload: {
                  ...pendingReferral,
                  status: 'completed',
                  referrerBonusAwarded: true,
                  referredBonusAwarded: true,
                  completedAt: new Date().toISOString(),
                },
              });
            }
          }
        }

        // Process birthday bonus if enabled and client is in birthday month
        if (state.settings.birthdayBonusEnabled && client && canReceiveBirthdayBonus(client)) {
          const birthdayBonusPoints = state.settings.birthdayBonusPoints || 200;
          
          const birthdayTransaction: PointsTransaction = {
            id: generateId(),
            clientId: client.id,
            type: 'birthday',
            points: birthdayBonusPoints,
            description: 'Bônus de Aniversário 🎂',
            createdAt: new Date().toISOString(),
          };
          dispatch({ type: 'ADD_POINTS_TRANSACTION', payload: birthdayTransaction });

          // Mark client as having received birthday bonus this year
          dispatch({
            type: 'UPDATE_CLIENT',
            payload: {
              ...client,
              birthdayBonusYear: new Date().getFullYear(),
            },
          });
        }
      }
    },
    [appointment, barber, client, dispatch, state.settings.loyaltyEnabled, state.settings.pointsPerReal, state.pointsTransactions, services, state.settings.referralEnabled, state.referrals, state.clients, state.appointments, state.settings.referralBonusPoints, state.settings.referredBonusPoints]
  );

  const handleSendWhatsApp = useCallback((messageType: WhatsAppMessageType) => {
    if (!appointment || !client?.phone) {
      Alert.alert('Erro', 'Cliente não possui telefone cadastrado.');
      return;
    }

    const data = prepareAppointmentData(
      appointment,
      client,
      barber || undefined,
      services,
      state.settings
    );
    const message = generateMessage(messageType, data);
    openWhatsApp(client.phone, message).catch(() => {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    });
  }, [appointment, client, barber, services, state.settings]);

  const handleShareAppointment = async () => {
    if (!appointment || !client) return;

    const statusLabels: Record<AppointmentStatus, string> = {
      scheduled: 'Agendado',
      confirmed: 'Confirmado',
      completed: 'Concluído',
      cancelled: 'Cancelado',
    };

    const serviceNames = services.map((s) => s?.name).filter(Boolean).join(', ');
    const [year, month, day] = appointment.date.split('-');
    const formattedDate = `${day}/${month}/${year}`;

    const message = `💈 *Agendamento - ${state.settings.barbershopName}*

📅 Data: ${formattedDate}
⏰ Horário: ${appointment.time}
👤 Cliente: ${client.name}
✂️ Barbeiro: ${barber?.name || 'Não definido'}
📝 Serviços: ${serviceNames}
💰 Valor: R$ ${appointment.totalPrice.toFixed(2).replace('.', ',')}
📊 Status: ${statusLabels[appointment.status]}

${state.settings.address ? `📍 Endereço: ${state.settings.address}` : ''}
${state.settings.phone ? `📞 Telefone: ${state.settings.phone}` : ''}`;

    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(message);
        Alert.alert('Copiado!', 'Detalhes do agendamento copiados para a área de transferência.');
      } else {
        await Share.share({
          message,
          title: 'Detalhes do Agendamento',
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Erro', 'Não foi possível compartilhar o agendamento.');
    }
  };

  const handleConfirm = () => {
    Alert.alert('Confirmar Agendamento', 'Deseja confirmar este agendamento?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => updateStatus('confirmed') },
    ]);
  };

  const handleComplete = () => {
    Alert.alert(
      'Concluir Atendimento',
      'Deseja marcar este atendimento como concluído? O valor será registrado no financeiro.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Concluir', onPress: () => updateStatus('completed') },
      ]
    );
  };

  const handleCancel = () => {
    Alert.alert('Cancelar Agendamento', 'Deseja cancelar este agendamento?', [
      { text: 'Não', style: 'cancel' },
      {
        text: 'Sim, Cancelar',
        style: 'destructive',
        onPress: () => {
          updateStatus('cancelled');
          // Cancel scheduled notifications
          if (appointment) {
            cancelAppointmentNotifications(appointment.id).catch(console.error);
            
            // Verificar se há clientes na lista de espera para este horário
            const matchingEntries = findMatchingEntries(
              state.waitlist,
              appointment.date,
              appointment.time,
              appointment.barberId
            );
            
            if (matchingEntries.length > 0) {
              const firstEntry = matchingEntries[0];
              const waitingClient = state.clients.find((c) => c.id === firstEntry.clientId);
              
              Alert.alert(
                'Lista de Espera',
                `Há ${matchingEntries.length} cliente(s) na lista de espera para este horário.\n\nDeseja notificar ${waitingClient?.name || 'o cliente'} sobre a disponibilidade?`,
                [
                  { text: 'Depois', style: 'cancel' },
                  {
                    text: 'Notificar',
                    onPress: () => {
                      dispatch({
                        type: 'UPDATE_WAITLIST_ENTRY',
                        payload: {
                          ...firstEntry,
                          status: 'notified',
                          notifiedAt: new Date().toISOString(),
                        },
                      });
                      Alert.alert('Sucesso', 'Cliente notificado sobre a disponibilidade!');
                    },
                  },
                ]
              );
            }
          }
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Excluir Agendamento', 'Deseja excluir permanentemente este agendamento?', [
      { text: 'Não', style: 'cancel' },
      {
        text: 'Sim, Excluir',
        style: 'destructive',
        onPress: () => {
          // Cancel scheduled notifications before deleting
          if (appointment) {
            cancelAppointmentNotifications(appointment.id).catch(console.error);
          }
          dispatch({ type: 'DELETE_APPOINTMENT', payload: id! });
          router.back();
        },
      },
    ]);
  };

  if (!appointment) {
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
            title: 'Agendamento',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted">Agendamento não encontrado</Text>
        </ScreenContainer>
      </>
    );
  }

  const statusStyle = STATUS_COLORS[appointment.status];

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
          title: 'Detalhes do Agendamento',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Status Badge */}
          <View className="items-center my-6">
            <View
              className="px-6 py-2 rounded-full"
              style={{ backgroundColor: statusStyle.bg }}
            >
              <Text style={{ color: statusStyle.text }} className="font-semibold text-lg">
                {statusStyle.label}
              </Text>
            </View>
            {appointment.recurringId && (
              <View className="flex-row items-center mt-2 px-3 py-1 rounded-full bg-primary/10">
                <IconSymbol name="repeat" size={14} color={colors.primary} />
                <Text className="text-primary text-sm ml-1 font-medium">Agendamento Recorrente</Text>
              </View>
            )}
          </View>

          {/* Date and Time */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center">
              <IconSymbol name="calendar" size={24} color={colors.primary} />
              <View className="ml-4">
                <Text className="text-foreground font-semibold text-lg">
                  {(() => {
                    const date = new Date(appointment.date + 'T00:00:00');
                    const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
                    const day = date.getDate().toString().padStart(2, '0');
                    const month = (date.getMonth() + 1).toString().padStart(2, '0');
                    const year = date.getFullYear();
                    return `${days[date.getDay()]}, ${day}/${month}/${year}`;
                  })()}
                </Text>
                <Text className="text-muted">às {appointment.time}</Text>
              </View>
            </View>
          </View>

          {/* Client */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-2">Cliente</Text>
            <View className="flex-row items-center">
              <View
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: colors.primary + '20' }}
              >
                <Text className="text-primary text-lg font-bold">
                  {client?.name.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
              <View>
                <Text className="text-foreground font-semibold text-lg">
                  {client?.name || 'Cliente não encontrado'}
                </Text>
                {client?.phone && <Text className="text-muted">{client.phone}</Text>}
              </View>
            </View>
          </View>

          {/* Barber */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-2">Barbeiro</Text>
            <View className="flex-row items-center">
              <View
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: colors.primary + '20' }}
              >
                <IconSymbol name="scissors" size={20} color={colors.primary} />
              </View>
              <Text className="text-foreground font-semibold text-lg">
                {barber?.name || 'Barbeiro não encontrado'}
              </Text>
            </View>
          </View>

          {/* Services */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-muted text-sm mb-3">Serviços</Text>
            {services.map((service) => (
              <View
                key={service!.id}
                className="flex-row justify-between items-center py-2 border-b border-border last:border-b-0"
              >
                <View>
                  <Text className="text-foreground font-medium">{service!.name}</Text>
                  <Text className="text-muted text-sm">{service!.duration} min</Text>
                </View>
                <Text className="text-foreground font-medium">
                  {formatCurrency(service!.price)}
                </Text>
              </View>
            ))}
            <View className="flex-row justify-between items-center pt-3 mt-2 border-t border-border">
              <Text className="text-foreground font-semibold">Total</Text>
              <Text className="text-primary font-bold text-xl">
                {formatCurrency(appointment.totalPrice)}
              </Text>
            </View>
          </View>

          {/* Notes */}
          {appointment.notes && (
            <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
              <Text className="text-muted text-sm mb-2">Observações</Text>
              <Text className="text-foreground">{appointment.notes}</Text>
            </View>
          )}

          {/* WhatsApp Actions */}
          {client?.phone && (
            <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold mb-3">Enviar via WhatsApp</Text>
              <View className="flex-row flex-wrap gap-2">
                {appointment.status === 'scheduled' && (
                  <TouchableOpacity
                    className="flex-row items-center bg-success/10 px-4 py-2 rounded-full border border-success/30 active:opacity-80"
                    onPress={() => handleSendWhatsApp('confirmation')}
                  >
                    <Text className="text-success font-medium">Confirmação</Text>
                  </TouchableOpacity>
                )}
                {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                  <TouchableOpacity
                    className="flex-row items-center bg-primary/10 px-4 py-2 rounded-full border border-primary/30 active:opacity-80"
                    onPress={() => handleSendWhatsApp('reminder')}
                  >
                    <Text style={{ color: colors.primary }} className="font-medium">Lembrete</Text>
                  </TouchableOpacity>
                )}
                {appointment.status === 'completed' && (
                  <TouchableOpacity
                    className="flex-row items-center bg-success/10 px-4 py-2 rounded-full border border-success/30 active:opacity-80"
                    onPress={() => handleSendWhatsApp('completed')}
                  >
                    <Text className="text-success font-medium">Agradecimento</Text>
                  </TouchableOpacity>
                )}
                {appointment.status === 'cancelled' && (
                  <TouchableOpacity
                    className="flex-row items-center bg-error/10 px-4 py-2 rounded-full border border-error/30 active:opacity-80"
                    onPress={() => handleSendWhatsApp('cancellation')}
                  >
                    <Text className="text-error font-medium">Cancelamento</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Share Button */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-foreground font-semibold mb-3">Compartilhar</Text>
            <TouchableOpacity
              className="flex-row items-center bg-primary/10 px-4 py-3 rounded-xl border border-primary/30 active:opacity-80"
              onPress={handleShareAppointment}
            >
              <IconSymbol name="square.and.arrow.up" size={20} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="font-medium ml-2">
                Compartilhar Detalhes do Agendamento
              </Text>
            </TouchableOpacity>
            <Text className="text-muted text-xs mt-2">
              Envie os detalhes do agendamento para amigos ou familiares
            </Text>
          </View>

          {/* Actions */}
          {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
            <View className="gap-3 mb-6">
              {appointment.status === 'scheduled' && (
                <TouchableOpacity
                  className="bg-primary rounded-xl py-4 items-center active:opacity-80"
                  onPress={handleConfirm}
                >
                  <Text className="text-background font-semibold text-lg">
                    Confirmar Agendamento
                  </Text>
                </TouchableOpacity>
              )}

              {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                <TouchableOpacity
                  className="bg-success rounded-xl py-4 items-center active:opacity-80"
                  onPress={handleComplete}
                >
                  <Text className="text-white font-semibold text-lg">
                    Concluir Atendimento
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                className="bg-error/10 rounded-xl py-4 items-center border border-error/30 active:opacity-80"
                onPress={handleCancel}
              >
                <Text className="text-error font-semibold text-lg">
                  Cancelar Agendamento
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Payment and Photo Buttons - Only for completed appointments */}
          {appointment.status === 'completed' && (
            <View className="gap-3 mb-4">
              {/* Payment Button */}
              <TouchableOpacity
                className="bg-success rounded-xl py-4 items-center active:opacity-80 flex-row justify-center gap-2"
                onPress={() => router.push(`/agenda/pagamento?appointmentId=${appointment.id}` as any)}
              >
                <IconSymbol name="dollarsign.circle.fill" size={20} color="#FFF" />
                <Text className="text-white font-semibold text-lg">
                  Registrar Pagamento
                </Text>
              </TouchableOpacity>

              {/* Add Photo Button */}
              <TouchableOpacity
                className="bg-primary/10 rounded-xl py-4 items-center border border-primary/30 active:opacity-80 flex-row justify-center gap-2"
                onPress={() => router.push(`/mais/galeria/nova?appointmentId=${appointment.id}&clientId=${appointment.clientId}&barberId=${appointment.barberId}` as any)}
              >
                <IconSymbol name="camera.fill" size={20} color={colors.primary} />
                <Text style={{ color: colors.primary }} className="font-semibold text-lg">
                  Adicionar Foto do Corte
                </Text>
              </TouchableOpacity>

              {/* Review Button */}
              <TouchableOpacity
                className="bg-warning/10 rounded-xl py-4 items-center border border-warning/30 active:opacity-80 flex-row justify-center gap-2"
                onPress={() => router.push(`/agenda/avaliacao?appointmentId=${appointment.id}` as any)}
              >
                <IconSymbol name="star.fill" size={20} color="#F59E0B" />
                <Text style={{ color: '#F59E0B' }} className="font-semibold text-lg">
                  {state.serviceReviews.find((r) => r.appointmentId === appointment.id)
                    ? 'Ver/Editar Avaliação'
                    : 'Avaliar Atendimento'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Delete Button */}
          <TouchableOpacity
            className="py-4 items-center mb-8 active:opacity-80"
            onPress={handleDelete}
          >
            <Text className="text-error font-medium">Excluir Agendamento</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
