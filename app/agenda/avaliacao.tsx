import { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData, generateId } from '@/lib/data-context';
import { ServiceReview } from '@/types';

export default function AvaliacaoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { state, dispatch } = useData();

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

  const services = useMemo(() => {
    if (!appointment) return [];
    return appointment.serviceIds
      .map((id) => state.services.find((s) => s.id === id))
      .filter(Boolean);
  }, [state.services, appointment]);

  // Check if already reviewed
  const existingReview = useMemo(() => {
    return state.serviceReviews.find((r) => r.appointmentId === appointmentId);
  }, [state.serviceReviews, appointmentId]);

  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [serviceQuality, setServiceQuality] = useState(existingReview?.serviceQuality || 0);
  const [punctuality, setPunctuality] = useState(existingReview?.punctuality || 0);
  const [cleanliness, setCleanliness] = useState(existingReview?.cleanliness || 0);
  const [wouldRecommend, setWouldRecommend] = useState(existingReview?.wouldRecommend ?? true);
  const [comment, setComment] = useState(existingReview?.comment || '');

  const handleRatingPress = (value: number, setter: (v: number) => void) => {
    setter(value);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSubmit = () => {
    if (rating === 0) {
      Alert.alert('Erro', 'Por favor, selecione uma avaliação geral.');
      return;
    }

    if (serviceQuality === 0 || punctuality === 0 || cleanliness === 0) {
      Alert.alert('Erro', 'Por favor, avalie todos os critérios.');
      return;
    }

    const review: ServiceReview = {
      id: existingReview?.id || generateId(),
      appointmentId: appointmentId!,
      clientId: appointment!.clientId,
      barberId: appointment!.barberId,
      rating,
      serviceQuality,
      punctuality,
      cleanliness,
      wouldRecommend,
      comment: comment.trim() || undefined,
      createdAt: existingReview?.createdAt || new Date().toISOString(),
    };

    if (existingReview) {
      dispatch({ type: 'UPDATE_SERVICE_REVIEW', payload: review });
    } else {
      dispatch({ type: 'ADD_SERVICE_REVIEW', payload: review });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Obrigado!',
      'Sua avaliação foi registrada com sucesso. Agradecemos seu feedback!',
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  const renderStars = (
    value: number,
    onPress: (v: number) => void,
    size: number = 32
  ) => {
    return (
      <View className="flex-row gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => onPress(star)}
            activeOpacity={0.7}
          >
            <IconSymbol
              name={star <= value ? 'star.fill' : 'star'}
              size={size}
              color={star <= value ? '#FFD700' : colors.muted}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (!appointment || !client || !barber) {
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
            title: 'Avaliação',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center p-6">
          <IconSymbol name="exclamationmark.triangle" size={64} color={colors.error} />
          <Text className="text-foreground text-xl font-bold mt-4">
            Agendamento não encontrado
          </Text>
        </ScreenContainer>
      </>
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
          title: existingReview ? 'Editar Avaliação' : 'Avaliar Atendimento',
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
            contentContainerStyle={{ paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header Info */}
            <View className="bg-primary/10 rounded-2xl p-4 border border-primary/30 mt-4 mb-6">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="star.fill" size={24} color={colors.primary} />
                <Text className="text-foreground text-lg font-bold ml-2">
                  Avalie seu atendimento
                </Text>
              </View>
              <Text className="text-muted">
                Sua opinião é muito importante para melhorarmos nossos serviços.
              </Text>
            </View>

            {/* Appointment Summary */}
            <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
              <Text className="text-muted text-sm mb-1">Atendimento</Text>
              <Text className="text-foreground font-medium">
                {services.map((s) => s?.name).join(', ')}
              </Text>
              <Text className="text-muted text-sm mt-2">Barbeiro</Text>
              <Text className="text-foreground font-medium">{barber.name}</Text>
            </View>

            {/* Overall Rating */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Avaliação Geral
              </Text>
              <View className="bg-surface rounded-2xl p-4 border border-border items-center">
                {renderStars(rating, (v) => handleRatingPress(v, setRating), 40)}
                <Text className="text-muted text-sm mt-2">
                  {rating === 0
                    ? 'Toque nas estrelas para avaliar'
                    : rating === 1
                    ? 'Muito ruim'
                    : rating === 2
                    ? 'Ruim'
                    : rating === 3
                    ? 'Regular'
                    : rating === 4
                    ? 'Bom'
                    : 'Excelente'}
                </Text>
              </View>
            </View>

            {/* Detailed Ratings */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Avaliação Detalhada
              </Text>
              <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                {/* Service Quality */}
                <View className="p-4 border-b border-border">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                      <IconSymbol name="scissors" size={20} color={colors.primary} />
                      <Text className="text-foreground font-medium ml-2">
                        Qualidade do Serviço
                      </Text>
                    </View>
                    {renderStars(serviceQuality, (v) =>
                      handleRatingPress(v, setServiceQuality), 24
                    )}
                  </View>
                </View>

                {/* Punctuality */}
                <View className="p-4 border-b border-border">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                      <IconSymbol name="clock" size={20} color={colors.primary} />
                      <Text className="text-foreground font-medium ml-2">
                        Pontualidade
                      </Text>
                    </View>
                    {renderStars(punctuality, (v) =>
                      handleRatingPress(v, setPunctuality), 24
                    )}
                  </View>
                </View>

                {/* Cleanliness */}
                <View className="p-4">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                      <IconSymbol name="sparkles" size={20} color={colors.primary} />
                      <Text className="text-foreground font-medium ml-2">
                        Limpeza e Ambiente
                      </Text>
                    </View>
                    {renderStars(cleanliness, (v) =>
                      handleRatingPress(v, setCleanliness), 24
                    )}
                  </View>
                </View>
              </View>
            </View>

            {/* Would Recommend */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Recomendaria?
              </Text>
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm mb-3">
                  Você recomendaria nossa barbearia para amigos e familiares?
                </Text>
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    className={`flex-1 rounded-xl py-3 items-center border ${
                      wouldRecommend
                        ? 'bg-success/10 border-success'
                        : 'bg-background border-border'
                    }`}
                    onPress={() => {
                      setWouldRecommend(true);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <View className="flex-row items-center">
                      <IconSymbol
                        name="hand.thumbsup.fill"
                        size={20}
                        color={wouldRecommend ? '#22C55E' : colors.muted}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          wouldRecommend ? 'text-success' : 'text-muted'
                        }`}
                      >
                        Sim
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className={`flex-1 rounded-xl py-3 items-center border ${
                      !wouldRecommend
                        ? 'bg-error/10 border-error'
                        : 'bg-background border-border'
                    }`}
                    onPress={() => {
                      setWouldRecommend(false);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <View className="flex-row items-center">
                      <IconSymbol
                        name="hand.thumbsdown.fill"
                        size={20}
                        color={!wouldRecommend ? '#EF4444' : colors.muted}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          !wouldRecommend ? 'text-error' : 'text-muted'
                        }`}
                      >
                        Não
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Comment */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Comentário (opcional)
              </Text>
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border min-h-[100px]"
                  placeholder="Conte-nos mais sobre sua experiência..."
                  placeholderTextColor={colors.muted}
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  textAlignVertical="top"
                  maxLength={500}
                />
                <Text className="text-muted text-xs mt-2 text-right">
                  {comment.length}/500 caracteres
                </Text>
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center active:opacity-80"
              onPress={handleSubmit}
            >
              <Text className="text-background font-semibold text-lg">
                {existingReview ? 'Atualizar Avaliação' : 'Enviar Avaliação'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
