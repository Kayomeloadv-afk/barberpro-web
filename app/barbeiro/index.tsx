import { useMemo } from "react";
import { View, Text, ScrollView, Image } from "react-native";
import { Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth-context";

export default function BarbeiroDashboardScreen() {
  const colors = useColors();
  const { state } = useData();
  const { currentUser } = useAuth();

  // Encontrar o barbeiro associado ao usuário
  const barber = useMemo(() => {
    if (!currentUser?.barberId) return null;
    return state.barbers.find((b) => b.id === currentUser.barberId);
  }, [currentUser, state.barbers]);

  // Estatísticas do barbeiro
  const stats = useMemo(() => {
    if (!barber) return { todayAppointments: 0, monthRevenue: 0, monthCommission: 0, completedToday: 0 };

    const today = new Date().toISOString().split('T')[0];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    // Agendamentos de hoje
    const todayAppointments = state.appointments.filter(
      (a) => a.barberId === barber.id && a.date === today && a.status !== 'cancelled'
    );

    // Agendamentos concluídos hoje
    const completedToday = todayAppointments.filter((a) => a.status === 'completed').length;

    // Receita do mês (agendamentos concluídos)
    const monthAppointments = state.appointments.filter((a) => {
      const appointmentDate = new Date(a.date);
      return (
        a.barberId === barber.id &&
        a.status === 'completed' &&
        appointmentDate.getMonth() === currentMonth &&
        appointmentDate.getFullYear() === currentYear
      );
    });

    const monthRevenue = monthAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
    const monthCommission = monthRevenue * (barber.commissionRate / 100);

    return {
      todayAppointments: todayAppointments.length,
      monthRevenue,
      monthCommission,
      completedToday,
    };
  }, [barber, state.appointments]);

  // Próximos agendamentos de hoje
  const upcomingAppointments = useMemo(() => {
    if (!barber) return [];
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    return state.appointments
      .filter(
        (a) =>
          a.barberId === barber.id &&
          a.date === today &&
          a.status !== 'cancelled' &&
          a.status !== 'completed' &&
          a.time >= currentTime
      )
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 5);
  }, [barber, state.appointments]);

  // Histórico recente
  const recentHistory = useMemo(() => {
    if (!barber) return [];
    return state.appointments
      .filter((a) => a.barberId === barber.id && a.status === 'completed')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
  }, [barber, state.appointments]);

  const formatCurrency = (value: number) => {
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
  };

  if (!barber) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ScreenContainer className="p-6">
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="person.fill" size={64} color={colors.muted} />
            <Text className="text-foreground text-xl font-semibold mt-4">
              Perfil não encontrado
            </Text>
            <Text className="text-muted text-center mt-2">
              Seu usuário não está vinculado a um barbeiro.
            </Text>
          </View>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenContainer className="p-6">
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header com foto e nome */}
          <View className="items-center mb-6">
            {barber.photoUrl ? (
              <Image
                source={{ uri: barber.photoUrl }}
                className="w-24 h-24 rounded-full mb-3"
              />
            ) : (
              <View className="w-24 h-24 rounded-full bg-primary/10 items-center justify-center mb-3">
                <IconSymbol name="person.fill" size={40} color={colors.primary} />
              </View>
            )}
            <Text className="text-foreground text-2xl font-bold">{barber.name}</Text>
            <Text className="text-muted">Barbeiro</Text>
          </View>

          {/* Cards de estatísticas */}
          <View className="flex-row gap-3 mb-6">
            <View className="flex-1 bg-primary/10 rounded-2xl p-4">
              <Text className="text-primary text-sm">Hoje</Text>
              <Text className="text-foreground text-2xl font-bold">
                {stats.completedToday}/{stats.todayAppointments}
              </Text>
              <Text className="text-muted text-xs">atendimentos</Text>
            </View>
            <View className="flex-1 bg-success/10 rounded-2xl p-4">
              <Text className="text-success text-sm">Comissão Mês</Text>
              <Text className="text-foreground text-2xl font-bold">
                {formatCurrency(stats.monthCommission)}
              </Text>
              <Text className="text-muted text-xs">{barber.commissionRate}% de {formatCurrency(stats.monthRevenue)}</Text>
            </View>
          </View>

          {/* Próximos agendamentos */}
          <View className="mb-6">
            <Text className="text-foreground text-lg font-semibold mb-3">
              Próximos Atendimentos
            </Text>
            {upcomingAppointments.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 items-center border border-border">
                <IconSymbol name="calendar" size={32} color={colors.muted} />
                <Text className="text-muted mt-2">Nenhum atendimento pendente</Text>
              </View>
            ) : (
              <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                {upcomingAppointments.map((appointment, index) => {
                  const client = state.clients.find((c) => c.id === appointment.clientId);
                  const services = appointment.serviceIds
                    .map((id) => state.services.find((s) => s.id === id)?.name)
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <View
                      key={appointment.id}
                      className={`p-4 flex-row items-center ${
                        index < upcomingAppointments.length - 1 ? 'border-b border-border' : ''
                      }`}
                    >
                      <View className="w-16 items-center">
                        <Text className="text-primary text-lg font-bold">{appointment.time}</Text>
                      </View>
                      <View className="flex-1 ml-3">
                        <Text className="text-foreground font-medium">
                          {client?.name || 'Cliente'}
                        </Text>
                        <Text className="text-muted text-sm" numberOfLines={1}>
                          {services}
                        </Text>
                      </View>
                      <Text className="text-foreground font-semibold">
                        {formatCurrency(appointment.totalPrice)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Histórico recente */}
          <View className="mb-6">
            <Text className="text-foreground text-lg font-semibold mb-3">
              Histórico Recente
            </Text>
            {recentHistory.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 items-center border border-border">
                <IconSymbol name="clock" size={32} color={colors.muted} />
                <Text className="text-muted mt-2">Nenhum atendimento realizado</Text>
              </View>
            ) : (
              <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                {recentHistory.map((appointment, index) => {
                  const client = state.clients.find((c) => c.id === appointment.clientId);
                  const date = new Date(appointment.date);
                  const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;

                  return (
                    <View
                      key={appointment.id}
                      className={`p-4 flex-row items-center ${
                        index < recentHistory.length - 1 ? 'border-b border-border' : ''
                      }`}
                    >
                      <View className="w-16 items-center">
                        <Text className="text-muted text-sm">{formattedDate}</Text>
                        <Text className="text-foreground font-medium">{appointment.time}</Text>
                      </View>
                      <View className="flex-1 ml-3">
                        <Text className="text-foreground font-medium">
                          {client?.name || 'Cliente'}
                        </Text>
                      </View>
                      <View className="items-end">
                        <Text className="text-foreground font-semibold">
                          {formatCurrency(appointment.totalPrice)}
                        </Text>
                        <Text className="text-success text-xs">
                          +{formatCurrency(appointment.totalPrice * (barber.commissionRate / 100))}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
