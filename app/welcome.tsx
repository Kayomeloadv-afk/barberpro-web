import { useEffect, useState } from 'react';
import { View, Text, Image, Animated, Easing } from 'react-native';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import { useAuth } from '@/lib/auth-context';

export default function WelcomeScreen() {
  const colors = useColors();
  const { state } = useData();
  const { isAuthenticated } = useAuth();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));

  useEffect(() => {
    // Animação de entrada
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

    // Redirecionar após 2 segundos
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  return (
    <ScreenContainer 
      className="items-center justify-center" 
      edges={['top', 'bottom', 'left', 'right']}
    >
      <Animated.View 
        className="items-center"
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}
      >
        {/* Logo */}
        {state.settings.logoUrl ? (
          <Image
            source={{ uri: state.settings.logoUrl }}
            className="w-32 h-32 rounded-3xl mb-6"
            resizeMode="contain"
          />
        ) : (
          <View className="w-32 h-32 rounded-3xl bg-primary items-center justify-center mb-6">
            <IconSymbol name="scissors" size={64} color="#FFFFFF" />
          </View>
        )}

        {/* Nome da barbearia */}
        <Text className="text-3xl font-bold text-foreground text-center mb-2">
          {state.settings.barbershopName || 'BarberPro'}
        </Text>

        {/* Slogan */}
        <Text className="text-muted text-center text-lg">
          Gestão completa para sua barbearia
        </Text>

        {/* Indicador de carregamento */}
        <View className="mt-12">
          <View className="flex-row gap-2">
            {[0, 1, 2].map((i) => (
              <Animated.View
                key={i}
                className="w-2 h-2 rounded-full bg-primary"
                style={{
                  opacity: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                }}
              />
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Versão */}
      <View className="absolute bottom-8">
        <Text className="text-muted text-sm">Versão 1.0.0</Text>
      </View>
    </ScreenContainer>
  );
}
