import { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image } from "react-native";
import { Stack, useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth-context";

export default function RecepcaoDashboardScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();
  const { currentUser } = useAuth();

  const today = new Date().toISOString().split('T')[0];

  // Estatísticas do dia
  const stats = useMemo(() => {
    const todayAppointments = state.appointments.filter(
      (a) => a.date === today && a.status !== 'cancelled'
    );

    const completed = todayAppointments.filter((a) => a.status === 'completed').length;
    const scheduled = todayAppointments.filter((a) => a.status === 'scheduled').length;
    const confirmed = todayAppointments.filter((a) => a.status === 'confirmed').length;

    const revenue = todayAppointments
      .filter((a) => a.status === 'completed')
      .reduce((sum, a) => sum + a.totalPrice, 0);

    return {
      total: todayAppointments.length,
      completed,
      scheduled,
      confirmed,
      revenue,
    };
  }, [state.appointments, today]);

  // Próximos agendamentos
  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    return state.appointments
      .filter(
        (a) =>
          a.date === today &&
          a.status !== 'cancelled' &&
          a.status !== 'completed'
      )
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 10);
  }, [state.appointments, today]);

  // Barbeiros disponíveis
  const barbersStatus = useMemo(() => {
    return state.barbers
      .filter((b) => b.isActive)
      .map((barber) => {
        const barberAppointments = state.appointments.filter(
          (a) => a.barberId === barber.id && a.date === today && a.status !== 'cancelled'
        );
        const completed = barberAppointments.filter((a) => a.status === 'completed').length;
        const total = barberAppointments.length;

        // Verificar se está ocupado agora
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        // Calcular duração total dos serviços
        const currentAppointment = barberAppointments.find((a) => {
          const serviceDuration = a.serviceIds.reduce((sum, id) => {
            const service = state.services.find((s) => s.id === id);
            return sum + (service?.duration || 30);
          }, 0);
          const endTime = calculateEndTime(a.time, serviceDuration);
          return a.time <= currentTime && endTime > currentTime && a.status !== 'completed';
        });

        return {
          ...barber,
          completed,
          total,
          isBusy: !!currentAppointment,
          currentClient: currentAppointment
            ? state.clients.find((c) => c.id === currentAppointment.clientId)?.name
            : null,
        };
      });
  }, [state.barbers, state.appointments, state.clients, today]);

  const calculateEndTime = (startTime: string, duration: number) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (value: number) => {
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenContainer className="p-6">
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View className="flex-row justify-between items-center mb-6">
            <View>
              <Text className="text-foreground text-2xl font-bold">Recepção</Text>
              <Text className="text-muted">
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
            {state.settings.logoUrl && (
              <Image
                source={{ uri: state.settings.logoUrl }}
                className="w-12 h-12 rounded-xl"
              />
            )}
          </View>

          {/* Ações rápidas */}
          <View className="flex-row gap-3 mb-6">
            <TouchableOpacity
              className="flex-1 bg-primary rounded-2xl p-4 items-center active:opacity-80"
              onPress={() => router.push('/agenda/novo')}
            >
              <IconSymbol name="plus.circle.fill" size={28} color="#fff" />
              <Text className="text-background font-semibold mt-2">Novo Agendamento</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-surface rounded-2xl p-4 items-center border border-border active:opacity-80"
              onPress={() => router.push('/mais/clientes')}
            >
              <IconSymbol name="person.fill" size={28} color={colors.primary} />
              <Text className="text-foreground font-semibold mt-2">Clientes</Text>
            </TouchableOpacity>
          </View>

          {/* Cards de estatísticas */}
          <View className="flex-row gap-3 mb-6">
            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-muted text-sm">Agendamentos</Text>
              <Text className="text-foreground text-2xl font-bold">
                {stats.completed}/{stats.total}
              </Text>
              <Text className="text-muted text-xs">concluídos</Text>
            </View>
            <View className="flex-1 bg-success/10 rounded-2xl p-4">
              <Text className="text-success text-sm">Faturamento</Text>
              <Text className="text-foreground text-2xl font-bold">
                {formatCurrency(stats.revenue)}
              </Text>
              <Text className="text-muted text-xs">hoje</Text>
            </View>
          </View>

          {/* Status dos barbeiros */}
          <View className="mb-6">
            <Text className="text-foreground text-lg font-semibold mb-3">
              Barbeiros
            </Text>
            <View className="bg-surface rounded-2xl border border-border overflow-hidden">
              {barbersStatus.map((barber, index) => (
                <View
                  key={barber.id}
                  className={`p-4 flex-row items-center ${
                    index < barbersStatus.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  {barber.photoUrl ? (
                    <Image
                      source={{ uri: barber.photoUrl }}
                      className="w-12 h-12 rounded-full"
                    />
                  ) : (
                    <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center">
                      <IconSymbol name="person.fill" size={24} color={colors.primary} />
                    </View>
                  )}
                  <View className="flex-1 ml-3">
                    <Text className="text-foreground font-medium">{barber.name}</Text>
                    {barber.isBusy ? (
                      <Text className="text-warning text-sm">
                        Atendendo: {barber.currentClient}
                      </Text>
                    ) : (
                      <Text className="text-success text-sm">Disponível</Text>
                    )}
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground font-semibold">
                      {barber.completed}/{barber.total}
                    </Text>
                    <Text className="text-muted text-xs">atendimentos</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Próximos agendamentos */}
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-foreground text-lg font-semibold">
                Próximos Atendimentos
              </Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/agenda')}>
                <Text className="text-primary font-medium">Ver todos</Text>
              </TouchableOpacity>
            </View>
            {upcomingAppointments.length === 0 ? (
              <View className="bg-surface rounded-2xl p-6 items-center border border-border">
                <IconSymbol name="calendar" size={32} color={colors.muted} />
                <Text className="text-muted mt-2">Nenhum atendimento pendente</Text>
              </View>
            ) : (
              <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                {upcomingAppointments.map((appointment, index) => {
                  const client = state.clients.find((c) => c.id === appointment.clientId);
                  const barber = state.barbers.find((b) => b.id === appointment.barberId);
                  const services = appointment.serviceIds
                    .map((id) => state.services.find((s) => s.id === id)?.name)
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <TouchableOpacity
                      key={appointment.id}
                      className={`p-4 flex-row items-center active:opacity-80 ${
                        index < upcomingAppointments.length - 1 ? 'border-b border-border' : ''
                      }`}
                      onPress={() => router.push(`/agenda/${appointment.id}`)}
                    >
                      <View className="w-14 items-center">
                        <Text className="text-primary text-lg font-bold">{appointment.time}</Text>
                      </View>
                      <View className="flex-1 ml-3">
                        <Text className="text-foreground font-medium">
                          {client?.name || 'Cliente'}
                        </Text>
                        <Text className="text-muted text-sm" numberOfLines={1}>
                          {barber?.name} • {services}
                        </Text>
                      </View>
                      <View className="items-end">
                        <View
                          className={`px-2 py-1 rounded-full ${
                            appointment.status === 'confirmed'
                              ? 'bg-success/10'
                              : 'bg-warning/10'
                          }`}
                        >
                          <Text
                            className={`text-xs font-medium ${
                              appointment.status === 'confirmed'
                                ? 'text-success'
                                : 'text-warning'
                            }`}
                          >
                            {appointment.status === 'confirmed' ? 'Confirmado' : 'Pendente'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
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
