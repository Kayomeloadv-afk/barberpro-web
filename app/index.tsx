import { useEffect, useState } from 'react';
import { View, Text, Image, Animated, Easing, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import { hasAcceptedCurrentTerms } from '@/lib/consent';

export default function AccessScreen() {
  const colors = useColors();
  const { state } = useData();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));
  const [buttonAnim] = useState(new Animated.Value(0));
  const [checkingConsent, setCheckingConsent] = useState(true);

  useEffect(() => {
    // Verificar se o usuário já aceitou os termos
    const checkConsent = async () => {
      try {
        const hasAccepted = await hasAcceptedCurrentTerms();
        if (!hasAccepted) {
          // Redirecionar para tela de aceite de termos
          router.replace('/aceitar-termos');
          return;
        }
        setCheckingConsent(false);
        startAnimations();
      } catch (error) {
        console.error('Erro ao verificar consentimento:', error);
        setCheckingConsent(false);
        startAnimations();
      }
    };

    checkConsent();
  }, []);

  const startAnimations = () => {
    // Animação de entrada do logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Animação do botão com delay
    setTimeout(() => {
      Animated.timing(buttonAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    }, 600);
  };

  // Mostrar loading enquanto verifica consentimento
  if (checkingConsent) {
    return (
      <ScreenContainer 
        className="items-center justify-center" 
        edges={['top', 'bottom', 'left', 'right']}
        containerClassName="bg-background"
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer 
      className="items-center justify-center px-6" 
      edges={['top', 'bottom', 'left', 'right']}
      containerClassName="bg-background"
    >
      {/* Conteúdo Principal */}
      <Animated.View 
        className="items-center flex-1 justify-center"
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}
      >
        {/* Logo */}
        {state.settings.logoUrl ? (
          <Image
            source={{ uri: state.settings.logoUrl }}
            className="w-40 h-40 rounded-3xl mb-8"
            resizeMode="contain"
          />
        ) : (
          <View 
            className="w-40 h-40 rounded-3xl items-center justify-center mb-8"
            style={{ backgroundColor: colors.primary }}
          >
            <IconSymbol name="scissors" size={80} color="#FFFFFF" />
          </View>
        )}

        {/* Nome da barbearia */}
        <Text className="text-4xl font-bold text-foreground text-center mb-3">
          {state.settings.barbershopName || 'Minha Barbearia'}
        </Text>

        {/* Slogan */}
        <Text className="text-muted text-center text-lg mb-2">
          Gestão completa para sua barbearia
        </Text>

        {/* Endereço/Info (se disponível) */}
        {state.settings.address && (
          <View className="flex-row items-center mt-4">
            <IconSymbol name="house.fill" size={16} color={colors.muted} />
            <Text className="text-muted text-sm ml-2">
              {state.settings.address}
            </Text>
          </View>
        )}

        {state.settings.phone && (
          <View className="flex-row items-center mt-2">
            <IconSymbol name="phone.fill" size={16} color={colors.muted} />
            <Text className="text-muted text-sm ml-2">
              {state.settings.phone}
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Botões de Acesso */}
      <Animated.View 
        className="w-full mb-8"
        style={{
          opacity: buttonAnim,
          transform: [{
            translateY: buttonAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          }],
        }}
      >
        {/* Botão Principal - Entrar com Login */}
        <TouchableOpacity
          className="w-full py-4 rounded-2xl items-center justify-center flex-row active:opacity-80"
          style={{ backgroundColor: colors.primary }}
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            router.push('/login');
          }}
        >
          <IconSymbol name="lock.fill" size={24} color="#FFFFFF" />
          <Text className="text-white font-bold text-lg ml-3">
            Entrar com Login
          </Text>
        </TouchableOpacity>

        {/* Botão Secundário - Acesso Rápido */}
        <TouchableOpacity
          className="w-full py-4 rounded-2xl items-center justify-center flex-row active:opacity-80 mt-3 border border-border"
          style={{ backgroundColor: colors.surface }}
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            router.replace('/(tabs)');
          }}
        >
          <IconSymbol name="arrow.right.circle.fill" size={24} color={colors.primary} />
          <Text className="font-semibold text-lg ml-3" style={{ color: colors.primary }}>
            Acesso Rápido (Demo)
          </Text>
        </TouchableOpacity>

        {/* Texto de ajuda */}
        <Text className="text-muted text-center text-sm mt-4">
          Faça login com PIN, Google ou Apple
        </Text>
      </Animated.View>

      {/* Versão */}
      <View className="absolute bottom-4">
        <Text className="text-muted text-xs">BarberPro v1.0.0</Text>
      </View>
    </ScreenContainer>
  );
}
