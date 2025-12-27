import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Switch } from "react-native";
import { useState, useMemo } from "react";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { WaitlistEntry, WaitlistPriority } from "@/types";
import {
  calculateExpirationDate,
  determinePriority,
  countActiveEntriesByClient,
} from "@/lib/waitlist";
import { formatDateBR } from "@/lib/date-utils";

export default function ListaEsperaScreen() {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; barberId?: string }>();
  const { state, dispatch } = useData();

  // Estados do formulário
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [selectedBarberId, setSelectedBarberId] = useState<string>(params.barberId || '');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [preferredDate, setPreferredDate] = useState<string>(params.date || new Date().toISOString().split('T')[0]);
  const [preferredTimeStart, setPreferredTimeStart] = useState<string>('');
  const [preferredTimeEnd, setPreferredTimeEnd] = useState<string>('');
  const [flexibleDate, setFlexibleDate] = useState<boolean>(true);
  const [flexibleBarber, setFlexibleBarber] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filtrar clientes pela busca
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return state.clients.slice(0, 10);
    const query = searchQuery.toLowerCase();
    return state.clients.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.includes(query)
    ).slice(0, 10);
  }, [state.clients, searchQuery]);

  // Cliente selecionado
  const selectedClient = state.clients.find((c) => c.id === selectedClientId);

  // Calcular prioridade do cliente
  const clientPriority = useMemo((): WaitlistPriority => {
    if (!selectedClient) return 'normal';
    const totalAppointments = state.appointments.filter(
      (apt) => apt.clientId === selectedClientId && apt.status === 'completed'
    ).length;
    return determinePriority(selectedClient, totalAppointments);
  }, [selectedClient, state.appointments, selectedClientId]);

  // Verificar se cliente já está na lista de espera
  const activeEntriesCount = useMemo(() => {
    if (!selectedClientId) return 0;
    return countActiveEntriesByClient(state.waitlist, selectedClientId);
  }, [state.waitlist, selectedClientId]);

  // Calcular preço total
  const totalPrice = useMemo(() => {
    return selectedServiceIds.reduce((sum, id) => {
      const service = state.services.find((s) => s.id === id);
      return sum + (service?.price || 0);
    }, 0);
  }, [selectedServiceIds, state.services]);

  const handleSave = () => {
    if (!selectedClientId) {
      Alert.alert('Erro', 'Selecione um cliente.');
      return;
    }

    if (selectedServiceIds.length === 0) {
      Alert.alert('Erro', 'Selecione pelo menos um serviço.');
      return;
    }

    if (!preferredDate) {
      Alert.alert('Erro', 'Selecione a data preferida.');
      return;
    }

    // Verificar limite de entradas ativas
    if (activeEntriesCount >= 3) {
      Alert.alert(
        'Limite Atingido',
        'Este cliente já possui 3 entradas ativas na lista de espera.'
      );
      return;
    }

    const entry: WaitlistEntry = {
      id: generateId(),
      clientId: selectedClientId,
      barberId: selectedBarberId || undefined,
      serviceIds: selectedServiceIds,
      preferredDate,
      preferredTimeStart: preferredTimeStart || undefined,
      preferredTimeEnd: preferredTimeEnd || undefined,
      flexibleDate,
      flexibleBarber,
      status: 'waiting',
      priority: clientPriority,
      notes: notes || undefined,
      expiresAt: calculateExpirationDate(preferredDate),
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_WAITLIST_ENTRY', payload: entry });

    Alert.alert(
      'Sucesso',
      `${selectedClient?.name} foi adicionado à lista de espera.\n\nPrioridade: ${
        clientPriority === 'vip' ? 'VIP' : clientPriority === 'high' ? 'Alta' : 'Normal'
      }`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  // Gerar datas para seleção (próximos 14 dias)
  const availableDates = useMemo(() => {
    const dates: { date: string; label: string }[] = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dates.push({
        date: dateStr,
        label: formatDateBR(dateStr),
      });
    }
    return dates;
  }, []);

  // Horários disponíveis
  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 8; h <= 20; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
      if (h < 20) slots.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return slots;
  }, []);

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
          {/* Info Card */}
          <View className="bg-primary/10 rounded-xl p-4 mb-6 flex-row items-start">
            <IconSymbol name="clock.fill" size={24} color={colors.primary} />
            <View className="ml-3 flex-1">
              <Text className="text-foreground font-medium mb-1">
                Lista de Espera
              </Text>
              <Text className="text-muted text-sm">
                Cadastre o cliente na fila para ser notificado quando um horário ficar disponível.
              </Text>
            </View>
          </View>

          {/* Seleção de Cliente */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Cliente *</Text>
            
            {!selectedClient ? (
              <>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground mb-3"
                  placeholder="Buscar cliente por nome ou telefone..."
                  placeholderTextColor={colors.muted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                
                <View className="bg-surface rounded-xl border border-border">
                  {filteredClients.map((client, index) => (
                    <TouchableOpacity
                      key={client.id}
                      className={`p-4 flex-row items-center justify-between ${
                        index < filteredClients.length - 1 ? 'border-b border-border' : ''
                      }`}
                      onPress={() => {
                        setSelectedClientId(client.id);
                        setSearchQuery('');
                      }}
                    >
                      <View>
                        <Text className="text-foreground font-medium">{client.name}</Text>
                        <Text className="text-muted text-sm">{client.phone}</Text>
                      </View>
                      <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                    </TouchableOpacity>
                  ))}
                  {filteredClients.length === 0 && (
                    <View className="p-4 items-center">
                      <Text className="text-muted">Nenhum cliente encontrado</Text>
                    </View>
                  )}
                </View>
              </>
            ) : (
              <View className="bg-surface rounded-xl p-4 border border-border flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <View className="w-12 h-12 rounded-full bg-primary/20 items-center justify-center">
                    <Text className="text-primary font-bold text-lg">
                      {selectedClient.name.charAt(0)}
                    </Text>
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-foreground font-medium">{selectedClient.name}</Text>
                    <Text className="text-muted text-sm">{selectedClient.phone}</Text>
                    {activeEntriesCount > 0 && (
                      <Text className="text-warning text-xs mt-1">
                        {activeEntriesCount} entrada(s) ativa(s) na lista
                      </Text>
                    )}
                  </View>
                  <View className={`px-2 py-1 rounded-full ${
                    clientPriority === 'vip' ? 'bg-purple-100' :
                    clientPriority === 'high' ? 'bg-warning/20' : 'bg-muted/20'
                  }`}>
                    <Text className={`text-xs font-medium ${
                      clientPriority === 'vip' ? 'text-purple-600' :
                      clientPriority === 'high' ? 'text-warning' : 'text-muted'
                    }`}>
                      {clientPriority === 'vip' ? 'VIP' : clientPriority === 'high' ? 'Alta' : 'Normal'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  className="ml-2 p-2"
                  onPress={() => setSelectedClientId('')}
                >
                  <IconSymbol name="xmark" size={20} color={colors.muted} />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Seleção de Serviços */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Serviços *</Text>
            <View className="bg-surface rounded-xl border border-border">
              {state.services.filter((s) => s.isActive).map((service, index, arr) => (
                <TouchableOpacity
                  key={service.id}
                  className={`p-4 flex-row items-center justify-between ${
                    index < arr.length - 1 ? 'border-b border-border' : ''
                  }`}
                  onPress={() => toggleService(service.id)}
                >
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{service.name}</Text>
                    <Text className="text-muted text-sm">
                      R$ {service.price.toFixed(2)} • {service.duration} min
                    </Text>
                  </View>
                  <View className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                    selectedServiceIds.includes(service.id)
                      ? 'bg-primary border-primary'
                      : 'border-border'
                  }`}>
                    {selectedServiceIds.includes(service.id) && (
                      <IconSymbol name="checkmark" size={14} color={colors.background} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
            {selectedServiceIds.length > 0 && (
              <Text className="text-primary font-medium mt-2 text-right">
                Total: R$ {totalPrice.toFixed(2)}
              </Text>
            )}
          </View>

          {/* Data Preferida */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Data Preferida *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 px-4">
              <View className="flex-row gap-2">
                {availableDates.map((item) => (
                  <TouchableOpacity
                    key={item.date}
                    className={`px-4 py-3 rounded-xl border ${
                      preferredDate === item.date
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setPreferredDate(item.date)}
                  >
                    <Text className={`text-sm font-medium ${
                      preferredDate === item.date ? 'text-background' : 'text-foreground'
                    }`}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Horário Preferido */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Horário Preferido (opcional)</Text>
            <View className="flex-row gap-4">
              <View className="flex-1">
                <Text className="text-muted text-sm mb-2">A partir de</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2">
                    <TouchableOpacity
                      className={`px-3 py-2 rounded-lg border ${
                        !preferredTimeStart ? 'bg-primary border-primary' : 'bg-surface border-border'
                      }`}
                      onPress={() => setPreferredTimeStart('')}
                    >
                      <Text className={`text-sm ${!preferredTimeStart ? 'text-background' : 'text-foreground'}`}>
                        Qualquer
                      </Text>
                    </TouchableOpacity>
                    {timeSlots.slice(0, 12).map((time) => (
                      <TouchableOpacity
                        key={`start-${time}`}
                        className={`px-3 py-2 rounded-lg border ${
                          preferredTimeStart === time ? 'bg-primary border-primary' : 'bg-surface border-border'
                        }`}
                        onPress={() => setPreferredTimeStart(time)}
                      >
                        <Text className={`text-sm ${preferredTimeStart === time ? 'text-background' : 'text-foreground'}`}>
                          {time}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
            <View className="mt-3">
              <Text className="text-muted text-sm mb-2">Até</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    className={`px-3 py-2 rounded-lg border ${
                      !preferredTimeEnd ? 'bg-primary border-primary' : 'bg-surface border-border'
                    }`}
                    onPress={() => setPreferredTimeEnd('')}
                  >
                    <Text className={`text-sm ${!preferredTimeEnd ? 'text-background' : 'text-foreground'}`}>
                      Qualquer
                    </Text>
                  </TouchableOpacity>
                  {timeSlots.slice(12).map((time) => (
                    <TouchableOpacity
                      key={`end-${time}`}
                      className={`px-3 py-2 rounded-lg border ${
                        preferredTimeEnd === time ? 'bg-primary border-primary' : 'bg-surface border-border'
                      }`}
                      onPress={() => setPreferredTimeEnd(time)}
                    >
                      <Text className={`text-sm ${preferredTimeEnd === time ? 'text-background' : 'text-foreground'}`}>
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>

          {/* Barbeiro Preferido */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Barbeiro Preferido (opcional)</Text>
            <View className="bg-surface rounded-xl border border-border">
              <TouchableOpacity
                className={`p-4 flex-row items-center justify-between border-b border-border`}
                onPress={() => setSelectedBarberId('')}
              >
                <Text className="text-foreground">Qualquer barbeiro disponível</Text>
                <View className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                  !selectedBarberId ? 'bg-primary border-primary' : 'border-border'
                }`}>
                  {!selectedBarberId && (
                    <IconSymbol name="checkmark" size={14} color={colors.background} />
                  )}
                </View>
              </TouchableOpacity>
              {state.barbers.filter((b) => b.isActive).map((barber, index, arr) => (
                <TouchableOpacity
                  key={barber.id}
                  className={`p-4 flex-row items-center justify-between ${
                    index < arr.length - 1 ? 'border-b border-border' : ''
                  }`}
                  onPress={() => setSelectedBarberId(barber.id)}
                >
                  <Text className="text-foreground">{barber.name}</Text>
                  <View className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                    selectedBarberId === barber.id ? 'bg-primary border-primary' : 'border-border'
                  }`}>
                    {selectedBarberId === barber.id && (
                      <IconSymbol name="checkmark" size={14} color={colors.background} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Opções de Flexibilidade */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Flexibilidade</Text>
            <View className="bg-surface rounded-xl border border-border p-4">
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">Aceita outras datas</Text>
                  <Text className="text-muted text-sm">Até 3 dias antes ou depois</Text>
                </View>
                <Switch
                  value={flexibleDate}
                  onValueChange={setFlexibleDate}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.background}
                />
              </View>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">Aceita outro barbeiro</Text>
                  <Text className="text-muted text-sm">Se o preferido não estiver disponível</Text>
                </View>
                <Switch
                  value={flexibleBarber}
                  onValueChange={setFlexibleBarber}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.background}
                />
              </View>
            </View>
          </View>

          {/* Observações */}
          <View className="mb-6">
            <Text className="text-foreground font-semibold mb-3">Observações (opcional)</Text>
            <TextInput
              className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground min-h-[100px]"
              placeholder="Alguma preferência ou informação adicional..."
              placeholderTextColor={colors.muted}
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* Botão Salvar */}
          <TouchableOpacity
            className="bg-primary py-4 rounded-xl items-center mb-8"
            onPress={handleSave}
          >
            <Text className="text-background font-semibold text-lg">
              Adicionar à Lista de Espera
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
