import { ScrollView, Text, View, TouchableOpacity, Alert } from "react-native";
import { useState, useMemo } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, generateId } from "@/lib/data-context";
import { formatDateBR } from "@/lib/date-utils";
import { Commission } from "@/types";

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function PagarComissoesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const selectedPeriod = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;

  const barberCommissions = useMemo(() => {
    return state.barbers.map((barber) => {
      // Get completed appointments for this barber in the selected period
      const barberAppointments = state.appointments.filter(
        (a) =>
          a.barberId === barber.id &&
          a.status === 'completed' &&
          a.date.startsWith(selectedPeriod)
      );

      const totalSales = barberAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
      const commissionAmount = totalSales * (barber.commissionRate / 100);

      // Check if commission already exists for this period
      const existingCommission = state.commissions.find(
        (c) => c.barberId === barber.id && c.period === selectedPeriod
      );

      // Check if there are new sales beyond what was already paid
      const paidAmount = existingCommission?.status === 'paid' ? existingCommission.commissionAmount : 0;
      const hasPendingDifference = commissionAmount > paidAmount;
      const pendingAmount = commissionAmount - paidAmount;

      return {
        barber,
        totalSales,
        commissionAmount,
        pendingAmount,
        appointmentsCount: barberAppointments.length,
        existingCommission,
        isPaid: existingCommission?.status === 'paid' && !hasPendingDifference,
        hasPendingDifference,
      };
    }).filter((bc) => bc.totalSales > 0 || bc.existingCommission);
  }, [state.barbers, state.appointments, state.commissions, selectedPeriod]);

  const totalPending = useMemo(() => {
    return barberCommissions
      .filter((bc) => !bc.isPaid)
      .reduce((sum, bc) => sum + bc.pendingAmount, 0);
  }, [barberCommissions]);

  const handlePayCommission = (barberId: string, barberName: string, amount: number, totalSales: number) => {
    Alert.alert(
      'Pagar Comissão',
      `Confirmar pagamento de ${formatCurrency(amount)} para ${barberName}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            const existingCommission = state.commissions.find(
              (c) => c.barberId === barberId && c.period === selectedPeriod
            );

            if (existingCommission) {
              // Update existing commission with new total values and mark as paid
              dispatch({
                type: 'UPDATE_COMMISSION',
                payload: {
                  ...existingCommission,
                  totalSales,
                  commissionAmount: amount,
                  status: 'paid',
                  paidAt: new Date().toISOString(),
                },
              });
            } else {
              const barber = state.barbers.find((b) => b.id === barberId);
              const newCommission: Commission = {
                id: generateId(),
                barberId,
                period: selectedPeriod,
                totalSales,
                commissionRate: barber?.commissionRate || 0,
                commissionAmount: amount,
                status: 'paid',
                paidAt: new Date().toISOString(),
              };
              dispatch({ type: 'ADD_COMMISSION', payload: newCommission });
            }

            Alert.alert('Sucesso', 'Comissão paga com sucesso!');
          },
        },
      ]
    );
  };

  const handlePayAll = () => {
    const pendingCommissions = barberCommissions.filter((bc) => !bc.isPaid && bc.commissionAmount > 0);

    if (pendingCommissions.length === 0) {
      Alert.alert('Atenção', 'Não há comissões pendentes para pagar.');
      return;
    }

    Alert.alert(
      'Pagar Todas as Comissões',
      `Confirmar pagamento de ${formatCurrency(totalPending)} para ${pendingCommissions.length} barbeiro(s)?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            pendingCommissions.forEach((bc) => {
              const existingCommission = state.commissions.find(
                (c) => c.barberId === bc.barber.id && c.period === selectedPeriod
              );

              if (existingCommission) {
                dispatch({
                  type: 'UPDATE_COMMISSION',
                  payload: {
                    ...existingCommission,
                    status: 'paid',
                    paidAt: new Date().toISOString(),
                  },
                });
              } else {
                const newCommission: Commission = {
                  id: generateId(),
                  barberId: bc.barber.id,
                  period: selectedPeriod,
                  totalSales: bc.totalSales,
                  commissionRate: bc.barber.commissionRate,
                  commissionAmount: bc.commissionAmount,
                  status: 'paid',
                  paidAt: new Date().toISOString(),
                };
                dispatch({ type: 'ADD_COMMISSION', payload: newCommission });
              }
            });

            Alert.alert('Sucesso', 'Todas as comissões foram pagas!');
          },
        },
      ]
    );
  };

  const goToPreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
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
          title: 'Pagar Comissões',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Period Selector */}
          <View className="flex-row items-center justify-between bg-surface rounded-2xl p-4 border border-border my-4">
            <TouchableOpacity onPress={goToPreviousMonth} className="p-2">
              <IconSymbol name="arrow.left" size={20} color={colors.foreground} />
            </TouchableOpacity>
            <Text className="text-foreground font-semibold text-lg">
              {MONTHS[selectedMonth - 1]} {selectedYear}
            </Text>
            <TouchableOpacity onPress={goToNextMonth} className="p-2">
              <IconSymbol name="chevron.right" size={20} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Total Pending */}
          {totalPending > 0 && (
            <View className="bg-warning/10 rounded-2xl p-4 border border-warning/30 mb-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-muted text-sm">Total Pendente</Text>
                  <Text className="text-warning text-2xl font-bold">
                    {formatCurrency(totalPending)}
                  </Text>
                </View>
                <TouchableOpacity
                  className="bg-warning px-4 py-2 rounded-full active:opacity-80"
                  onPress={handlePayAll}
                >
                  <Text className="text-white font-medium">Pagar Todas</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Commissions List */}
          {barberCommissions.length === 0 ? (
            <View className="flex-1 items-center justify-center py-12">
              <IconSymbol name="checkmark.circle.fill" size={48} color={colors.success} />
              <Text className="text-muted text-center mt-4">
                Nenhuma comissão para este período
              </Text>
            </View>
          ) : (
            <View className="gap-3 mb-8">
              {barberCommissions.map((bc) => (
                <View
                  key={bc.barber.id}
                  className={`rounded-2xl p-4 border ${
                    bc.isPaid
                      ? 'bg-success/5 border-success/30'
                      : 'bg-surface border-border'
                  }`}
                >
                  <View className="flex-row items-center mb-3">
                    <View
                      className="w-12 h-12 rounded-full items-center justify-center mr-4"
                      style={{ backgroundColor: colors.primary + '20' }}
                    >
                      <Text className="text-primary text-lg font-bold">
                        {bc.barber.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-semibold text-base">
                        {bc.barber.name}
                      </Text>
                      <Text className="text-muted text-sm">
                        {bc.appointmentsCount} atendimento{bc.appointmentsCount !== 1 ? 's' : ''}
                      </Text>
                    </View>
                    <View className="bg-primary/10 px-2 py-1 rounded-full">
                      <Text className="text-primary font-medium text-sm">
                        {bc.barber.commissionRate}%
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row justify-between items-center py-2 border-t border-border">
                    <Text className="text-muted">Vendas</Text>
                    <Text className="text-foreground font-medium">
                      {formatCurrency(bc.totalSales)}
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center py-2 border-t border-border">
                    <Text className="text-foreground font-semibold">Comissão</Text>
                    <Text className="text-primary font-bold text-lg">
                      {formatCurrency(bc.commissionAmount)}
                    </Text>
                  </View>

                  {bc.isPaid ? (
                    <View className="flex-row items-center justify-center mt-3 py-2 bg-success/10 rounded-xl">
                      <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                      <Text className="text-success font-medium ml-2">
                        Pago em {formatDateBR(bc.existingCommission?.paidAt || '')}
                      </Text>
                    </View>
                  ) : (
                    <>
                      {bc.hasPendingDifference && bc.existingCommission?.status === 'paid' && (
                        <View className="flex-row items-center justify-center mt-2 py-1 bg-success/10 rounded-lg">
                          <Text className="text-success text-xs">
                            Já pago: {formatCurrency(bc.existingCommission.commissionAmount)} em {formatDateBR(bc.existingCommission.paidAt || '')}
                          </Text>
                        </View>
                      )}
                      <View className="flex-row justify-between items-center py-2 border-t border-border mt-1">
                        <Text className="text-warning font-semibold">Pendente</Text>
                        <Text className="text-warning font-bold text-lg">
                          {formatCurrency(bc.pendingAmount)}
                        </Text>
                      </View>
                      <TouchableOpacity
                        className="mt-3 bg-primary rounded-xl py-3 items-center active:opacity-80"
                        onPress={() =>
                          handlePayCommission(
                            bc.barber.id,
                            bc.barber.name,
                            bc.commissionAmount,
                            bc.totalSales
                          )
                        }
                      >
                        <Text className="text-background font-semibold">Pagar Comissão</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
