import { ScrollView, Text, View, TouchableOpacity, FlatList } from "react-native";
import { useState, useMemo, useCallback } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { Appointment, AppointmentStatus } from "@/types";

const STATUS_COLORS: Record<AppointmentStatus, { bg: string; text: string; label: string }> = {
  scheduled: { bg: '#FEF3C7', text: '#92400E', label: 'Agendado' },
  confirmed: { bg: '#DBEAFE', text: '#1E40AF', label: 'Confirmado' },
  completed: { bg: '#D1FAE5', text: '#065F46', label: 'Concluído' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Cancelado' },
};

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function AgendaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const selectedDateStr = selectedDate.toISOString().split('T')[0];

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = firstDay.getDay();
    const days: (Date | null)[] = [];

    // Add empty slots for days before the first day of the month
    for (let i = 0; i < startOffset; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  }, [currentMonth]);

  const appointmentsForDate = useMemo(() => {
    return state.appointments
      .filter((a) => a.date === selectedDateStr && a.status !== 'cancelled')
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [state.appointments, selectedDateStr]);

  const appointmentCountByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    state.appointments.forEach((a) => {
      if (a.status !== 'cancelled') {
        counts[a.date] = (counts[a.date] || 0) + 1;
      }
    });
    return counts;
  }, [state.appointments]);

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

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (date: Date) => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  const renderAppointmentItem = ({ item }: { item: Appointment }) => {
    const statusStyle = STATUS_COLORS[item.status];

    return (
      <TouchableOpacity
        className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
        onPress={() => router.push(`/agenda/${item.id}` as any)}
      >
        <View className="flex-row justify-between items-start">
          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <Text className="text-foreground font-semibold text-base">
                {item.time}
              </Text>
              <View
                className="ml-3 px-2 py-1 rounded-full"
                style={{ backgroundColor: statusStyle.bg }}
              >
                <Text style={{ color: statusStyle.text }} className="text-xs font-medium">
                  {statusStyle.label}
                </Text>
              </View>
            </View>
            <Text className="text-foreground font-medium mt-1">
              {getClientName(item.clientId)}
            </Text>
            <Text className="text-muted text-sm">
              {getServiceNames(item.serviceIds)}
            </Text>
            <Text className="text-muted text-sm">
              com {getBarberName(item.barberId)}
            </Text>
          </View>
          <Text className="text-foreground font-semibold">
            {formatCurrency(item.totalPrice)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer className="px-4 pt-4">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-2xl font-bold text-foreground">Agenda</Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            className="bg-surface w-10 h-10 rounded-full items-center justify-center active:opacity-80 border border-border"
            onPress={() => router.push('/agenda/gerenciar-espera' as any)}
          >
            <IconSymbol name="clock.fill" size={20} color={colors.warning} />
          </TouchableOpacity>
          <TouchableOpacity
            className="bg-surface w-10 h-10 rounded-full items-center justify-center active:opacity-80 border border-border"
            onPress={() => router.push('/agenda/recorrentes' as any)}
          >
            <IconSymbol name="repeat" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            className="bg-primary w-10 h-10 rounded-full items-center justify-center active:opacity-80"
            onPress={() => router.push(`/agenda/novo?date=${selectedDateStr}` as any)}
          >
            <IconSymbol name="plus" size={24} color={colors.background} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Calendar */}
      <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
        {/* Month Navigation */}
        <View className="flex-row justify-between items-center mb-4">
          <TouchableOpacity onPress={goToPreviousMonth} className="p-2">
            <IconSymbol name="arrow.left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text className="text-foreground font-semibold text-lg">
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </Text>
          <TouchableOpacity onPress={goToNextMonth} className="p-2">
            <IconSymbol name="chevron.right" size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        {/* Weekday Headers */}
        <View className="flex-row mb-2">
          {WEEKDAYS.map((day) => (
            <View key={day} className="flex-1 items-center">
              <Text className="text-muted text-xs font-medium">{day}</Text>
            </View>
          ))}
        </View>

        {/* Calendar Grid */}
        <View className="flex-row flex-wrap">
          {calendarDays.map((date, index) => {
            if (!date) {
              return <View key={`empty-${index}`} className="w-[14.28%] h-10" />;
            }

            const dateStr = date.toISOString().split('T')[0];
            const hasAppointments = appointmentCountByDate[dateStr] > 0;
            const selected = isSelected(date);
            const today = isToday(date);

            return (
              <TouchableOpacity
                key={dateStr}
                className="w-[14.28%] h-10 items-center justify-center"
                onPress={() => setSelectedDate(date)}
              >
                <View
                  className={`w-8 h-8 rounded-full items-center justify-center ${
                    selected ? 'bg-primary' : today ? 'bg-surface border border-primary' : ''
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      selected
                        ? 'text-background font-bold'
                        : today
                        ? 'text-primary font-bold'
                        : 'text-foreground'
                    }`}
                  >
                    {date.getDate()}
                  </Text>
                </View>
                {hasAppointments && !selected && (
                  <View
                    className="w-1 h-1 rounded-full mt-0.5"
                    style={{ backgroundColor: colors.primary }}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Selected Date Header */}
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-lg font-semibold text-foreground">
          {(() => {
            const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
            const day = selectedDate.getDate().toString().padStart(2, '0');
            const month = (selectedDate.getMonth() + 1).toString().padStart(2, '0');
            const year = selectedDate.getFullYear();
            return `${days[selectedDate.getDay()]}, ${day}/${month}/${year}`;
          })()}
        </Text>
        <Text className="text-muted">
          {appointmentsForDate.length} agendamento{appointmentsForDate.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Appointments List */}
      {appointmentsForDate.length === 0 ? (
        <View className="flex-1 items-center justify-center py-12">
          <IconSymbol name="calendar" size={48} color={colors.muted} />
          <Text className="text-muted text-center mt-4">
            Nenhum agendamento para este dia
          </Text>
          <TouchableOpacity
            className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
            onPress={() => router.push(`/agenda/novo?date=${selectedDateStr}` as any)}
          >
            <Text className="text-background font-medium">Novo Agendamento</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={appointmentsForDate}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </ScreenContainer>
  );
}
