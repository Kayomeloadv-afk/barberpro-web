import { ScrollView, Text, View, TouchableOpacity, Alert, FlatList } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { RecurringAppointment } from "@/types";
import {
  getIntervalLabel,
  getDayOfWeekName,
  countFutureAppointments,
  getRecurringSeriesAppointments,
} from "@/lib/recurring";
import { formatDateBR } from "@/lib/date-utils";

export default function RecorrentesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [selectedRecurring, setSelectedRecurring] = useState<RecurringAppointment | null>(null);

  const activeRecurrings = state.recurringAppointments.filter((r) => r.isActive);
  const inactiveRecurrings = state.recurringAppointments.filter((r) => !r.isActive);

  const getClientName = (clientId: string) => {
    const client = state.clients.find((c) => c.id === clientId);
    return client?.name || 'Cliente não encontrado';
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

  const handlePauseResume = (recurring: RecurringAppointment) => {
    const action = recurring.isActive ? 'pausar' : 'reativar';
    Alert.alert(
      `${recurring.isActive ? 'Pausar' : 'Reativar'} Série`,
      `Deseja ${action} esta série de agendamentos recorrentes?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: recurring.isActive ? 'Pausar' : 'Reativar',
          onPress: () => {
            dispatch({
              type: 'UPDATE_RECURRING_APPOINTMENT',
              payload: { ...recurring, isActive: !recurring.isActive },
            });
          },
        },
      ]
    );
  };

  const handleCancelSeries = (recurring: RecurringAppointment) => {
    const futureCount = countFutureAppointments(recurring.id, state.appointments);
    
    Alert.alert(
      'Cancelar Série',
      `Deseja cancelar esta série recorrente?\n\n${futureCount} agendamentos futuros serão cancelados.`,
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar Tudo',
          style: 'destructive',
          onPress: () => {
            // Cancel all future appointments in the series
            const today = new Date().toISOString().split('T')[0];
            state.appointments
              .filter(
                (apt) =>
                  apt.recurringId === recurring.id &&
                  apt.date >= today &&
                  apt.status !== 'cancelled'
              )
              .forEach((apt) => {
                dispatch({
                  type: 'UPDATE_APPOINTMENT',
                  payload: { ...apt, status: 'cancelled' },
                });
              });

            // Deactivate the recurring appointment
            dispatch({
              type: 'UPDATE_RECURRING_APPOINTMENT',
              payload: { ...recurring, isActive: false },
            });

            Alert.alert('Sucesso', 'Série cancelada com sucesso.');
          },
        },
      ]
    );
  };

  const handleDeleteSeries = (recurring: RecurringAppointment) => {
    Alert.alert(
      'Excluir Série',
      'Deseja excluir permanentemente esta série? Os agendamentos já criados serão mantidos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_RECURRING_APPOINTMENT', payload: recurring.id });
            setSelectedRecurring(null);
          },
        },
      ]
    );
  };

  const renderRecurringCard = (recurring: RecurringAppointment) => {
    const futureCount = countFutureAppointments(recurring.id, state.appointments);
    const isSelected = selectedRecurring?.id === recurring.id;

    return (
      <TouchableOpacity
        key={recurring.id}
        className={`bg-surface rounded-xl p-4 border mb-3 ${
          isSelected ? 'border-primary' : 'border-border'
        }`}
        onPress={() => setSelectedRecurring(isSelected ? null : recurring)}
      >
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <IconSymbol name="repeat" size={16} color={colors.primary} />
              <Text className="text-foreground font-semibold ml-2">
                {getClientName(recurring.clientId)}
              </Text>
            </View>
            <Text className="text-muted text-sm">
              {getServiceNames(recurring.serviceIds)}
            </Text>
          </View>
          <View className={`px-2 py-1 rounded-full ${recurring.isActive ? 'bg-success/20' : 'bg-muted/20'}`}>
            <Text className={`text-xs font-medium ${recurring.isActive ? 'text-success' : 'text-muted'}`}>
              {recurring.isActive ? 'Ativo' : 'Pausado'}
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2 mb-3">
          <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
            <IconSymbol name="calendar" size={14} color={colors.muted} />
            <Text className="text-muted text-xs ml-1">
              {getDayOfWeekName(recurring.dayOfWeek)}s às {recurring.time}
            </Text>
          </View>
          <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
            <IconSymbol name="repeat" size={14} color={colors.muted} />
            <Text className="text-muted text-xs ml-1">
              {getIntervalLabel(recurring.interval)}
            </Text>
          </View>
          <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
            <IconSymbol name="scissors" size={14} color={colors.muted} />
            <Text className="text-muted text-xs ml-1">
              {getBarberName(recurring.barberId)}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-muted text-sm">
            {futureCount} agendamentos futuros
          </Text>
          <Text className="text-primary font-bold">
            {formatCurrency(recurring.totalPrice)}
          </Text>
        </View>

        {isSelected && (
          <View className="mt-4 pt-4 border-t border-border">
            <Text className="text-muted text-sm mb-3">Ações</Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                className={`flex-1 py-3 rounded-xl items-center ${
                  recurring.isActive ? 'bg-warning/20' : 'bg-success/20'
                }`}
                onPress={() => handlePauseResume(recurring)}
              >
                <IconSymbol
                  name={recurring.isActive ? 'clock.fill' : 'checkmark.circle.fill'}
                  size={20}
                  color={recurring.isActive ? colors.warning : colors.success}
                />
                <Text className={`text-xs mt-1 ${recurring.isActive ? 'text-warning' : 'text-success'}`}>
                  {recurring.isActive ? 'Pausar' : 'Reativar'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 py-3 rounded-xl items-center bg-error/20"
                onPress={() => handleCancelSeries(recurring)}
              >
                <IconSymbol name="xmark.circle.fill" size={20} color={colors.error} />
                <Text className="text-error text-xs mt-1">Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 py-3 rounded-xl items-center bg-muted/20"
                onPress={() => handleDeleteSeries(recurring)}
              >
                <IconSymbol name="trash.fill" size={20} color={colors.muted} />
                <Text className="text-muted text-xs mt-1">Excluir</Text>
              </TouchableOpacity>
            </View>

            {/* Upcoming appointments */}
            <View className="mt-4">
              <Text className="text-muted text-sm mb-2">Próximos Agendamentos</Text>
              {getRecurringSeriesAppointments(recurring.id, state.appointments)
                .filter((apt) => apt.date >= new Date().toISOString().split('T')[0] && apt.status !== 'cancelled')
                .slice(0, 3)
                .map((apt) => (
                  <View key={apt.id} className="flex-row items-center justify-between py-2 border-b border-border">
                    <Text className="text-foreground">
                      {formatDateBR(apt.date)} às {apt.time}
                    </Text>
                    <View className={`px-2 py-1 rounded-full ${
                      apt.status === 'confirmed' ? 'bg-success/20' : 'bg-primary/20'
                    }`}>
                      <Text className={`text-xs ${
                        apt.status === 'confirmed' ? 'text-success' : 'text-primary'
                      }`}>
                        {apt.status === 'confirmed' ? 'Confirmado' : 'Agendado'}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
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
          title: 'Agendamentos Recorrentes',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Info Card */}
          <View className="bg-primary/10 rounded-xl p-4 mb-6 flex-row items-start">
            <IconSymbol name="repeat" size={24} color={colors.primary} />
            <View className="ml-3 flex-1">
              <Text className="text-foreground font-medium mb-1">
                Agendamentos Recorrentes
              </Text>
              <Text className="text-muted text-sm">
                Gerencie as séries de agendamentos automáticos dos seus clientes.
                Você pode pausar, reativar ou cancelar séries a qualquer momento.
              </Text>
            </View>
          </View>

          {/* Active Series */}
          {activeRecurrings.length > 0 && (
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Séries Ativas ({activeRecurrings.length})
              </Text>
              {activeRecurrings.map(renderRecurringCard)}
            </View>
          )}

          {/* Inactive Series */}
          {inactiveRecurrings.length > 0 && (
            <View className="mb-6">
              <Text className="text-lg font-semibold text-muted mb-3">
                Séries Pausadas ({inactiveRecurrings.length})
              </Text>
              {inactiveRecurrings.map(renderRecurringCard)}
            </View>
          )}

          {/* Empty State */}
          {state.recurringAppointments.length === 0 && (
            <View className="items-center justify-center py-12">
              <IconSymbol name="repeat" size={64} color={colors.muted} />
              <Text className="text-muted text-lg mt-4 text-center">
                Nenhum agendamento recorrente
              </Text>
              <Text className="text-muted text-sm text-center mt-2">
                Crie agendamentos recorrentes ao agendar um novo atendimento
              </Text>
              <TouchableOpacity
                className="bg-primary px-6 py-3 rounded-xl mt-6"
                onPress={() => router.push('/agenda/novo')}
              >
                <Text className="text-background font-semibold">Novo Agendamento</Text>
              </TouchableOpacity>
            </View>
          )}

          <View className="h-8" />
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
