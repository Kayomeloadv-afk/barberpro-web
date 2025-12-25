import { ScrollView, Text, View, TouchableOpacity, RefreshControl } from "react-native";
import { useState, useMemo, useCallback } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { getBirthdayClientsThisMonth, getBirthdayClientsToday, formatBirthday } from "@/lib/birthday";

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, isLoading } = useData();
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const todayStats = useMemo(() => {
    const todayAppointments = state.appointments.filter(
      (a) => a.date === today && a.status !== 'cancelled'
    );
    const completedToday = todayAppointments.filter((a) => a.status === 'completed');
    const todayRevenue = completedToday.reduce((sum, a) => sum + a.totalPrice, 0);
    const pendingAppointments = todayAppointments.filter(
      (a) => a.status === 'scheduled' || a.status === 'confirmed'
    );

    return {
      totalAppointments: todayAppointments.length,
      completedAppointments: completedToday.length,
      pendingAppointments: pendingAppointments.length,
      todayRevenue,
    };
  }, [state.appointments, today]);

  const monthStats = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthRecords = state.financialRecords.filter(
      (r) => r.date.startsWith(currentMonth)
    );
    const income = monthRecords
      .filter((r) => r.type === 'income')
      .reduce((sum, r) => sum + r.amount, 0);
    const expenses = monthRecords
      .filter((r) => r.type === 'expense')
      .reduce((sum, r) => sum + r.amount, 0);

    const pendingCommissions = state.commissions
      .filter((c) => c.status === 'pending')
      .reduce((sum, c) => sum + c.commissionAmount, 0);

    return {
      income,
      expenses,
      profit: income - expenses,
      pendingCommissions,
    };
  }, [state.financialRecords, state.commissions]);

  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    return state.appointments
      .filter((a) => {
        const appointmentDate = new Date(`${a.date}T${a.time}`);
        return appointmentDate >= now && a.status !== 'cancelled' && a.status !== 'completed';
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA.getTime() - dateB.getTime();
      })
      .slice(0, 5);
  }, [state.appointments]);

  const birthdayClients = useMemo(() => {
    if (!state.settings.birthdayBonusEnabled) return { today: [], thisMonth: [] };
    return {
      today: getBirthdayClientsToday(state.clients),
      thisMonth: getBirthdayClientsThisMonth(state.clients).filter(
        (c) => !getBirthdayClientsToday(state.clients).some((t) => t.id === c.id)
      ),
    };
  }, [state.clients, state.settings.birthdayBonusEnabled]);

  const getClientName = useCallback(
    (clientId: string) => {
      const client = state.clients.find((c) => c.id === clientId);
      return client?.name || 'Cliente não encontrado';
    },
    [state.clients]
  );

  const getBarberName = useCallback(
    (barberId: string) => {
      const barber = state.barbers.find((b) => b.id === barberId);
      return barber?.name || 'Barbeiro não encontrado';
    },
    [state.barbers]
  );

  const getServiceNames = useCallback(
    (serviceIds: string[]) => {
      return serviceIds
        .map((id) => state.services.find((s) => s.id === id)?.name || '')
        .filter(Boolean)
        .join(', ');
    },
    [state.services]
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const activeBarbers = state.barbers.filter((b) => b.isActive).length;

  if (isLoading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted text-lg">Carregando...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="px-4 pt-4">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View className="mb-6">
          <Text className="text-3xl font-bold text-foreground">
            {state.settings.barbershopName}
          </Text>
          <Text className="text-muted text-base mt-1">
            {new Date().toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </Text>
        </View>

        {/* Stats Cards */}
        <View className="flex-row flex-wrap gap-3 mb-6">
          <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
            <View className="flex-row items-center mb-2">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.primary + '20' }}
              >
                <IconSymbol name="calendar" size={20} color={colors.primary} />
              </View>
              <Text className="text-muted text-sm">Hoje</Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">
              {todayStats.totalAppointments}
            </Text>
            <Text className="text-muted text-xs">
              {todayStats.completedAppointments} concluídos
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
            <View className="flex-row items-center mb-2">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.success + '20' }}
              >
                <IconSymbol name="dollarsign.circle.fill" size={20} color={colors.success} />
              </View>
              <Text className="text-muted text-sm">Faturamento Hoje</Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">
              {formatCurrency(todayStats.todayRevenue)}
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
            <View className="flex-row items-center mb-2">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.accent + '20' }}
              >
                <IconSymbol name="chart.bar.fill" size={20} color={colors.accent} />
              </View>
              <Text className="text-muted text-sm">Receita do Mês</Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">
              {formatCurrency(monthStats.income)}
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
            <View className="flex-row items-center mb-2">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.warning + '20' }}
              >
                <IconSymbol name="percent" size={20} color={colors.warning} />
              </View>
              <Text className="text-muted text-sm">Comissões Pendentes</Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">
              {formatCurrency(monthStats.pendingCommissions)}
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View className="mb-6">
          <Text className="text-lg font-semibold text-foreground mb-3">
            Ações Rápidas
          </Text>
          <View className="flex-row gap-3">
            <TouchableOpacity
              className="flex-1 bg-primary rounded-xl py-4 items-center active:opacity-80"
              onPress={() => router.push('/agenda/novo')}
            >
              <IconSymbol name="plus" size={24} color={colors.background} />
              <Text className="text-background font-medium mt-1">
                Novo Agendamento
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 bg-surface rounded-xl py-4 items-center border border-border active:opacity-80"
              onPress={() => router.push('/financeiro/nova-despesa')}
            >
              <IconSymbol name="dollarsign.circle.fill" size={24} color={colors.foreground} />
              <Text className="text-foreground font-medium mt-1">
                Nova Despesa
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Team Status */}
        <View className="mb-6">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-lg font-semibold text-foreground">
              Equipe
            </Text>
            <TouchableOpacity onPress={() => router.push('/equipe')}>
              <Text style={{ color: colors.primary }} className="font-medium">
                Ver todos
              </Text>
            </TouchableOpacity>
          </View>
          <View className="bg-surface rounded-2xl p-4 border border-border">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <IconSymbol name="person.2.fill" size={24} color={colors.primary} />
                <Text className="text-foreground font-medium ml-3">
                  {activeBarbers} barbeiro{activeBarbers !== 1 ? 's' : ''} ativo{activeBarbers !== 1 ? 's' : ''}
                </Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </View>
          </View>
        </View>

        {/* Birthday Clients */}
        {state.settings.birthdayBonusEnabled && (birthdayClients.today.length > 0 || birthdayClients.thisMonth.length > 0) && (
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-semibold text-foreground">
                🎂 Aniversários
              </Text>
              <TouchableOpacity onPress={() => router.push('/mais/clientes')}>
                <Text style={{ color: colors.primary }} className="font-medium">
                  Ver clientes
                </Text>
              </TouchableOpacity>
            </View>

            {birthdayClients.today.length > 0 && (
              <View className="bg-warning/10 rounded-2xl p-4 border border-warning/30 mb-3">
                <Text className="text-warning font-semibold mb-2">Hoje!</Text>
                {birthdayClients.today.map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    className="flex-row items-center py-2"
                    onPress={() => router.push(`/mais/cliente/${client.id}`)}
                  >
                    <View className="w-10 h-10 rounded-full bg-warning/20 items-center justify-center mr-3">
                      <Text className="text-lg">🎂</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{client.name}</Text>
                      <Text className="text-warning text-sm">Feliz Aniversário!</Text>
                    </View>
                    <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {birthdayClients.thisMonth.length > 0 && (
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm mb-2">Este mês</Text>
                {birthdayClients.thisMonth.slice(0, 3).map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    className="flex-row items-center py-2"
                    onPress={() => router.push(`/mais/cliente/${client.id}`)}
                  >
                    <View className="w-10 h-10 rounded-full bg-muted/20 items-center justify-center mr-3">
                      <Text className="text-lg">🎁</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{client.name}</Text>
                      <Text className="text-muted text-sm">
                        {client.birthDate && formatBirthday(client.birthDate)}
                      </Text>
                    </View>
                    <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                  </TouchableOpacity>
                ))}
                {birthdayClients.thisMonth.length > 3 && (
                  <Text className="text-muted text-sm text-center mt-2">
                    +{birthdayClients.thisMonth.length - 3} mais
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {/* Upcoming Appointments */}
        <View className="mb-6">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-lg font-semibold text-foreground">
              Próximos Agendamentos
            </Text>
            <TouchableOpacity onPress={() => router.push('/agenda')}>
              <Text style={{ color: colors.primary }} className="font-medium">
                Ver agenda
              </Text>
            </TouchableOpacity>
          </View>

          {upcomingAppointments.length === 0 ? (
            <View className="bg-surface rounded-2xl p-6 border border-border items-center">
              <IconSymbol name="calendar" size={40} color={colors.muted} />
              <Text className="text-muted text-center mt-3">
                Nenhum agendamento próximo
              </Text>
              <TouchableOpacity
                className="mt-4 bg-primary px-6 py-2 rounded-full active:opacity-80"
                onPress={() => router.push('/agenda/novo')}
              >
                <Text className="text-background font-medium">
                  Agendar agora
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="gap-3">
              {upcomingAppointments.map((appointment) => (
                <TouchableOpacity
                  key={appointment.id}
                  className="bg-surface rounded-2xl p-4 border border-border active:opacity-80"
                  onPress={() => router.push(`/agenda/${appointment.id}`)}
                >
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1">
                      <Text className="text-foreground font-semibold text-base">
                        {getClientName(appointment.clientId)}
                      </Text>
                      <Text className="text-muted text-sm mt-1">
                        {getServiceNames(appointment.serviceIds)}
                      </Text>
                      <Text className="text-muted text-sm">
                        com {getBarberName(appointment.barberId)}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-foreground font-medium">
                        {appointment.time}
                      </Text>
                      <Text className="text-muted text-sm">
                        {new Date(appointment.date).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Spacer for tab bar */}
        <View className="h-24" />
      </ScrollView>
    </ScreenContainer>
  );
}
