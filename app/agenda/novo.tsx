import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useMemo } from "react";
import { useRouter } from "expo-router";
import { Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId, formatCurrency } from "@/lib/data-context";
import { Appointment, Client, Barber, Service } from "@/types";
import { scheduleAppointmentNotification } from "@/lib/notifications";
import {
  prepareAppointmentData,
  generateConfirmationMessage,
  openWhatsApp,
} from '@/lib/whatsapp';

export default function NovoAgendamentoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [showNewClientForm, setShowNewClientForm] = useState(false);

  const activeBarbers = state.barbers.filter((b) => b.isActive);
  const activeServices = state.services.filter((s) => s.isActive);

  const totalPrice = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + s.price, 0);
  }, [selectedServices]);

  const totalDuration = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + s.duration, 0);
  }, [selectedServices]);

  const availableTimes = useMemo(() => {
    const times: string[] = [];
    const [openHour] = state.settings.openTime.split(':').map(Number);
    const [closeHour] = state.settings.closeTime.split(':').map(Number);

    for (let hour = openHour; hour < closeHour; hour++) {
      times.push(`${hour.toString().padStart(2, '0')}:00`);
      times.push(`${hour.toString().padStart(2, '0')}:30`);
    }

    // Filter out times that are already booked for the selected barber
    if (selectedBarber && selectedDate) {
      const bookedTimes = state.appointments
        .filter(
          (a) =>
            a.barberId === selectedBarber.id &&
            a.date === selectedDate &&
            a.status !== 'cancelled'
        )
        .map((a) => a.time);

      return times.filter((t) => !bookedTimes.includes(t));
    }

    return times;
  }, [state.settings, state.appointments, selectedBarber, selectedDate]);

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

    const newAppointment: Appointment = {
      id: generateId(),
      clientId: selectedClient.id,
      barberId: selectedBarber.id,
      serviceIds: selectedServices.map((s) => s.id),
      date: selectedDate,
      time: selectedTime,
      status: 'scheduled',
      totalPrice,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_APPOINTMENT', payload: newAppointment });

    // Schedule notification for the appointment
    const serviceNames = selectedServices.map((s) => s.name).join(', ');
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
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Novo Agendamento',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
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
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.muted}
            />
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
