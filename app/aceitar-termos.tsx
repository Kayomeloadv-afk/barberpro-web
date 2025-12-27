import { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Linking } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { acceptTerms, TERMS_VERSION, PRIVACY_VERSION } from "@/lib/consent";

export default function AceitarTermosScreen() {
  const colors = useColors();
  const router = useRouter();
  const [termsChecked, setTermsChecked] = useState(false);
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [loading, setLoading] = useState(false);

  const canContinue = termsChecked && privacyChecked;

  const handleAccept = async () => {
    if (!canContinue) return;
    
    setLoading(true);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await acceptTerms();
      router.replace('/welcome');
    } catch (error) {
      console.error('Erro ao aceitar termos:', error);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTerms = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTermsChecked(!termsChecked);
  };

  const togglePrivacy = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPrivacyChecked(!privacyChecked);
  };

  const openTerms = () => {
    router.push('/mais/legal/termos');
  };

  const openPrivacy = () => {
    router.push('/mais/legal/privacidade');
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      
      <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8">
          {/* Header */}
          <View className="items-center mb-8">
            <View
              className="w-20 h-20 rounded-2xl items-center justify-center mb-4"
              style={{ backgroundColor: colors.primary + '20' }}
            >
              <IconSymbol name="doc.text.fill" size={40} color={colors.primary} />
            </View>
            <Text className="text-2xl font-bold text-foreground text-center">
              Termos e Privacidade
            </Text>
            <Text className="text-base text-muted text-center mt-2">
              Para continuar, leia e aceite nossos termos
            </Text>
          </View>

          {/* Info Card */}
          <View className="bg-surface rounded-2xl p-4 mb-6 border border-border">
            <View className="flex-row items-start">
              <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
              <View className="flex-1 ml-3">
                <Text className="text-sm text-foreground leading-5">
                  Seus dados estão protegidos pela Lei Geral de Proteção de Dados (LGPD). 
                  Leia atentamente os documentos abaixo antes de aceitar.
                </Text>
              </View>
            </View>
          </View>

          {/* Terms Checkbox */}
          <TouchableOpacity
            onPress={toggleTerms}
            className="flex-row items-start bg-surface rounded-xl p-4 mb-3 border border-border"
            style={{ opacity: 1 }}
          >
            <View
              className="w-6 h-6 rounded-md items-center justify-center mr-3 mt-0.5"
              style={{
                backgroundColor: termsChecked ? colors.primary : 'transparent',
                borderWidth: termsChecked ? 0 : 2,
                borderColor: colors.border,
              }}
            >
              {termsChecked && (
                <IconSymbol name="checkmark" size={16} color="#fff" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-base text-foreground font-medium">
                Li e aceito os Termos de Uso
              </Text>
              <Text className="text-sm text-muted mt-1">
                Regras de utilização do aplicativo BarberPro
              </Text>
              <TouchableOpacity onPress={openTerms} className="mt-2">
                <Text className="text-sm font-medium" style={{ color: colors.primary }}>
                  Ler Termos de Uso →
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {/* Privacy Checkbox */}
          <TouchableOpacity
            onPress={togglePrivacy}
            className="flex-row items-start bg-surface rounded-xl p-4 mb-6 border border-border"
            style={{ opacity: 1 }}
          >
            <View
              className="w-6 h-6 rounded-md items-center justify-center mr-3 mt-0.5"
              style={{
                backgroundColor: privacyChecked ? colors.primary : 'transparent',
                borderWidth: privacyChecked ? 0 : 2,
                borderColor: colors.border,
              }}
            >
              {privacyChecked && (
                <IconSymbol name="checkmark" size={16} color="#fff" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-base text-foreground font-medium">
                Li e aceito a Política de Privacidade
              </Text>
              <Text className="text-sm text-muted mt-1">
                Como coletamos, usamos e protegemos seus dados
              </Text>
              <TouchableOpacity onPress={openPrivacy} className="mt-2">
                <Text className="text-sm font-medium" style={{ color: colors.primary }}>
                  Ler Política de Privacidade →
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {/* Version Info */}
          <View className="items-center mb-6">
            <Text className="text-xs text-muted">
              Termos v{TERMS_VERSION} | Privacidade v{PRIVACY_VERSION}
            </Text>
          </View>

          {/* Spacer */}
          <View className="flex-1" />

          {/* Accept Button */}
          <TouchableOpacity
            onPress={handleAccept}
            disabled={!canContinue || loading}
            className="py-4 rounded-xl items-center"
            style={{
              backgroundColor: canContinue ? colors.primary : colors.border,
              opacity: loading ? 0.7 : 1,
            }}
          >
            <Text
              className="text-lg font-semibold"
              style={{ color: canContinue ? '#fff' : colors.muted }}
            >
              {loading ? 'Processando...' : 'Aceitar e Continuar'}
            </Text>
          </TouchableOpacity>

          {/* Footer Note */}
          <Text className="text-xs text-muted text-center mt-4">
            Ao aceitar, você confirma que leu e concorda com os termos acima.
            Você pode revogar seu consentimento a qualquer momento.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
