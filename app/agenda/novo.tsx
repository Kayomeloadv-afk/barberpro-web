import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useMemo } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId, formatCurrency } from "@/lib/data-context";
import { Appointment, Client, Barber, Service, RecurringAppointment, RecurrenceInterval } from "@/types";
import { scheduleAppointmentNotification } from "@/lib/notifications";
import {
  prepareAppointmentData,
  generateConfirmationMessage,
  openWhatsApp,
} from '@/lib/whatsapp';
import {
  getRecurrenceOptions,
  generateRecurringAppointments,
  getIntervalLabel,
} from '@/lib/recurring';

export default function NovoAgendamentoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const params = useLocalSearchParams<{ date?: string }>();
  const [selectedDate, setSelectedDate] = useState(() => {
    // Se uma data ISO foi passada via query param, usar ela
    if (params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
      const [year, month, day] = params.date.split('-');
      return `${day}/${month}/${year}`;
    }
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
  });
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  
  // Recurrence states
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState<RecurrenceInterval>('biweekly');
  const [recurrenceCount, setRecurrenceCount] = useState(4); // Gerar 4 agendamentos por padrão
  const recurrenceOptions = getRecurrenceOptions();

  const activeBarbers = state.barbers.filter((b) => b.isActive);
  const activeServices = state.services.filter((s) => s.isActive);

  const totalPrice = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + s.price, 0);
  }, [selectedServices]);

  const totalDuration = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + s.duration, 0);
  }, [selectedServices]);

  // Convert DD/MM/YYYY to YYYY-MM-DD
  const parseDateBR = (dateStr: string): string => {
    const parts = dateStr.split('/');
    if (parts.length === 3 && parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    // Fallback: if already ISO format
    if (dateStr.includes('-') && dateStr.length === 10) return dateStr;
    return new Date().toISOString().split('T')[0];
  };

  const selectedDateISO = useMemo(() => parseDateBR(selectedDate), [selectedDate]);

  const availableTimes = useMemo(() => {
    const times: string[] = [];
    const [openHour] = state.settings.openTime.split(':').map(Number);
    const [closeHour] = state.settings.closeTime.split(':').map(Number);

    for (let hour = openHour; hour < closeHour; hour++) {
      times.push(`${hour.toString().padStart(2, '0')}:00`);
      times.push(`${hour.toString().padStart(2, '0')}:30`);
    }

    // Filter out times that are already booked for the selected barber
    if (selectedBarber && selectedDateISO) {
      const bookedTimes = state.appointments
        .filter(
          (a) =>
            a.barberId === selectedBarber.id &&
            a.date === selectedDateISO &&
            a.status !== 'cancelled'
        )
        .map((a) => a.time);

      return times.filter((t) => !bookedTimes.includes(t));
    }

    return times;
  }, [state.settings, state.appointments, selectedBarber, selectedDateISO]);

  const toggleService = (service: Service) => {
    if (selectedServices.find((s) => s.id === service.id)) {
      setSelectedServices(selectedServices.filter((s) => s.id !== service.id));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  const handleCreateClient = () => {
    if (!newClientName.trim()) {
      Alert.alert('Erro', 'Digite o nome do cliente');
      return;
    }

    const newClient: Client = {
      id: generateId(),
      name: newClientName.trim(),
      phone: newClientPhone.trim(),
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_CLIENT', payload: newClient });
    setSelectedClient(newClient);
    setShowNewClientForm(false);
    setNewClientName('');
    setNewClientPhone('');
  };

  const handleSave = () => {
    if (!selectedClient) {
      Alert.alert('Erro', 'Selecione um cliente');
      return;
    }
    if (!selectedBarber) {
      Alert.alert('Erro', 'Selecione um barbeiro');
      return;
    }
    if (selectedServices.length === 0) {
      Alert.alert('Erro', 'Selecione pelo menos um serviço');
      return;
    }
    if (!selectedTime) {
      Alert.alert('Erro', 'Selecione um horário');
      return;
    }

    const serviceNames = selectedServices.map((s) => s.name).join(', ');

    if (isRecurring) {
      // Create recurring appointment series
      const recurringId = generateId();
      const selectedDateObj = new Date(selectedDateISO);
      
      const recurring: RecurringAppointment = {
        id: recurringId,
        clientId: selectedClient.id,
        barberId: selectedBarber.id,
        serviceIds: selectedServices.map((s) => s.id),
        time: selectedTime,
        dayOfWeek: selectedDateObj.getDay(),
        interval: recurrenceInterval,
        totalPrice,
        notes: notes.trim() || undefined,
        startDate: selectedDateISO,
        isActive: true,
        createdAt: new Date().toISOString(),
      };

      dispatch({ type: 'ADD_RECURRING_APPOINTMENT', payload: recurring });

      // Generate the recurring appointments
      const appointments = generateRecurringAppointments(
        recurring,
        recurrenceCount,
        state.appointments,
        generateId
      );

      // Add all generated appointments
      appointments.forEach((apt) => {
        dispatch({ type: 'ADD_APPOINTMENT', payload: apt });
        scheduleAppointmentNotification(
          apt,
          selectedClient.name,
          selectedBarber.name,
          serviceNames
        ).catch(console.error);
      });

      Alert.alert(
        'Série Recorrente Criada!',
        `${appointments.length} agendamentos foram criados (${getIntervalLabel(recurrenceInterval)}).`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } else {
      // Create single appointment
      const newAppointment: Appointment = {
        id: generateId(),
        clientId: selectedClient.id,
        barberId: selectedBarber.id,
        serviceIds: selectedServices.map((s) => s.id),
        date: selectedDateISO,
        time: selectedTime,
        status: 'scheduled',
        totalPrice,
        notes: notes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      dispatch({ type: 'ADD_APPOINTMENT', payload: newAppointment });

      // Schedule notification for the appointment
      scheduleAppointmentNotification(
        newAppointment,
        selectedClient.name,
        selectedBarber.name,
        serviceNames
      ).catch(console.error);

      // Ask if user wants to send WhatsApp confirmation
      if (selectedClient.phone) {
        Alert.alert(
          'Agendamento Criado!',
          'Deseja enviar confirmação via WhatsApp?',
          [
            {
              text: 'Não',
              style: 'cancel',
              onPress: () => router.back(),
            },
            {
              text: 'Sim, Enviar',
              onPress: () => {
                const data = prepareAppointmentData(
                  newAppointment,
                  selectedClient,
                  selectedBarber,
                  selectedServices,
                  state.settings
                );
                const message = generateConfirmationMessage(data);
                openWhatsApp(selectedClient.phone!, message).catch(console.error);
                router.back();
              },
            },
          ]
        );
      } else {
        router.back();
      }
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Novo Agendamento',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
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
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <ScrollView 
            className="flex-1 px-4" 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
            keyboardShouldPersistTaps="handled"
          >
          {/* Cliente Section */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Cliente</Text>
            
            {selectedClient ? (
              <TouchableOpacity
                className="bg-primary/10 rounded-xl p-4 border border-primary/30"
                onPress={() => setSelectedClient(null)}
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-foreground font-medium">{selectedClient.name}</Text>
                    {selectedClient.phone && (
                      <Text className="text-muted text-sm">{selectedClient.phone}</Text>
                    )}
                  </View>
                  <IconSymbol name="xmark.circle.fill" size={24} color={colors.primary} />
                </View>
              </TouchableOpacity>
            ) : showNewClientForm ? (
              <View className="bg-surface rounded-xl p-4 border border-border">
                <TextInput
                  className="bg-background rounded-lg px-4 py-3 text-foreground mb-3 border border-border"
                  placeholder="Nome do cliente"
                  placeholderTextColor={colors.muted}
                  value={newClientName}
                  onChangeText={setNewClientName}
                />
                <TextInput
                  className="bg-background rounded-lg px-4 py-3 text-foreground mb-3 border border-border"
                  placeholder="Telefone (opcional)"
                  placeholderTextColor={colors.muted}
                  value={newClientPhone}
                  onChangeText={setNewClientPhone}
                  keyboardType="phone-pad"
                />
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    className="flex-1 bg-muted/20 rounded-lg py-3 items-center"
                    onPress={() => setShowNewClientForm(false)}
                  >
                    <Text className="text-muted font-medium">Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-1 bg-primary rounded-lg py-3 items-center"
                    onPress={handleCreateClient}
                  >
                    <Text className="text-background font-medium">Criar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                  <View className="flex-row gap-2">
                    {state.clients.slice(0, 10).map((client) => (
                      <TouchableOpacity
                        key={client.id}
                        className="bg-surface rounded-xl px-4 py-3 border border-border"
                        onPress={() => setSelectedClient(client)}
                      >
                        <Text className="text-foreground font-medium">{client.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
                <TouchableOpacity
                  className="bg-surface rounded-xl p-4 border border-border items-center"
                  onPress={() => setShowNewClientForm(true)}
                >
                  <IconSymbol name="plus" size={24} color={colors.primary} />
                  <Text className="text-primary font-medium mt-1">Novo Cliente</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Barbeiro Section */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Barbeiro</Text>
            <View className="flex-row flex-wrap gap-2">
              {activeBarbers.map((barber) => (
                <TouchableOpacity
                  key={barber.id}
                  className={`rounded-xl px-4 py-3 border ${
                    selectedBarber?.id === barber.id
                      ? 'bg-primary/10 border-primary'
                      : 'bg-surface border-border'
                  }`}
                  onPress={() => setSelectedBarber(barber)}
                >
                  <Text
                    className={`font-medium ${
                      selectedBarber?.id === barber.id ? 'text-primary' : 'text-foreground'
                    }`}
                  >
                    {barber.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {activeBarbers.length === 0 && (
              <Text className="text-muted text-center py-4">
                Nenhum barbeiro cadastrado
              </Text>
            )}
          </View>

          {/* Serviços Section */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Serviços</Text>
            <View className="gap-2">
              {activeServices.map((service) => {
                const isSelected = selectedServices.find((s) => s.id === service.id);
                return (
                  <TouchableOpacity
                    key={service.id}
                    className={`rounded-xl p-4 border ${
                      isSelected ? 'bg-primary/10 border-primary' : 'bg-surface border-border'
                    }`}
                    onPress={() => toggleService(service)}
                  >
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text
                          className={`font-medium ${
                            isSelected ? 'text-primary' : 'text-foreground'
                          }`}
                        >
                          {service.name}
                        </Text>
                        <Text className="text-muted text-sm">{service.duration} min</Text>
                      </View>
                      <Text
                        className={`font-semibold ${
                          isSelected ? 'text-primary' : 'text-foreground'
                        }`}
                      >
                        {formatCurrency(service.price)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            {activeServices.length === 0 && (
              <Text className="text-muted text-center py-4">
                Nenhum serviço cadastrado
              </Text>
            )}
          </View>

          {/* Data Section */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Data</Text>
            <TextInput
              className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
              value={selectedDate}
              onChangeText={setSelectedDate}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={colors.muted}
            />
            <Text className="text-muted text-xs mt-1">Formato: DD/MM/AAAA (ex: 15/06/2026)</Text>
          </View>

          {/* Horário Section */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Horário</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {availableTimes.map((time) => (
                  <TouchableOpacity
                    key={time}
                    className={`rounded-xl px-4 py-3 border ${
                      selectedTime === time
                        ? 'bg-primary/10 border-primary'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setSelectedTime(time)}
                  >
                    <Text
                      className={`font-medium ${
                        selectedTime === time ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Agendamento Recorrente */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Agendamento Recorrente
            </Text>
            <View className="bg-surface rounded-xl p-4 border border-border">
              <TouchableOpacity
                className="flex-row items-center justify-between"
                onPress={() => setIsRecurring(!isRecurring)}
              >
                <View className="flex-row items-center flex-1">
                  <IconSymbol name="repeat" size={24} color={colors.primary} />
                  <View className="ml-3">
                    <Text className="text-foreground font-medium">Repetir Agendamento</Text>
                    <Text className="text-muted text-sm">Criar série de agendamentos automáticos</Text>
                  </View>
                </View>
                <View
                  className={`w-12 h-7 rounded-full justify-center ${isRecurring ? 'bg-primary items-end' : 'bg-muted/30 items-start'}`}
                >
                  <View className="w-5 h-5 rounded-full bg-white m-1" />
                </View>
              </TouchableOpacity>

              {isRecurring && (
                <View className="mt-4 pt-4 border-t border-border">
                  <Text className="text-muted text-sm mb-2">Intervalo de Repetição</Text>
                  <View className="gap-2">
                    {recurrenceOptions.map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        className={`flex-row items-center px-4 py-3 rounded-xl border ${
                          recurrenceInterval === option.value
                            ? 'bg-primary/10 border-primary'
                            : 'bg-background border-border'
                        }`}
                        onPress={() => setRecurrenceInterval(option.value)}
                      >
                        <View
                          className={`w-5 h-5 rounded-full border-2 mr-3 items-center justify-center ${
                            recurrenceInterval === option.value
                              ? 'border-primary'
                              : 'border-muted'
                          }`}
                        >
                          {recurrenceInterval === option.value && (
                            <View className="w-3 h-3 rounded-full bg-primary" />
                          )}
                        </View>
                        <Text
                          className={`${
                            recurrenceInterval === option.value
                              ? 'text-primary font-medium'
                              : 'text-foreground'
                          }`}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text className="text-muted text-sm mt-4 mb-2">Quantidade de Agendamentos</Text>
                  <View className="flex-row gap-2">
                    {[2, 4, 6, 8, 12].map((count) => (
                      <TouchableOpacity
                        key={count}
                        className={`flex-1 py-3 rounded-xl border items-center ${
                          recurrenceCount === count
                            ? 'bg-primary border-primary'
                            : 'bg-background border-border'
                        }`}
                        onPress={() => setRecurrenceCount(count)}
                      >
                        <Text
                          className={`font-medium ${
                            recurrenceCount === count ? 'text-background' : 'text-foreground'
                          }`}
                        >
                          {count}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text className="text-muted text-xs mt-2">
                    Serão criados {recurrenceCount} agendamentos a partir de {selectedDate}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Observações */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Observações (opcional)
            </Text>
            <TextInput
              className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border min-h-[100px]"
              placeholder="Adicione observações..."
              placeholderTextColor={colors.muted}
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* Summary */}
          {selectedServices.length > 0 && (
            <View className="bg-surface rounded-xl p-4 border border-border mb-6">
              <Text className="text-muted text-sm mb-2">Resumo</Text>
              <View className="flex-row justify-between mb-1">
                <Text className="text-foreground">Duração total</Text>
                <Text className="text-foreground font-medium">{totalDuration} min</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-foreground">Valor total</Text>
                <Text className="text-primary font-bold text-lg">
                  {formatCurrency(totalPrice)}
                </Text>
              </View>
            </View>
          )}

          {/* Save Button */}
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-background font-semibold text-lg">Agendar</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
