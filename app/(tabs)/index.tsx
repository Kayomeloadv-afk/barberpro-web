import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Image } from "react-native";
import { useState, useMemo, useCallback } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, formatDate } from "@/lib/data-context";
import { useAuth, getRoleName, getRoleColor } from "@/lib/auth-context";
import { getBirthdayClientsThisMonth, getBirthdayClientsToday, formatBirthday } from "@/lib/birthday";

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, isLoading } = useData();
  const { currentUser, isManager, isAssistant, isBarber, hasPermission } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  // Encontrar barbeiro associado ao usuário (se for barbeiro)
  const linkedBarber = useMemo(() => {
    if (!currentUser?.barberId) return null;
    return state.barbers.find((b) => b.id === currentUser.barberId);
  }, [currentUser, state.barbers]);

  // Estatísticas do dia (para gestor e assistente)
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

  // Estatísticas do mês (para gestor)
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

    // Calcular comissões pendentes a partir de agendamentos concluídos do mês
    let pendingCommissions = 0;
    state.barbers.forEach((barber) => {
      const barberAppointments = state.appointments.filter(
        (a) =>
          a.barberId === barber.id &&
          a.status === 'completed' &&
          a.date.startsWith(currentMonth)
      );
      const totalSales = barberAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
      if (totalSales <= 0) return;
      // Verificar se já foi paga
      const existingPaid = state.commissions.find(
        (c) => c.barberId === barber.id && c.period === currentMonth && c.status === 'paid'
      );
      if (existingPaid) return;
      pendingCommissions += totalSales * (barber.commissionRate / 100);
    });

    return { income, expenses, profit: income - expenses, pendingCommissions };
  }, [state.financialRecords, state.commissions, state.barbers, state.appointments]);

  // Estatísticas do barbeiro (se for barbeiro)
  const barberStats = useMemo(() => {
    if (!linkedBarber) return null;

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    // Agendamentos de hoje do barbeiro
    const todayAppointments = state.appointments.filter(
      (a) => a.barberId === linkedBarber.id && a.date === today && a.status !== 'cancelled'
    );

    const completedToday = todayAppointments.filter((a) => a.status === 'completed').length;
    const pendingToday = todayAppointments.filter(
      (a) => a.status === 'scheduled' || a.status === 'confirmed'
    ).length;

    // Receita do mês do barbeiro
    const monthAppointments = state.appointments.filter((a) => {
      const appointmentDate = new Date(a.date);
      return (
        a.barberId === linkedBarber.id &&
        a.status === 'completed' &&
        appointmentDate.getMonth() === currentMonth &&
        appointmentDate.getFullYear() === currentYear
      );
    });

    const monthRevenue = monthAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
    const monthCommission = monthRevenue * (linkedBarber.commissionRate / 100);

    // Comissão pendente
    const pendingCommission = state.commissions
      .filter((c) => c.barberId === linkedBarber.id && c.status === 'pending')
      .reduce((sum, c) => sum + c.commissionAmount, 0);

    return {
      todayTotal: todayAppointments.length,
      completedToday,
      pendingToday,
      monthRevenue,
      monthCommission,
      pendingCommission,
    };
  }, [linkedBarber, state.appointments, state.commissions, today]);

  // Aniversariantes
  const birthdayClients = useMemo(() => {
    return {
      today: getBirthdayClientsToday(state.clients),
      thisMonth: getBirthdayClientsThisMonth(state.clients),
    };
  }, [state.clients]);

  // Próximos agendamentos
  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    let appointments = state.appointments.filter(
      (a) =>
        a.date === today &&
        (a.status === 'scheduled' || a.status === 'confirmed') &&
        a.time >= currentTime
    );

    // Se for barbeiro, filtrar apenas seus agendamentos
    if (isBarber && linkedBarber) {
      appointments = appointments.filter((a) => a.barberId === linkedBarber.id);
    }

    return appointments
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 5);
  }, [state.appointments, today, isBarber, linkedBarber]);

  const getClientName = useCallback(
    (clientId: string) => {
      const client = state.clients.find((c) => c.id === clientId);
      return client?.name || 'Cliente';
    },
    [state.clients]
  );

  const getBarberName = useCallback(
    (barberId: string) => {
      const barber = state.barbers.find((b) => b.id === barberId);
      return barber?.name || 'Barbeiro';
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

  // Renderizar conteúdo baseado no perfil
  const renderContent = () => {
    // Dashboard do Barbeiro
    if (isBarber && linkedBarber) {
      return (
        <>
          {/* Header do Barbeiro */}
          <View className="mb-6">
            <View className="flex-row items-center">
              {linkedBarber.photoUrl ? (
                <Image
                  source={{ uri: linkedBarber.photoUrl }}
                  className="w-16 h-16 rounded-full mr-4"
                />
              ) : (
                <View
                  className="w-16 h-16 rounded-full items-center justify-center mr-4"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Text className="text-2xl font-bold" style={{ color: colors.primary }}>
                    {linkedBarber.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View className="flex-1">
                <Text className="text-2xl font-bold text-foreground">
                  Olá, {linkedBarber.name.split(' ')[0]}!
                </Text>
                <View className="flex-row items-center mt-1">
                  <View
                    className="px-2 py-1 rounded-full mr-2"
                    style={{ backgroundColor: getRoleColor('barber') + '20' }}
                  >
                    <Text style={{ color: getRoleColor('barber') }} className="text-xs font-medium">
                      Barbeiro
                    </Text>
                  </View>
                  <Text className="text-muted text-sm">
                    {(() => {
                      const today = new Date();
                      const day = today.getDate().toString().padStart(2, '0');
                      const month = (today.getMonth() + 1).toString().padStart(2, '0');
                      const year = today.getFullYear();
                      return `${day}/${month}/${year}`;
                    })()}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Stats do Barbeiro */}
          {barberStats && (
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
                  {barberStats.todayTotal}
                </Text>
                <Text className="text-muted text-xs">
                  {barberStats.completedToday} concluídos • {barberStats.pendingToday} pendentes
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
                  <Text className="text-muted text-sm">Comissão do Mês</Text>
                </View>
                <Text className="text-2xl font-bold text-foreground">
                  {formatCurrency(barberStats.monthCommission)}
                </Text>
                <Text className="text-muted text-xs">
                  {linkedBarber.commissionRate}% de {formatCurrency(barberStats.monthRevenue)}
                </Text>
              </View>

              {barberStats.pendingCommission > 0 && (
                <View className="w-full bg-warning/10 rounded-2xl p-4 border border-warning/30">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <IconSymbol name="clock.fill" size={24} color={colors.warning} />
                      <View className="ml-3">
                        <Text className="text-warning font-semibold">Comissão Pendente</Text>
                        <Text className="text-warning/80 text-sm">Aguardando pagamento</Text>
                      </View>
                    </View>
                    <Text className="text-warning font-bold text-xl">
                      {formatCurrency(barberStats.pendingCommission)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </>
      );
    }

    // Dashboard do Assistente
    if (isAssistant) {
      return (
        <>
          {/* Header do Assistente */}
          <View className="mb-6">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-2xl font-bold text-foreground">
                  Olá, {currentUser?.name.split(' ')[0] || 'Assistente'}!
                </Text>
                <View className="flex-row items-center mt-1">
                  <View
                    className="px-2 py-1 rounded-full mr-2"
                    style={{ backgroundColor: getRoleColor('assistant') + '20' }}
                  >
                    <Text style={{ color: getRoleColor('assistant') }} className="text-xs font-medium">
                      Assistente
                    </Text>
                  </View>
                  <Text className="text-muted text-sm">
                    {(() => {
                      const today = new Date();
                      const day = today.getDate().toString().padStart(2, '0');
                      const month = (today.getMonth() + 1).toString().padStart(2, '0');
                      const year = today.getFullYear();
                      return `${day}/${month}/${year}`;
                    })()}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                className="bg-primary rounded-full p-3 active:opacity-80"
                onPress={() => router.push('/recepcao')}
              >
                <IconSymbol name="person.badge.clock.fill" size={24} color={colors.background} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats do Assistente */}
          <View className="flex-row flex-wrap gap-3 mb-6">
            <View className="flex-1 min-w-[45%] bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <View
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <IconSymbol name="calendar" size={20} color={colors.primary} />
                </View>
                <Text className="text-muted text-sm">Agendamentos Hoje</Text>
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
                  style={{ backgroundColor: colors.warning + '20' }}
                >
                  <IconSymbol name="clock.fill" size={20} color={colors.warning} />
                </View>
                <Text className="text-muted text-sm">Pendentes</Text>
              </View>
              <Text className="text-2xl font-bold text-foreground">
                {todayStats.pendingAppointments}
              </Text>
              <Text className="text-muted text-xs">aguardando atendimento</Text>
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
                  <IconSymbol name="person.2.fill" size={20} color={colors.accent} />
                </View>
                <Text className="text-muted text-sm">Barbeiros Ativos</Text>
              </View>
              <Text className="text-2xl font-bold text-foreground">{activeBarbers}</Text>
            </View>
          </View>

          {/* Ações Rápidas do Assistente */}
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
                onPress={() => router.push('/recepcao')}
              >
                <IconSymbol name="person.badge.clock.fill" size={24} color={colors.foreground} />
                <Text className="text-foreground font-medium mt-1">
                  Recepção
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      );
    }

    // Dashboard do Gestor (padrão)
    return (
      <>
        {/* Header do Gestor */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-3xl font-bold text-foreground">
                {state.settings.barbershopName}
              </Text>
              <View className="flex-row items-center mt-1">
                {currentUser && (
                  <View
                    className="px-2 py-1 rounded-full mr-2"
                    style={{ backgroundColor: getRoleColor('manager') + '20' }}
                  >
                    <Text style={{ color: getRoleColor('manager') }} className="text-xs font-medium">
                      Gestor
                    </Text>
                  </View>
                )}
                <Text className="text-muted text-sm">
                  {(() => {
                    const today = new Date();
                    const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
                    const day = today.getDate().toString().padStart(2, '0');
                    const month = (today.getMonth() + 1).toString().padStart(2, '0');
                    const year = today.getFullYear();
                    return `${days[today.getDay()]}, ${day}/${month}/${year}`;
                  })()}
                </Text>
              </View>
            </View>
            {currentUser && (
              <TouchableOpacity
                className="bg-surface rounded-full p-3 border border-border active:opacity-80"
                onPress={() => router.push('/mais/usuarios')}
              >
                <IconSymbol name="person.circle" size={24} color={colors.foreground} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Stats Cards do Gestor */}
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

        {/* Quick Actions do Gestor */}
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
            <TouchableOpacity onPress={() => router.push('/(tabs)/equipe')}>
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
      </>
    );
  };

  return (
    <ScreenContainer className="px-4 pt-4">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderContent()}

        {/* Birthday Clients - Para todos os perfis com permissão */}
        {state.settings.birthdayBonusEnabled && (birthdayClients.today.length > 0 || birthdayClients.thisMonth.length > 0) && (
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-semibold text-foreground">
                🎂 Aniversários
              </Text>
              {hasPermission('view_clients') && (
                <TouchableOpacity onPress={() => router.push('/mais/clientes')}>
                  <Text style={{ color: colors.primary }} className="font-medium">
                    Ver clientes
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {birthdayClients.today.length > 0 && (
              <View className="bg-warning/10 rounded-2xl p-4 border border-warning/30 mb-3">
                <Text className="text-warning font-semibold mb-2">Hoje!</Text>
                {birthdayClients.today.map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    className="flex-row items-center py-2"
                    onPress={() => hasPermission('view_clients') && router.push(`/mais/cliente/${client.id}`)}
                  >
                    <View className="w-10 h-10 rounded-full bg-warning/20 items-center justify-center mr-3">
                      <Text className="text-lg">🎂</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{client.name}</Text>
                      <Text className="text-warning text-sm">Feliz Aniversário!</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {birthdayClients.thisMonth.length > 0 && (
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted font-medium mb-2">Este mês</Text>
                {birthdayClients.thisMonth.slice(0, 3).map((client) => (
                  <TouchableOpacity
                    key={client.id}
                    className="flex-row items-center py-2"
                    onPress={() => hasPermission('view_clients') && router.push(`/mais/cliente/${client.id}`)}
                  >
                    <View className="w-10 h-10 rounded-full bg-muted/20 items-center justify-center mr-3">
                      <Text className="text-lg">🎁</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium">{client.name}</Text>
                      <Text className="text-muted text-sm">
                        {formatBirthday(client.birthDate!)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Upcoming Appointments - Para todos os perfis */}
        <View className="mb-6">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-lg font-semibold text-foreground">
              {isBarber ? 'Meus Próximos Atendimentos' : 'Próximos Agendamentos'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/agenda')}>
              <Text style={{ color: colors.primary }} className="font-medium">
                Ver agenda
              </Text>
            </TouchableOpacity>
          </View>

          {upcomingAppointments.length === 0 ? (
            <View className="bg-surface rounded-2xl p-6 border border-border items-center">
              <IconSymbol name="calendar" size={40} color={colors.muted} />
              <Text className="text-muted text-center mt-3">
                {isBarber ? 'Nenhum atendimento pendente' : 'Nenhum agendamento próximo'}
              </Text>
              {hasPermission('create_appointment') && (
                <TouchableOpacity
                  className="mt-4 bg-primary px-6 py-2 rounded-full active:opacity-80"
                  onPress={() => router.push('/agenda/novo')}
                >
                  <Text className="text-background font-medium">
                    Agendar agora
                  </Text>
                </TouchableOpacity>
              )}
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
                      {!isBarber && (
                        <Text className="text-muted text-sm">
                          com {getBarberName(appointment.barberId)}
                        </Text>
                      )}
                    </View>
                    <View className="items-end">
                      <Text className="text-foreground font-medium">
                        {appointment.time}
                      </Text>
                      <Text className="text-muted text-sm">
                        {formatDate(appointment.date)}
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
