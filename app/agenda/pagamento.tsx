import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useState, useEffect, useMemo } from 'react';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData, formatCurrency, generateId } from '@/lib/data-context';
import {
  generatePaymentLink,
  sendPaymentViaWhatsApp,
  sharePaymentLink,
  generateQRCodeData,
  formatPaymentAmount,
  PaymentLink,
  loadPixConfig,
  PixConfig,
} from '@/lib/payment';

type PaymentMethod = 'pix' | 'stripe' | 'cash' | 'card';

export default function PagamentoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { state, dispatch } = useData();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentLink, setPaymentLink] = useState<PaymentLink | null>(null);
  const [pixConfig, setPixConfig] = useState<PixConfig | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);

  // Carregar configuração PIX
  useEffect(() => {
    loadPixConfig().then(setPixConfig);
  }, []);

  // Buscar dados do agendamento
  const appointment = useMemo(() => {
    return state.appointments.find((a) => a.id === appointmentId);
  }, [state.appointments, appointmentId]);

  const client = useMemo(() => {
    if (!appointment) return null;
    return state.clients.find((c) => c.id === appointment.clientId);
  }, [state.clients, appointment]);

  const barber = useMemo(() => {
    if (!appointment) return null;
    return state.barbers.find((b) => b.id === appointment.barberId);
  }, [state.barbers, appointment]);

  const service = useMemo(() => {
    if (!appointment) return null;
    return state.services.find((s) => appointment.serviceIds.includes(s.id));
  }, [state.services, appointment]);

  const totalAmount = useMemo(() => {
    if (!appointment) return 0;
    return appointment.totalPrice || service?.price || 0;
  }, [appointment, service]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Gerar link de pagamento
  const handleGeneratePaymentLink = async () => {
    if (!appointment || !client || !service) return;

    setIsProcessing(true);

    try {
      const description = `${service.name} - ${state.settings.barbershopName}`;
      const link = generatePaymentLink(
        totalAmount,
        description,
        client.name,
        appointment.id
      );

      setPaymentLink(link);

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível gerar o link de pagamento.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Enviar link via WhatsApp
  const handleSendWhatsApp = async () => {
    if (!paymentLink || !client?.phone) {
      Alert.alert('Erro', 'Telefone do cliente não disponível.');
      return;
    }

    const success = await sendPaymentViaWhatsApp(
      client.phone,
      paymentLink,
      state.settings.barbershopName
    );

    if (!success) {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp.');
    }
  };

  // Compartilhar link
  const handleShareLink = async () => {
    if (!paymentLink) return;

    await sharePaymentLink(paymentLink, state.settings.barbershopName);
  };

  // Mostrar QR Code
  const handleShowQRCode = () => {
    if (!paymentLink) {
      handleGeneratePaymentLink();
    }
    setShowQRCode(true);
  };

  // Registrar pagamento manual (dinheiro/cartão)
  const handleManualPayment = () => {
    if (!appointment) return;

    Alert.alert(
      'Confirmar Pagamento',
      `Confirmar recebimento de ${formatCurrency(totalAmount)} em ${
        paymentMethod === 'cash' ? 'dinheiro' : 'cartão'
      }?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            // Registrar receita financeira
            dispatch({
              type: 'ADD_FINANCIAL_RECORD',
              payload: {
                id: generateId(),
                type: 'income',
                category: 'service',
                amount: totalAmount,
                description: `${service?.name || 'Serviço'} - ${client?.name || 'Cliente'}`,
                date: new Date().toISOString().split('T')[0],
                barberId: appointment.barberId,
                appointmentId: appointment.id,
                paymentMethod: paymentMethod,
                createdAt: new Date().toISOString(),
              },
            });

            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }

            Alert.alert('Sucesso', 'Pagamento registrado com sucesso!', [
              { text: 'OK', onPress: () => router.back() },
            ]);
          },
        },
      ]
    );
  };

  // Registrar pagamento via link (quando confirmado externamente)
  const handleConfirmLinkPayment = () => {
    if (!appointment || !paymentLink) return;

    Alert.alert(
      'Confirmar Pagamento',
      'O cliente confirmou o pagamento via link?',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Confirmar',
          onPress: () => {
            // Registrar receita financeira
            dispatch({
              type: 'ADD_FINANCIAL_RECORD',
              payload: {
                id: generateId(),
                type: 'income',
                category: 'service',
                amount: totalAmount,
                description: `${service?.name || 'Serviço'} - ${client?.name || 'Cliente'}`,
                date: new Date().toISOString().split('T')[0],
                barberId: appointment.barberId,
                appointmentId: appointment.id,
                paymentMethod: paymentMethod === 'pix' ? 'pix' : 'stripe',
                paymentLinkId: paymentLink.id,
                createdAt: new Date().toISOString(),
              },
            });

            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }

            Alert.alert('Sucesso', 'Pagamento registrado com sucesso!', [
              { text: 'OK', onPress: () => router.back() },
            ]);
          },
        },
      ]
    );
  };

  if (!appointment) {
    return (
      <ScreenContainer className="flex-1 items-center justify-center">
        <Text className="text-muted">Agendamento não encontrado</Text>
      </ScreenContainer>
    );
  }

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
          title: 'Pagamento',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="p-4">
            {/* Resumo do Atendimento */}
            <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold text-lg mb-3">
                Resumo do Atendimento
              </Text>

              <View className="gap-2">
                <View className="flex-row justify-between">
                  <Text className="text-muted">Cliente</Text>
                  <Text className="text-foreground font-medium">
                    {client?.name || 'Cliente'}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-muted">Serviço</Text>
                  <Text className="text-foreground font-medium">
                    {service?.name || 'Serviço'}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-muted">Barbeiro</Text>
                  <Text className="text-foreground font-medium">
                    {barber?.name || 'Barbeiro'}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-muted">Data</Text>
                  <Text className="text-foreground font-medium">
                    {formatDate(appointment.date)} às {appointment.time}
                  </Text>
                </View>
                <View className="h-px bg-border my-2" />
                <View className="flex-row justify-between">
                  <Text className="text-foreground font-semibold text-lg">Total</Text>
                  <Text className="text-primary font-bold text-xl">
                    {formatCurrency(totalAmount)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Método de Pagamento */}
            <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold text-lg mb-3">
                Método de Pagamento
              </Text>

              <View className="gap-2">
                {/* PIX */}
                <TouchableOpacity
                  className={`flex-row items-center p-4 rounded-xl border ${
                    paymentMethod === 'pix'
                      ? 'border-primary bg-primary/10'
                      : 'border-border'
                  }`}
                  onPress={() => setPaymentMethod('pix')}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: '#32BCAD20' }}
                  >
                    <Text className="text-lg">💳</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">PIX</Text>
                    <Text className="text-muted text-sm">
                      Pagamento instantâneo via QR Code
                    </Text>
                  </View>
                  {paymentMethod === 'pix' && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>

                {/* Stripe */}
                <TouchableOpacity
                  className={`flex-row items-center p-4 rounded-xl border ${
                    paymentMethod === 'stripe'
                      ? 'border-primary bg-primary/10'
                      : 'border-border'
                  }`}
                  onPress={() => setPaymentMethod('stripe')}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: '#635BFF20' }}
                  >
                    <Text className="text-lg">💳</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">Link de Pagamento</Text>
                    <Text className="text-muted text-sm">
                      Enviar link via WhatsApp ou mostrar QR Code
                    </Text>
                  </View>
                  {paymentMethod === 'stripe' && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>

                {/* Cartão */}
                <TouchableOpacity
                  className={`flex-row items-center p-4 rounded-xl border ${
                    paymentMethod === 'card'
                      ? 'border-primary bg-primary/10'
                      : 'border-border'
                  }`}
                  onPress={() => setPaymentMethod('card')}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: colors.primary + '20' }}
                  >
                    <IconSymbol name="dollarsign.circle.fill" size={24} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">Cartão</Text>
                    <Text className="text-muted text-sm">
                      Débito ou crédito na maquininha
                    </Text>
                  </View>
                  {paymentMethod === 'card' && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>

                {/* Dinheiro */}
                <TouchableOpacity
                  className={`flex-row items-center p-4 rounded-xl border ${
                    paymentMethod === 'cash'
                      ? 'border-primary bg-primary/10'
                      : 'border-border'
                  }`}
                  onPress={() => setPaymentMethod('cash')}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: colors.success + '20' }}
                  >
                    <Text className="text-lg">💵</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">Dinheiro</Text>
                    <Text className="text-muted text-sm">Pagamento em espécie</Text>
                  </View>
                  {paymentMethod === 'cash' && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Ações de Pagamento */}
            {(paymentMethod === 'pix' || paymentMethod === 'stripe') && (
              <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                <Text className="text-foreground font-semibold text-lg mb-3">
                  Enviar Cobrança
                </Text>

                {!paymentLink ? (
                  <TouchableOpacity
                    className="bg-primary rounded-xl py-4 items-center active:opacity-80"
                    onPress={handleGeneratePaymentLink}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <ActivityIndicator color={colors.background} />
                    ) : (
                      <Text className="text-background font-semibold">
                        Gerar Link de Pagamento
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View className="gap-3">
                    {/* Link gerado */}
                    <View className="bg-background rounded-xl p-3 border border-border">
                      <Text className="text-muted text-xs mb-1">Link de Pagamento</Text>
                      <Text className="text-foreground text-sm" numberOfLines={2}>
                        {paymentLink.url}
                      </Text>
                    </View>

                    {/* Botões de ação */}
                    <View className="flex-row gap-3">
                      <TouchableOpacity
                        className="flex-1 bg-success rounded-xl py-3 flex-row items-center justify-center active:opacity-80"
                        onPress={handleSendWhatsApp}
                      >
                        <Text className="text-lg mr-2">📱</Text>
                        <Text className="text-background font-semibold">WhatsApp</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        className="flex-1 bg-primary rounded-xl py-3 flex-row items-center justify-center active:opacity-80"
                        onPress={handleShowQRCode}
                      >
                        <IconSymbol name="qrcode" size={20} color={colors.background} />
                        <Text className="text-background font-semibold ml-2">QR Code</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      className="border border-border rounded-xl py-3 flex-row items-center justify-center active:opacity-80"
                      onPress={handleShareLink}
                    >
                      <IconSymbol name="square.and.arrow.up" size={20} color={colors.foreground} />
                      <Text className="text-foreground font-medium ml-2">Compartilhar</Text>
                    </TouchableOpacity>

                    {/* Confirmar pagamento */}
                    <TouchableOpacity
                      className="bg-success rounded-xl py-4 items-center active:opacity-80 mt-2"
                      onPress={handleConfirmLinkPayment}
                    >
                      <Text className="text-background font-semibold">
                        Confirmar Pagamento Recebido
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Botão de pagamento manual */}
            {(paymentMethod === 'cash' || paymentMethod === 'card') && (
              <TouchableOpacity
                className="bg-success rounded-xl py-4 items-center active:opacity-80"
                onPress={handleManualPayment}
              >
                <Text className="text-background font-semibold text-lg">
                  Registrar Pagamento
                </Text>
              </TouchableOpacity>
            )}

            {/* QR Code Modal */}
            {showQRCode && paymentLink && (
              <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-foreground font-semibold text-lg">QR Code</Text>
                  <TouchableOpacity onPress={() => setShowQRCode(false)}>
                    <IconSymbol name="xmark" size={24} color={colors.muted} />
                  </TouchableOpacity>
                </View>

                {/* Placeholder para QR Code */}
                <View className="bg-white rounded-xl p-6 items-center justify-center mb-4">
                  <View className="w-48 h-48 bg-gray-200 rounded-xl items-center justify-center">
                    <IconSymbol name="qrcode" size={64} color="#333" />
                    <Text className="text-gray-600 text-sm mt-2">QR Code</Text>
                  </View>
                  <Text className="text-gray-600 text-center mt-3 text-sm">
                    Escaneie o código para pagar
                  </Text>
                  <Text className="text-gray-900 font-bold text-xl mt-2">
                    {formatCurrency(totalAmount)}
                  </Text>
                </View>

                <Text className="text-muted text-xs text-center">
                  O cliente pode escanear este código com o app do banco ou carteira digital
                </Text>
              </View>
            )}

            {/* Espaçador */}
            <View className="h-24" />
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
