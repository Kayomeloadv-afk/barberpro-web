import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
import { DaySchedule } from "@/types";

const DAYS_OF_WEEK = [
  { id: 0, name: 'Domingo', short: 'Dom' },
  { id: 1, name: 'Segunda-feira', short: 'Seg' },
  { id: 2, name: 'Terça-feira', short: 'Ter' },
  { id: 3, name: 'Quarta-feira', short: 'Qua' },
  { id: 4, name: 'Quinta-feira', short: 'Qui' },
  { id: 5, name: 'Sexta-feira', short: 'Sex' },
  { id: 6, name: 'Sábado', short: 'Sáb' },
];

const DEFAULT_SCHEDULE: DaySchedule = {
  isOpen: true,
  openTime: '08:00',
  closeTime: '20:00',
};

const WEEKEND_SCHEDULE: DaySchedule = {
  isOpen: true,
  openTime: '09:00',
  closeTime: '18:00',
};

const CLOSED_SCHEDULE: DaySchedule = {
  isOpen: false,
  openTime: '08:00',
  closeTime: '20:00',
};

export default function HorariosScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  // Inicializar horários com valores salvos ou padrão
  const initializeSchedule = (): Record<number, DaySchedule> => {
    const saved = state.settings.weekSchedule;
    if (saved) return saved;

    // Padrão: seg-sex normal, sáb horário reduzido, dom fechado
    return {
      0: CLOSED_SCHEDULE, // Domingo
      1: { ...DEFAULT_SCHEDULE }, // Segunda
      2: { ...DEFAULT_SCHEDULE }, // Terça
      3: { ...DEFAULT_SCHEDULE }, // Quarta
      4: { ...DEFAULT_SCHEDULE }, // Quinta
      5: { ...DEFAULT_SCHEDULE }, // Sexta
      6: { ...WEEKEND_SCHEDULE }, // Sábado
    };
  };

  const [weekSchedule, setWeekSchedule] = useState<Record<number, DaySchedule>>(initializeSchedule);
  const [editingDay, setEditingDay] = useState<number | null>(null);

  const updateDaySchedule = (dayId: number, updates: Partial<DaySchedule>) => {
    setWeekSchedule(prev => ({
      ...prev,
      [dayId]: {
        ...prev[dayId],
        ...updates,
      },
    }));
  };

  const handleSave = () => {
    // Validar horários
    for (const dayId of Object.keys(weekSchedule)) {
      const schedule = weekSchedule[parseInt(dayId)];
      if (schedule.isOpen) {
        const openParts = schedule.openTime.split(':');
        const closeParts = schedule.closeTime.split(':');
        
        if (openParts.length !== 2 || closeParts.length !== 2) {
          Alert.alert('Erro', 'Formato de horário inválido. Use HH:MM');
          return;
        }

        const openMinutes = parseInt(openParts[0]) * 60 + parseInt(openParts[1]);
        const closeMinutes = parseInt(closeParts[0]) * 60 + parseInt(closeParts[1]);

        if (closeMinutes <= openMinutes) {
          const dayName = DAYS_OF_WEEK.find(d => d.id === parseInt(dayId))?.name;
          Alert.alert('Erro', `${dayName}: O horário de fechamento deve ser após o de abertura`);
          return;
        }
      }
    }

    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        ...state.settings,
        weekSchedule,
      },
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Sucesso', 'Horários salvos com sucesso!', [
      { text: 'OK', onPress: () => router.back() }
    ]);
  };

  const applyToWeekdays = () => {
    Alert.alert(
      'Aplicar a Dias Úteis',
      'Deseja aplicar o horário de segunda-feira para todos os dias úteis (seg-sex)?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aplicar',
          onPress: () => {
            const mondaySchedule = weekSchedule[1];
            setWeekSchedule(prev => ({
              ...prev,
              1: { ...mondaySchedule },
              2: { ...mondaySchedule },
              3: { ...mondaySchedule },
              4: { ...mondaySchedule },
              5: { ...mondaySchedule },
            }));
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          },
        },
      ]
    );
  };

  const renderDayItem = (day: typeof DAYS_OF_WEEK[0]) => {
    const schedule = weekSchedule[day.id];
    const isEditing = editingDay === day.id;
    const isWeekend = day.id === 0 || day.id === 6;

    return (
      <View key={day.id} className="mb-3">
        <TouchableOpacity
          className={`bg-surface rounded-2xl p-4 border ${
            isEditing ? 'border-primary' : 'border-border'
          }`}
          onPress={() => setEditingDay(isEditing ? null : day.id)}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <View
                className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${
                  schedule.isOpen ? 'bg-success/20' : 'bg-muted/20'
                }`}
              >
                <Text className={`font-bold ${schedule.isOpen ? 'text-success' : 'text-muted'}`}>
                  {day.short}
                </Text>
              </View>
              <View>
                <View className="flex-row items-center">
                  <Text className="text-foreground font-semibold">{day.name}</Text>
                  {isWeekend && (
                    <View className="ml-2 bg-primary/10 px-2 py-0.5 rounded-full">
                      <Text className="text-primary text-xs font-medium">
                        {day.id === 0 ? 'Domingo' : 'Fim de Semana'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text className="text-muted text-sm">
                  {schedule.isOpen
                    ? `${schedule.openTime} - ${schedule.closeTime}`
                    : 'Fechado'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              <Switch
                value={schedule.isOpen}
                onValueChange={(value) => updateDaySchedule(day.id, { isOpen: value })}
                trackColor={{ false: colors.muted, true: colors.success }}
                thumbColor={colors.background}
              />
              <IconSymbol
                name={isEditing ? 'chevron.down' : 'chevron.right'}
                size={16}
                color={colors.muted}
              />
            </View>
          </View>

          {/* Expanded editing */}
          {isEditing && schedule.isOpen && (
            <View className="mt-4 pt-4 border-t border-border">
              <View className="flex-row gap-4">
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-2">Abertura</Text>
                  <TextInput
                    className="bg-background rounded-xl px-4 py-3 text-foreground border border-border text-center"
                    placeholder="08:00"
                    placeholderTextColor={colors.muted}
                    value={schedule.openTime}
                    onChangeText={(text) => updateDaySchedule(day.id, { openTime: text })}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-2">Fechamento</Text>
                  <TextInput
                    className="bg-background rounded-xl px-4 py-3 text-foreground border border-border text-center"
                    placeholder="20:00"
                    placeholderTextColor={colors.muted}
                    value={schedule.closeTime}
                    onChangeText={(text) => updateDaySchedule(day.id, { closeTime: text })}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
              
              {/* Quick time buttons */}
              <View className="flex-row flex-wrap gap-2 mt-3">
                <TouchableOpacity
                  className="bg-primary/10 px-3 py-2 rounded-lg"
                  onPress={() => updateDaySchedule(day.id, { openTime: '08:00', closeTime: '20:00' })}
                >
                  <Text className="text-primary text-sm font-medium">08:00-20:00</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-primary/10 px-3 py-2 rounded-lg"
                  onPress={() => updateDaySchedule(day.id, { openTime: '09:00', closeTime: '18:00' })}
                >
                  <Text className="text-primary text-sm font-medium">09:00-18:00</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-primary/10 px-3 py-2 rounded-lg"
                  onPress={() => updateDaySchedule(day.id, { openTime: '09:00', closeTime: '21:00' })}
                >
                  <Text className="text-primary text-sm font-medium">09:00-21:00</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-primary/10 px-3 py-2 rounded-lg"
                  onPress={() => updateDaySchedule(day.id, { openTime: '10:00', closeTime: '16:00' })}
                >
                  <Text className="text-primary text-sm font-medium">10:00-16:00</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Calcular resumo
  const openDays = Object.values(weekSchedule).filter(s => s.isOpen).length;
  const weekdaysOpen = [1, 2, 3, 4, 5].filter(d => weekSchedule[d]?.isOpen).length;
  const weekendOpen = [0, 6].filter(d => weekSchedule[d]?.isOpen).length;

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
          title: 'Horários de Funcionamento',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView 
          className="flex-1 px-4" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Summary */}
          <View className="mt-4 mb-6">
            <View className="bg-primary/10 rounded-2xl p-4 border border-primary/30">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="clock.fill" size={20} color={colors.primary} />
                <Text className="text-foreground font-semibold ml-2">Resumo</Text>
              </View>
              <Text className="text-muted">
                {openDays} dias abertos por semana
                {weekdaysOpen > 0 && ` • ${weekdaysOpen} dias úteis`}
                {weekendOpen > 0 && ` • ${weekendOpen} fim de semana`}
              </Text>
            </View>
          </View>

          {/* Quick Actions */}
          <View className="flex-row gap-3 mb-6">
            <TouchableOpacity
              className="flex-1 bg-surface rounded-xl py-3 items-center border border-border active:opacity-80"
              onPress={applyToWeekdays}
            >
              <Text className="text-foreground font-medium text-sm">Aplicar a Dias Úteis</Text>
            </TouchableOpacity>
          </View>

          {/* Days List */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Horários por Dia
            </Text>
            <Text className="text-muted text-sm mb-4">
              Toque em um dia para editar o horário. Use o switch para abrir/fechar.
            </Text>
            
            {DAYS_OF_WEEK.map(renderDayItem)}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
            onPress={handleSave}
          >
            <Text className="text-white font-semibold text-lg">Salvar Horários</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
