import { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { Service, Barber, BookingSource } from "@/types";
import { 
  startSession, 
  trackBookingStarted, 
  trackBookingConversion,
  getLinkByShortCode,
} from "@/lib/analytics";

type Step = "services" | "barber" | "datetime" | "info" | "confirm";

export default function AgendarOnlineScreen() {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { state, dispatch } = useData();

  // State for booking flow
  const [currentStep, setCurrentStep] = useState<Step>("services");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedBarber, setSelectedBarber] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [notes, setNotes] = useState("");
  
  // State for tracking
  const [bookingSource, setBookingSource] = useState<BookingSource>('online_link');
  const [referralCode, setReferralCode] = useState<string | undefined>();
  const [linkId, setLinkId] = useState<string | undefined>();

  // Initialize tracking session on mount
  useEffect(() => {
    const initTracking = async () => {
      // Determine source from URL params
      let source: BookingSource = 'online_link';
      let refCode: string | undefined;
      let trackedLinkId: string | undefined;

      // Check for referral code
      if (params.codigo) {
        source = 'referral';
        refCode = params.codigo as string;
      }

      // Check for tracked link reference
      if (params.ref) {
        const link = await getLinkByShortCode(params.ref as string);
        if (link) {
          source = link.source;
          trackedLinkId = link.id;
        }
      }

      // Check UTM params
      const utmSource = params.utm_source as string | undefined;
      const utmMedium = params.utm_medium as string | undefined;
      const utmCampaign = params.utm_campaign as string | undefined;

      if (utmSource === 'whatsapp') source = 'whatsapp';
      else if (utmSource === 'google') source = 'google';
      else if (utmSource === 'instagram' || utmSource === 'facebook') source = 'social_media';

      setBookingSource(source);
      setReferralCode(refCode);
      setLinkId(trackedLinkId);

      // Start tracking session
      await startSession(source, {
        referralCode: refCode,
        linkId: trackedLinkId,
        utmParams: utmSource ? {
          source: utmSource,
          medium: utmMedium,
          campaign: utmCampaign,
        } : undefined,
      });
    };

    initTracking();
  }, [params]);

  // Get active services and barbers
  const activeServices = useMemo(
    () => state.services.filter((s) => s.isActive),
    [state.services]
  );

  const activeBarbers = useMemo(
    () => state.barbers.filter((b) => b.isActive),
    [state.barbers]
  );

  // Calculate total price and duration
  const { totalPrice, totalDuration } = useMemo(() => {
    let price = 0;
    let duration = 0;
    selectedServices.forEach((serviceId) => {
      const service = state.services.find((s) => s.id === serviceId);
      if (service) {
        price += service.price;
        duration += service.duration;
      }
    });
    return { totalPrice: price, totalDuration: duration };
  }, [selectedServices, state.services]);

  // Generate available dates (next 14 days)
  const availableDates = useMemo(() => {
    const dates: { date: string; dayName: string; dayNumber: string; month: string }[] = [];
    const today = new Date();
    
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      const dayOfWeek = date.getDay();
      // Check if it's a work day
      if (state.settings.workDays.includes(dayOfWeek)) {
        const dayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
        const monthNames = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
        dates.push({
          date: date.toISOString().split("T")[0],
          dayName: dayNames[date.getDay()],
          dayNumber: date.getDate().toString().padStart(2, '0'),
          month: monthNames[date.getMonth()],
        });
      }
    }
    return dates;
  }, [state.settings.workDays]);

  // Generate available time slots
  const availableTimeSlots = useMemo(() => {
    if (!selectedDate) return [];

    const slots: string[] = [];
    const [openHour, openMinute] = state.settings.openTime.split(":").map(Number);
    const [closeHour, closeMinute] = state.settings.closeTime.split(":").map(Number);
    const slotDuration = state.settings.slotDuration || 30;

    let currentTime = openHour * 60 + openMinute;
    const endTime = closeHour * 60 + closeMinute;

    while (currentTime + totalDuration <= endTime) {
      const hours = Math.floor(currentTime / 60);
      const minutes = currentTime % 60;
      const timeStr = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

      // Check if slot is available (not already booked)
      const isBooked = state.appointments.some(
        (apt) =>
          apt.date === selectedDate &&
          apt.time === timeStr &&
          apt.status !== "cancelled" &&
          (selectedBarber ? apt.barberId === selectedBarber : true)
      );

      if (!isBooked) {
        slots.push(timeStr);
      }

      currentTime += slotDuration;
    }

    return slots;
  }, [selectedDate, selectedBarber, totalDuration, state.settings, state.appointments]);

  // Toggle service selection
  const toggleService = useCallback((serviceId: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }, []);

  // Navigation between steps
  const goToNextStep = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    
    const steps: Step[] = ["services", "barber", "datetime", "info", "confirm"];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  }, [currentStep]);

  const goToPreviousStep = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    
    const steps: Step[] = ["services", "barber", "datetime", "info", "confirm"];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    } else {
      router.back();
    }
  }, [currentStep, router]);

  // Confirm booking
  const handleConfirmBooking = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    // Find or create client
    let clientId = "";
    const existingClient = state.clients.find(
      (c) => c.phone === clientPhone.replace(/\D/g, "")
    );

    if (existingClient) {
      clientId = existingClient.id;
    } else {
      // Create new client
      clientId = Date.now().toString();
      dispatch({
        type: "ADD_CLIENT",
        payload: {
          id: clientId,
          name: clientName,
          phone: clientPhone.replace(/\D/g, ""),
          email: clientEmail || undefined,
          notes: notes || undefined,
          createdAt: new Date().toISOString(),
          loyaltyPoints: 0,
        },
      });
    }

    // Create appointment
    const appointmentId = Date.now().toString();
    dispatch({
      type: "ADD_APPOINTMENT",
      payload: {
        id: appointmentId,
        clientId,
        barberId: selectedBarber || activeBarbers[0]?.id || "",
        serviceIds: selectedServices,
        date: selectedDate,
        time: selectedTime,
        status: "scheduled",
        totalPrice,
        notes: notes || undefined,
        createdAt: new Date().toISOString(),
      },
    });

    // Track conversion
    trackBookingConversion(bookingSource, appointmentId, totalPrice, {
      referralCode,
      linkId,
      barberId: selectedBarber || activeBarbers[0]?.id,
      serviceIds: selectedServices,
    });

    Alert.alert(
      "Agendamento Confirmado!",
      `Seu horário foi reservado para ${(() => {
        const date = new Date(selectedDate + 'T00:00:00');
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      })()} às ${selectedTime}.\n\nVocê receberá uma confirmação em breve.`,
      [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]
    );
  }, [
    clientName,
    clientPhone,
    clientEmail,
    notes,
    selectedBarber,
    selectedServices,
    selectedDate,
    selectedTime,
    totalPrice,
    state.clients,
    activeBarbers,
    dispatch,
    router,
  ]);

  // Get selected service names
  const selectedServiceNames = useMemo(() => {
    return selectedServices
      .map((id) => state.services.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(", ");
  }, [selectedServices, state.services]);

  // Get selected barber name
  const selectedBarberName = useMemo(() => {
    if (!selectedBarber) return "Qualquer disponível";
    return state.barbers.find((b) => b.id === selectedBarber)?.name || "";
  }, [selectedBarber, state.barbers]);

  // Render step indicator
  const renderStepIndicator = () => {
    const steps = [
      { key: "services", label: "Serviços" },
      { key: "barber", label: "Barbeiro" },
      { key: "datetime", label: "Horário" },
      { key: "info", label: "Dados" },
      { key: "confirm", label: "Confirmar" },
    ];

    const currentIndex = steps.findIndex((s) => s.key === currentStep);

    return (
      <View className="flex-row justify-between px-4 py-3 bg-surface border-b border-border">
        {steps.map((step, index) => (
          <View key={step.key} className="items-center flex-1">
            <View
              className="w-8 h-8 rounded-full items-center justify-center mb-1"
              style={{
                backgroundColor:
                  index <= currentIndex ? colors.primary : colors.border,
              }}
            >
              <Text
                className="text-sm font-bold"
                style={{
                  color: index <= currentIndex ? "#fff" : colors.muted,
                }}
              >
                {index + 1}
              </Text>
            </View>
            <Text
              className="text-xs"
              style={{
                color: index <= currentIndex ? colors.primary : colors.muted,
              }}
            >
              {step.label}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  // Render services step
  const renderServicesStep = () => (
    <View className="flex-1">
      <Text className="text-xl font-bold text-foreground mb-2 px-4">
        Escolha os Serviços
      </Text>
      <Text className="text-muted mb-4 px-4">
        Selecione um ou mais serviços que deseja realizar
      </Text>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-4 gap-3">
          {activeServices.map((service) => {
            const isSelected = selectedServices.includes(service.id);
            return (
              <TouchableOpacity
                key={service.id}
                className="bg-surface rounded-xl p-4 border-2"
                style={{
                  borderColor: isSelected ? colors.primary : colors.border,
                }}
                onPress={() => toggleService(service.id)}
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-4">
                    <Text className="text-foreground font-semibold text-lg">
                      {service.name}
                    </Text>
                    <Text className="text-muted text-sm mt-1">
                      {service.duration} minutos
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text
                      className="font-bold text-lg"
                      style={{ color: colors.primary }}
                    >
                      {formatCurrency(service.price)}
                    </Text>
                    {isSelected && (
                      <View
                        className="w-6 h-6 rounded-full items-center justify-center mt-2"
                        style={{ backgroundColor: colors.primary }}
                      >
                        <IconSymbol name="checkmark" size={16} color="#fff" />
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
        <View className="h-32" />
      </ScrollView>

      {/* Bottom summary */}
      {selectedServices.length > 0 && (
        <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-muted">
              {selectedServices.length} serviço(s) • {totalDuration} min
            </Text>
            <Text className="text-foreground font-bold text-xl">
              {formatCurrency(totalPrice)}
            </Text>
          </View>
          <TouchableOpacity
            className="py-4 rounded-xl items-center"
            style={{ backgroundColor: colors.primary }}
            onPress={goToNextStep}
          >
            <Text className="text-white font-semibold text-lg">Continuar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Render barber step
  const renderBarberStep = () => (
    <View className="flex-1">
      <Text className="text-xl font-bold text-foreground mb-2 px-4">
        Escolha o Barbeiro
      </Text>
      <Text className="text-muted mb-4 px-4">
        Selecione seu barbeiro preferido ou deixe em aberto
      </Text>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {/* Any barber option */}
        <TouchableOpacity
          className="bg-surface rounded-xl p-4 border-2 mb-3"
          style={{
            borderColor: !selectedBarber ? colors.primary : colors.border,
          }}
          onPress={() => setSelectedBarber(null)}
        >
          <View className="flex-row items-center">
            <View
              className="w-14 h-14 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.primary + "20" }}
            >
              <IconSymbol name="person.fill" size={28} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-foreground font-semibold text-lg">
                Qualquer Disponível
              </Text>
              <Text className="text-muted text-sm">
                Primeiro barbeiro livre
              </Text>
            </View>
            {!selectedBarber && (
              <View
                className="w-6 h-6 rounded-full items-center justify-center"
                style={{ backgroundColor: colors.primary }}
              >
                <IconSymbol name="checkmark" size={16} color="#fff" />
              </View>
            )}
          </View>
        </TouchableOpacity>

        {/* Individual barbers */}
        {activeBarbers.map((barber) => {
          const isSelected = selectedBarber === barber.id;
          return (
            <TouchableOpacity
              key={barber.id}
              className="bg-surface rounded-xl p-4 border-2 mb-3"
              style={{
                borderColor: isSelected ? colors.primary : colors.border,
              }}
              onPress={() => setSelectedBarber(barber.id)}
            >
              <View className="flex-row items-center">
                <View
                  className="w-14 h-14 rounded-full items-center justify-center mr-4"
                  style={{ backgroundColor: colors.primary + "20" }}
                >
                  <Text
                    className="text-2xl font-bold"
                    style={{ color: colors.primary }}
                  >
                    {barber.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold text-lg">
                    {barber.name}
                  </Text>
                  <Text className="text-muted text-sm">Barbeiro</Text>
                </View>
                {isSelected && (
                  <View
                    className="w-6 h-6 rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.primary }}
                  >
                    <IconSymbol name="checkmark" size={16} color="#fff" />
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
        <View className="h-32" />
      </ScrollView>

      {/* Bottom button */}
      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <TouchableOpacity
          className="py-4 rounded-xl items-center"
          style={{ backgroundColor: colors.primary }}
          onPress={goToNextStep}
        >
          <Text className="text-white font-semibold text-lg">Continuar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Render datetime step
  const renderDateTimeStep = () => (
    <View className="flex-1">
      <Text className="text-xl font-bold text-foreground mb-2 px-4">
        Escolha o Horário
      </Text>
      <Text className="text-muted mb-4 px-4">
        Selecione a data e horário de sua preferência
      </Text>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Date selection */}
        <Text className="text-foreground font-semibold mb-3 px-4">Data</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-6"
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {availableDates.map((dateInfo) => {
            const isSelected = selectedDate === dateInfo.date;
            return (
              <TouchableOpacity
                key={dateInfo.date}
                className="items-center mr-3 rounded-xl px-4 py-3 border-2"
                style={{
                  borderColor: isSelected ? colors.primary : colors.border,
                  backgroundColor: isSelected ? colors.primary + "10" : colors.surface,
                  minWidth: 70,
                }}
                onPress={() => {
                  setSelectedDate(dateInfo.date);
                  setSelectedTime("");
                }}
              >
                <Text
                  className="text-xs uppercase"
                  style={{ color: isSelected ? colors.primary : colors.muted }}
                >
                  {dateInfo.dayName}
                </Text>
                <Text
                  className="text-2xl font-bold my-1"
                  style={{ color: isSelected ? colors.primary : colors.foreground }}
                >
                  {dateInfo.dayNumber}
                </Text>
                <Text
                  className="text-xs"
                  style={{ color: isSelected ? colors.primary : colors.muted }}
                >
                  {dateInfo.month}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Time selection */}
        {selectedDate && (
          <>
            <Text className="text-foreground font-semibold mb-3 px-4">
              Horário
            </Text>
            {availableTimeSlots.length > 0 ? (
              <View className="flex-row flex-wrap px-4">
                {availableTimeSlots.map((time) => {
                  const isSelected = selectedTime === time;
                  return (
                    <TouchableOpacity
                      key={time}
                      className="rounded-lg px-4 py-3 mr-2 mb-2 border-2"
                      style={{
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: isSelected
                          ? colors.primary + "10"
                          : colors.surface,
                      }}
                      onPress={() => setSelectedTime(time)}
                    >
                      <Text
                        className="font-medium"
                        style={{
                          color: isSelected ? colors.primary : colors.foreground,
                        }}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View className="items-center py-8 px-4">
                <IconSymbol
                  name="calendar.badge.exclamationmark"
                  size={48}
                  color={colors.muted}
                />
                <Text className="text-muted text-center mt-4">
                  Não há horários disponíveis nesta data.
                  {"\n"}Selecione outra data.
                </Text>
              </View>
            )}
          </>
        )}
        <View className="h-32" />
      </ScrollView>

      {/* Bottom button */}
      {selectedDate && selectedTime && (
        <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
          <TouchableOpacity
            className="py-4 rounded-xl items-center"
            style={{ backgroundColor: colors.primary }}
            onPress={goToNextStep}
          >
            <Text className="text-white font-semibold text-lg">Continuar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Render info step
  const renderInfoStep = () => (
    <View className="flex-1">
      <Text className="text-xl font-bold text-foreground mb-2 px-4">
        Seus Dados
      </Text>
      <Text className="text-muted mb-4 px-4">
        Preencha seus dados para confirmar o agendamento
      </Text>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm mb-2">Nome completo *</Text>
          <TextInput
            className="text-foreground text-lg py-2 border-b border-border"
            placeholder="Seu nome"
            placeholderTextColor={colors.muted}
            value={clientName}
            onChangeText={setClientName}
            autoCapitalize="words"
          />
        </View>

        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm mb-2">Telefone (WhatsApp) *</Text>
          <TextInput
            className="text-foreground text-lg py-2 border-b border-border"
            placeholder="(00) 00000-0000"
            placeholderTextColor={colors.muted}
            value={clientPhone}
            onChangeText={setClientPhone}
            keyboardType="phone-pad"
          />
        </View>

        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm mb-2">E-mail (opcional)</Text>
          <TextInput
            className="text-foreground text-lg py-2 border-b border-border"
            placeholder="seu@email.com"
            placeholderTextColor={colors.muted}
            value={clientEmail}
            onChangeText={setClientEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm mb-2">Observações (opcional)</Text>
          <TextInput
            className="text-foreground text-base py-2"
            placeholder="Alguma preferência ou observação?"
            placeholderTextColor={colors.muted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
        <View className="h-32" />
      </ScrollView>

      {/* Bottom button */}
      {clientName && clientPhone && (
        <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
          <TouchableOpacity
            className="py-4 rounded-xl items-center"
            style={{ backgroundColor: colors.primary }}
            onPress={goToNextStep}
          >
            <Text className="text-white font-semibold text-lg">
              Revisar Agendamento
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Render confirm step
  const renderConfirmStep = () => (
    <View className="flex-1">
      <Text className="text-xl font-bold text-foreground mb-2 px-4">
        Confirmar Agendamento
      </Text>
      <Text className="text-muted mb-4 px-4">
        Revise os detalhes antes de confirmar
      </Text>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {/* Summary card */}
        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <View className="flex-row items-center mb-4 pb-4 border-b border-border">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.primary + "20" }}
            >
              <IconSymbol name="scissors" size={24} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-muted text-sm">Serviços</Text>
              <Text className="text-foreground font-semibold">
                {selectedServiceNames}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center mb-4 pb-4 border-b border-border">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.primary + "20" }}
            >
              <IconSymbol name="person.fill" size={24} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-muted text-sm">Barbeiro</Text>
              <Text className="text-foreground font-semibold">
                {selectedBarberName}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center mb-4 pb-4 border-b border-border">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.primary + "20" }}
            >
              <IconSymbol
                name="calendar"
                size={24}
                color={colors.primary}
              />
            </View>
            <View className="flex-1">
              <Text className="text-muted text-sm">Data e Horário</Text>
              <Text className="text-foreground font-semibold">
                {(() => {
                  const date = new Date(selectedDate + 'T00:00:00');
                  const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
                  const day = date.getDate().toString().padStart(2, '0');
                  const month = (date.getMonth() + 1).toString().padStart(2, '0');
                  const year = date.getFullYear();
                  return `${days[date.getDay()]}, ${day}/${month}/${year}`;
                })()}{" "}
                às {selectedTime}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.primary + "20" }}
            >
              <IconSymbol name="clock.fill" size={24} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-muted text-sm">Duração estimada</Text>
              <Text className="text-foreground font-semibold">
                {totalDuration} minutos
              </Text>
            </View>
          </View>
        </View>

        {/* Client info */}
        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm mb-1">Cliente</Text>
          <Text className="text-foreground font-semibold text-lg">
            {clientName}
          </Text>
          <Text className="text-muted">{clientPhone}</Text>
          {clientEmail && <Text className="text-muted">{clientEmail}</Text>}
          {notes && (
            <Text className="text-muted mt-2 italic">"{notes}"</Text>
          )}
        </View>

        {/* Total */}
        <View className="bg-primary/10 rounded-xl p-4 mb-4">
          <View className="flex-row justify-between items-center">
            <Text className="text-foreground font-semibold text-lg">Total</Text>
            <Text
              className="font-bold text-2xl"
              style={{ color: colors.primary }}
            >
              {formatCurrency(totalPrice)}
            </Text>
          </View>
        </View>

        <View className="h-32" />
      </ScrollView>

      {/* Bottom button */}
      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <TouchableOpacity
          className="py-4 rounded-xl items-center"
          style={{ backgroundColor: colors.success }}
          onPress={handleConfirmBooking}
        >
          <Text className="text-white font-semibold text-lg">
            Confirmar Agendamento
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Render current step content
  const renderStepContent = () => {
    switch (currentStep) {
      case "services":
        return renderServicesStep();
      case "barber":
        return renderBarberStep();
      case "datetime":
        return renderDateTimeStep();
      case "info":
        return renderInfoStep();
      case "confirm":
        return renderConfirmStep();
      default:
        return null;
    }
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-border">
        <TouchableOpacity
          className="w-10 h-10 items-center justify-center rounded-full mr-3"
          style={{ backgroundColor: colors.surface }}
          onPress={goToPreviousStep}
        >
          <IconSymbol name="chevron.left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-foreground font-bold text-lg">
            {state.settings.barbershopName}
          </Text>
          <Text className="text-muted text-sm">Agendamento Online</Text>
        </View>
      </View>

      {/* Step indicator */}
      {renderStepIndicator()}

      {/* Step content */}
      <View className="flex-1">{renderStepContent()}</View>
    </ScreenContainer>
  );
}
