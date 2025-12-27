import { ScrollView, Text, View, TouchableOpacity, Alert, TextInput } from "react-native";
import { useState, useMemo } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId, formatCurrency } from "@/lib/data-context";
import { WaitlistEntry, WaitlistStatus, Appointment } from "@/types";
import {
  sortWaitlist,
  getStatusLabel,
  getStatusColor,
  getPriorityLabel,
  getPriorityColor,
  isEntryExpired,
  calculateWaitlistStats,
} from "@/lib/waitlist";
import { formatDateBR } from "@/lib/date-utils";
import { scheduleAppointmentNotification } from "@/lib/notifications";

type FilterStatus = 'all' | WaitlistStatus;

export default function GerenciarEsperaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Estatísticas
  const stats = useMemo(() => calculateWaitlistStats(state.waitlist), [state.waitlist]);

  // Filtrar e ordenar lista
  const filteredWaitlist = useMemo(() => {
    let list = [...state.waitlist];

    // Filtrar por status
    if (filterStatus !== 'all') {
      list = list.filter((entry) => entry.status === filterStatus);
    }

    // Filtrar por busca
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      list = list.filter((entry) => {
        const client = state.clients.find((c) => c.id === entry.clientId);
        return client?.name.toLowerCase().includes(query) || client?.phone.includes(query);
      });
    }

    return sortWaitlist(list);
  }, [state.waitlist, state.clients, filterStatus, searchQuery]);

  const getClientName = (clientId: string) => {
    return state.clients.find((c) => c.id === clientId)?.name || 'Cliente não encontrado';
  };

  const getClientPhone = (clientId: string) => {
    return state.clients.find((c) => c.id === clientId)?.phone || '';
  };

  const getBarberName = (barberId?: string) => {
    if (!barberId) return 'Qualquer';
    return state.barbers.find((b) => b.id === barberId)?.name || 'Não encontrado';
  };

  const getServiceNames = (serviceIds: string[]) => {
    return serviceIds
      .map((id) => state.services.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  // Verificar e atualizar entradas expiradas
  const checkExpiredEntries = () => {
    state.waitlist
      .filter((entry) => entry.status === 'waiting' && isEntryExpired(entry))
      .forEach((entry) => {
        dispatch({
          type: 'UPDATE_WAITLIST_ENTRY',
          payload: { ...entry, status: 'expired' },
        });
      });
  };

  // Executar verificação ao carregar
  useMemo(() => {
    checkExpiredEntries();
  }, []);

  // Notificar cliente
  const handleNotify = (entry: WaitlistEntry) => {
    Alert.alert(
      'Notificar Cliente',
      `Deseja notificar ${getClientName(entry.clientId)} que um horário está disponível?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Notificar',
          onPress: () => {
            dispatch({
              type: 'UPDATE_WAITLIST_ENTRY',
              payload: {
                ...entry,
                status: 'notified',
                notifiedAt: new Date().toISOString(),
              },
            });
            Alert.alert('Sucesso', 'Cliente notificado com sucesso!');
          },
        },
      ]
    );
  };

  // Converter em agendamento
  const handleConvert = (entry: WaitlistEntry) => {
    // Verificar se há barbeiros disponíveis
    const availableBarbers = state.barbers.filter((b) => b.isActive);
    if (availableBarbers.length === 0) {
      Alert.alert('Erro', 'Não há barbeiros disponíveis.');
      return;
    }

    const barberId = entry.barberId || availableBarbers[0].id;
    const time = entry.preferredTimeStart || '10:00';

    Alert.alert(
      'Converter em Agendamento',
      `Criar agendamento para ${getClientName(entry.clientId)}?\n\nData: ${formatDateBR(entry.preferredDate)}\nHorário: ${time}\nBarbeiro: ${getBarberName(barberId)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Criar Agendamento',
          onPress: () => {
            const totalPrice = entry.serviceIds.reduce((sum, id) => {
              const service = state.services.find((s) => s.id === id);
              return sum + (service?.price || 0);
            }, 0);

            const appointment: Appointment = {
              id: generateId(),
              clientId: entry.clientId,
              barberId,
              serviceIds: entry.serviceIds,
              date: entry.preferredDate,
              time,
              status: 'scheduled',
              totalPrice,
              notes: entry.notes,
              createdAt: new Date().toISOString(),
            };

            dispatch({ type: 'ADD_APPOINTMENT', payload: appointment });

            // Agendar notificações
            const client = state.clients.find((c) => c.id === entry.clientId);
            const barber = state.barbers.find((b) => b.id === barberId);
            const serviceNames = entry.serviceIds
              .map((id) => state.services.find((s) => s.id === id)?.name)
              .filter(Boolean)
              .join(', ');
            if (client && barber) {
              scheduleAppointmentNotification(
                appointment,
                client.name,
                barber.name,
                serviceNames
              );
            }

            // Atualizar entrada da lista
            dispatch({
              type: 'UPDATE_WAITLIST_ENTRY',
              payload: {
                ...entry,
                status: 'converted',
                convertedAppointmentId: appointment.id,
              },
            });

            Alert.alert('Sucesso', 'Agendamento criado com sucesso!', [
              { text: 'OK', onPress: () => router.push(`/agenda/${appointment.id}` as any) },
            ]);
          },
        },
      ]
    );
  };

  // Cancelar entrada
  const handleCancel = (entry: WaitlistEntry) => {
    Alert.alert(
      'Cancelar Entrada',
      `Deseja remover ${getClientName(entry.clientId)} da lista de espera?`,
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: () => {
            dispatch({
              type: 'UPDATE_WAITLIST_ENTRY',
              payload: { ...entry, status: 'cancelled' },
            });
          },
        },
      ]
    );
  };

  // Excluir entrada
  const handleDelete = (entry: WaitlistEntry) => {
    Alert.alert(
      'Excluir Entrada',
      'Deseja excluir permanentemente esta entrada?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_WAITLIST_ENTRY', payload: entry.id });
          },
        },
      ]
    );
  };

  const renderEntry = (entry: WaitlistEntry) => {
    const statusStyle = getStatusColor(entry.status);
    const priorityColor = getPriorityColor(entry.priority);
    const isActive = entry.status === 'waiting' || entry.status === 'notified';

    return (
      <View
        key={entry.id}
        className={`bg-surface rounded-xl p-4 border mb-3 ${
          isActive ? 'border-border' : 'border-border/50 opacity-70'
        }`}
      >
        {/* Header */}
        <View className="flex-row items-start justify-between mb-3">
          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <View
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: priorityColor }}
              />
              <Text className="text-foreground font-semibold">
                {getClientName(entry.clientId)}
              </Text>
            </View>
            <Text className="text-muted text-sm">{getClientPhone(entry.clientId)}</Text>
          </View>
          <View
            className="px-2 py-1 rounded-full"
            style={{ backgroundColor: statusStyle.bg }}
          >
            <Text style={{ color: statusStyle.text }} className="text-xs font-medium">
              {getStatusLabel(entry.status)}
            </Text>
          </View>
        </View>

        {/* Info */}
        <View className="flex-row flex-wrap gap-2 mb-3">
          <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
            <IconSymbol name="calendar" size={14} color={colors.muted} />
            <Text className="text-muted text-xs ml-1">
              {formatDateBR(entry.preferredDate)}
            </Text>
          </View>
          {entry.preferredTimeStart && (
            <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
              <IconSymbol name="clock.fill" size={14} color={colors.muted} />
              <Text className="text-muted text-xs ml-1">
                {entry.preferredTimeStart}
                {entry.preferredTimeEnd ? ` - ${entry.preferredTimeEnd}` : '+'}
              </Text>
            </View>
          )}
          <View className="bg-background px-2 py-1 rounded-lg flex-row items-center">
            <IconSymbol name="scissors" size={14} color={colors.muted} />
            <Text className="text-muted text-xs ml-1">
              {getBarberName(entry.barberId)}
            </Text>
          </View>
        </View>

        {/* Serviços */}
        <Text className="text-foreground text-sm mb-3">
          {getServiceNames(entry.serviceIds)}
        </Text>

        {/* Flexibilidade */}
        <View className="flex-row gap-2 mb-3">
          {entry.flexibleDate && (
            <View className="bg-success/10 px-2 py-1 rounded-lg">
              <Text className="text-success text-xs">Flexível na data</Text>
            </View>
          )}
          {entry.flexibleBarber && (
            <View className="bg-success/10 px-2 py-1 rounded-lg">
              <Text className="text-success text-xs">Flexível no barbeiro</Text>
            </View>
          )}
        </View>

        {/* Ações */}
        {isActive && (
          <View className="flex-row gap-2 pt-3 border-t border-border">
            {entry.status === 'waiting' && (
              <TouchableOpacity
                className="flex-1 py-2 rounded-xl items-center bg-primary/20"
                onPress={() => handleNotify(entry)}
              >
                <Text className="text-primary text-sm font-medium">Notificar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              className="flex-1 py-2 rounded-xl items-center bg-success/20"
              onPress={() => handleConvert(entry)}
            >
              <Text className="text-success text-sm font-medium">Agendar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 py-2 rounded-xl items-center bg-error/20"
              onPress={() => handleCancel(entry)}
            >
              <Text className="text-error text-sm font-medium">Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isActive && (
          <View className="flex-row justify-end pt-3 border-t border-border">
            <TouchableOpacity
              className="px-4 py-2 rounded-xl bg-muted/20"
              onPress={() => handleDelete(entry)}
            >
              <Text className="text-muted text-sm">Excluir</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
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
          title: 'Lista de Espera',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Estatísticas */}
          <View className="flex-row flex-wrap gap-2 mb-4">
            <View className="bg-surface rounded-xl p-3 flex-1 min-w-[100px] border border-border">
              <Text className="text-muted text-xs">Aguardando</Text>
              <Text className="text-foreground font-bold text-xl">{stats.waiting}</Text>
            </View>
            <View className="bg-surface rounded-xl p-3 flex-1 min-w-[100px] border border-border">
              <Text className="text-muted text-xs">Notificados</Text>
              <Text className="text-primary font-bold text-xl">{stats.notified}</Text>
            </View>
            <View className="bg-surface rounded-xl p-3 flex-1 min-w-[100px] border border-border">
              <Text className="text-muted text-xs">Convertidos</Text>
              <Text className="text-success font-bold text-xl">{stats.converted}</Text>
            </View>
            <View className="bg-surface rounded-xl p-3 flex-1 min-w-[100px] border border-border">
              <Text className="text-muted text-xs">Taxa Conversão</Text>
              <Text className="text-foreground font-bold text-xl">
                {stats.conversionRate.toFixed(0)}%
              </Text>
            </View>
          </View>

          {/* Busca */}
          <View className="mb-4">
            <TextInput
              className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
              placeholder="Buscar por nome ou telefone..."
              placeholderTextColor={colors.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Filtros */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 -mx-4 px-4">
            <View className="flex-row gap-2">
              {(['all', 'waiting', 'notified', 'converted', 'expired', 'cancelled'] as FilterStatus[]).map(
                (status) => (
                  <TouchableOpacity
                    key={status}
                    className={`px-4 py-2 rounded-full border ${
                      filterStatus === status
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setFilterStatus(status)}
                  >
                    <Text
                      className={`text-sm ${
                        filterStatus === status ? 'text-background font-medium' : 'text-foreground'
                      }`}
                    >
                      {status === 'all' ? 'Todos' : getStatusLabel(status)}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>
          </ScrollView>

          {/* Lista */}
          {filteredWaitlist.length > 0 ? (
            filteredWaitlist.map(renderEntry)
          ) : (
            <View className="items-center justify-center py-12">
              <IconSymbol name="clock.fill" size={64} color={colors.muted} />
              <Text className="text-muted text-lg mt-4 text-center">
                Nenhuma entrada na lista de espera
              </Text>
              <TouchableOpacity
                className="bg-primary px-6 py-3 rounded-xl mt-6"
                onPress={() => router.push('/agenda/lista-espera' as any)}
              >
                <Text className="text-background font-semibold">Adicionar à Lista</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Botão Adicionar */}
          {filteredWaitlist.length > 0 && (
            <TouchableOpacity
              className="bg-primary py-4 rounded-xl items-center mb-8 mt-4"
              onPress={() => router.push('/agenda/lista-espera' as any)}
            >
              <Text className="text-background font-semibold">
                Adicionar à Lista de Espera
              </Text>
            </TouchableOpacity>
          )}

          <View className="h-8" />
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
