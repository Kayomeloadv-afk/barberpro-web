import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, Image, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import { useAuth, getRoleName, getRoleColor } from '@/lib/auth-context';
import { User } from '@/types';
import { getLoginUrl } from '@/constants/oauth';

// Warm up browser for faster OAuth
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const colors = useColors();
  const { state } = useData();
  const { login, isAuthenticated } = useAuth();
  const [pin, setPin] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSocialLoading, setIsSocialLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'pin' | 'social' | null>(null);

  // Redirecionar se já estiver autenticado
  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated]);

  const activeUsers = state.users.filter(u => u.isActive);
  const hasUsers = activeUsers.length > 0;

  const handlePinInput = (digit: string) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      if (newPin.length === 4) {
        handleLogin(newPin);
      }
    }
  };

  const handleDeletePin = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleLogin = async (pinCode: string) => {
    setIsLoading(true);
    const result = await login(pinCode);
    setIsLoading(false);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Erro', result.error || 'PIN inválido');
      setPin('');
    }
  };

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setPin('');
    setLoginMethod(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleBackToUsers = () => {
    setSelectedUser(null);
    setPin('');
    setLoginMethod(null);
  };

  const handleSocialLogin = async (provider: 'google' | 'apple') => {
    try {
      setIsSocialLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const loginUrl = getLoginUrl();
      
      if (Platform.OS === 'web') {
        // Na web, redireciona diretamente
        window.location.href = loginUrl;
      } else {
        // No mobile, abre o browser
        const result = await WebBrowser.openAuthSessionAsync(
          loginUrl,
          undefined,
          {
            showInRecents: true,
            preferEphemeralSession: false,
          }
        );

        if (result.type === 'success') {
          // O callback OAuth vai lidar com o resto
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (result.type === 'cancel') {
          // Usuário cancelou
          setIsSocialLoading(false);
        }
      }
    } catch (error) {
      console.error('Erro no login social:', error);
      Alert.alert('Erro', 'Não foi possível iniciar o login. Tente novamente.');
      setIsSocialLoading(false);
    }
  };

  // Se não há usuários cadastrados, mostrar opção de criar
  if (!hasUsers) {
    return (
      <ScreenContainer className="p-6" edges={['top', 'bottom', 'left', 'right']}>
        <View className="flex-1 items-center justify-center">
          {state.settings.logoUrl ? (
            <Image
              source={{ uri: state.settings.logoUrl }}
              className="w-24 h-24 rounded-2xl mb-6"
              resizeMode="contain"
            />
          ) : (
            <View className="w-24 h-24 rounded-2xl bg-primary/10 items-center justify-center mb-6">
              <IconSymbol name="scissors" size={48} color={colors.primary} />
            </View>
          )}
          
          <Text className="text-2xl font-bold text-foreground mb-2">
            {state.settings.barbershopName}
          </Text>
          <Text className="text-muted text-center mb-8">
            Configure os usuários do sistema para começar
          </Text>

          {/* Botões de Login Social */}
          <View className="w-full max-w-xs gap-3 mb-6">
            <TouchableOpacity
              className="bg-white border border-border rounded-xl px-6 py-4 flex-row items-center justify-center active:opacity-80"
              onPress={() => handleSocialLogin('google')}
              disabled={isSocialLoading}
            >
              {isSocialLoading ? (
                <ActivityIndicator size="small" color={colors.foreground} />
              ) : (
                <>
                  <View className="w-6 h-6 mr-3 items-center justify-center">
                    <Text className="text-lg">G</Text>
                  </View>
                  <Text className="text-foreground font-semibold">
                    Continuar com Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                className="bg-black rounded-xl px-6 py-4 flex-row items-center justify-center active:opacity-80"
                onPress={() => handleSocialLogin('apple')}
                disabled={isSocialLoading}
              >
                {isSocialLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <View className="w-6 h-6 mr-3 items-center justify-center">
                      <Text className="text-lg text-white"></Text>
                    </View>
                    <Text className="text-white font-semibold">
                      Continuar com Apple
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row items-center w-full max-w-xs mb-6">
            <View className="flex-1 h-px bg-border" />
            <Text className="text-muted mx-4">ou</Text>
            <View className="flex-1 h-px bg-border" />
          </View>

          <TouchableOpacity
            className="bg-primary rounded-xl px-8 py-4 active:opacity-80"
            onPress={() => router.push('/mais/usuarios')}
          >
            <Text className="text-background font-semibold text-lg">
              Configurar Usuários
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="mt-4 py-3"
            onPress={() => router.replace('/(tabs)')}
          >
            <Text className="text-muted">
              Continuar sem login
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  // Tela de seleção de usuário
  if (!selectedUser) {
    return (
      <ScreenContainer className="p-6" edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-8">
            {state.settings.logoUrl ? (
              <Image
                source={{ uri: state.settings.logoUrl }}
                className="w-20 h-20 rounded-2xl mb-4"
                resizeMode="contain"
              />
            ) : (
              <View className="w-20 h-20 rounded-2xl bg-primary/10 items-center justify-center mb-4">
                <IconSymbol name="scissors" size={40} color={colors.primary} />
              </View>
            )}
            <Text className="text-2xl font-bold text-foreground">
              {state.settings.barbershopName}
            </Text>
            <Text className="text-muted mt-1">Selecione seu perfil</Text>
          </View>

          <View className="gap-3">
            {activeUsers.map((user) => {
              const barber = user.barberId 
                ? state.barbers.find(b => b.id === user.barberId)
                : null;
              
              return (
                <TouchableOpacity
                  key={user.id}
                  className="bg-surface rounded-2xl p-4 border border-border flex-row items-center active:opacity-80"
                  onPress={() => handleSelectUser(user)}
                >
                  <View 
                    className="w-12 h-12 rounded-full items-center justify-center mr-4"
                    style={{ backgroundColor: getRoleColor(user.role) + '20' }}
                  >
                    {barber?.photoUrl ? (
                      <Image
                        source={{ uri: barber.photoUrl }}
                        className="w-12 h-12 rounded-full"
                      />
                    ) : (
                      <IconSymbol 
                        name={user.role === 'barber' ? 'scissors' : user.role === 'manager' ? 'crown.fill' : 'person.fill'} 
                        size={24} 
                        color={getRoleColor(user.role)} 
                      />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-semibold text-lg">
                      {user.name}
                    </Text>
                    <Text style={{ color: getRoleColor(user.role) }} className="text-sm font-medium">
                      {getRoleName(user.role)}
                    </Text>
                  </View>
                  <IconSymbol name="chevron.right" size={20} color={colors.muted} />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Separador */}
          <View className="flex-row items-center my-6">
            <View className="flex-1 h-px bg-border" />
            <Text className="text-muted mx-4">ou acesse com</Text>
            <View className="flex-1 h-px bg-border" />
          </View>

          {/* Botões de Login Social */}
          <View className="gap-3">
            <TouchableOpacity
              className="bg-white border border-border rounded-xl px-6 py-3 flex-row items-center justify-center active:opacity-80"
              onPress={() => handleSocialLogin('google')}
              disabled={isSocialLoading}
            >
              {isSocialLoading ? (
                <ActivityIndicator size="small" color={colors.foreground} />
              ) : (
                <>
                  <View className="w-5 h-5 mr-3 items-center justify-center">
                    <Text className="text-base font-bold" style={{ color: '#4285F4' }}>G</Text>
                  </View>
                  <Text className="text-foreground font-medium">
                    Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                className="bg-black rounded-xl px-6 py-3 flex-row items-center justify-center active:opacity-80"
                onPress={() => handleSocialLogin('apple')}
                disabled={isSocialLoading}
              >
                {isSocialLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <View className="w-5 h-5 mr-3 items-center justify-center">
                      <Text className="text-base text-white"></Text>
                    </View>
                    <Text className="text-white font-medium">
                      Apple
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            className="mt-6 py-3 items-center"
            onPress={() => router.replace('/(tabs)')}
          >
            <Text className="text-muted">Continuar sem login</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
    );
  }

  // Tela de seleção de método de login
  if (!loginMethod) {
    return (
      <ScreenContainer className="p-6" edges={['top', 'bottom', 'left', 'right']}>
        <View className="flex-1 items-center justify-center">
          {/* Header com botão voltar */}
          <TouchableOpacity
            className="absolute top-0 left-0 p-2"
            onPress={handleBackToUsers}
          >
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>

          {/* Avatar do usuário */}
          <View 
            className="w-20 h-20 rounded-full items-center justify-center mb-4"
            style={{ backgroundColor: getRoleColor(selectedUser.role) + '20' }}
          >
            <IconSymbol 
              name={selectedUser.role === 'barber' ? 'scissors' : selectedUser.role === 'manager' ? 'crown.fill' : 'person.fill'} 
              size={36} 
              color={getRoleColor(selectedUser.role)} 
            />
          </View>

          <Text className="text-xl font-bold text-foreground mb-1">
            {selectedUser.name}
          </Text>
          <Text style={{ color: getRoleColor(selectedUser.role) }} className="text-sm font-medium mb-8">
            {getRoleName(selectedUser.role)}
          </Text>

          <Text className="text-muted mb-6">Como deseja entrar?</Text>

          {/* Opções de login */}
          <View className="w-full max-w-xs gap-3">
            <TouchableOpacity
              className="bg-primary rounded-xl px-6 py-4 flex-row items-center justify-center active:opacity-80"
              onPress={() => setLoginMethod('pin')}
            >
              <IconSymbol name="lock.fill" size={20} color={colors.background} />
              <Text className="text-background font-semibold ml-3">
                Entrar com PIN
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-white border border-border rounded-xl px-6 py-4 flex-row items-center justify-center active:opacity-80"
              onPress={() => handleSocialLogin('google')}
              disabled={isSocialLoading}
            >
              {isSocialLoading ? (
                <ActivityIndicator size="small" color={colors.foreground} />
              ) : (
                <>
                  <View className="w-5 h-5 mr-3 items-center justify-center">
                    <Text className="text-base font-bold" style={{ color: '#4285F4' }}>G</Text>
                  </View>
                  <Text className="text-foreground font-semibold">
                    Entrar com Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                className="bg-black rounded-xl px-6 py-4 flex-row items-center justify-center active:opacity-80"
                onPress={() => handleSocialLogin('apple')}
                disabled={isSocialLoading}
              >
                {isSocialLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <View className="w-5 h-5 mr-3 items-center justify-center">
                      <Text className="text-base text-white"></Text>
                    </View>
                    <Text className="text-white font-semibold">
                      Entrar com Apple
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScreenContainer>
    );
  }

  // Tela de entrada de PIN
  return (
    <ScreenContainer className="p-6" edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center">
          {/* Header com botão voltar */}
          <TouchableOpacity
            className="absolute top-0 left-0 p-2"
            onPress={() => setLoginMethod(null)}
          >
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>

          {/* Avatar do usuário */}
          <View 
            className="w-20 h-20 rounded-full items-center justify-center mb-4"
            style={{ backgroundColor: getRoleColor(selectedUser.role) + '20' }}
          >
            <IconSymbol 
              name={selectedUser.role === 'barber' ? 'scissors' : selectedUser.role === 'manager' ? 'crown.fill' : 'person.fill'} 
              size={36} 
              color={getRoleColor(selectedUser.role)} 
            />
          </View>

          <Text className="text-xl font-bold text-foreground mb-1">
            {selectedUser.name}
          </Text>
          <Text style={{ color: getRoleColor(selectedUser.role) }} className="text-sm font-medium mb-8">
            {getRoleName(selectedUser.role)}
          </Text>

          {/* Indicadores de PIN */}
          <View className="flex-row gap-4 mb-8">
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                className={`w-4 h-4 rounded-full ${
                  pin.length > i ? 'bg-primary' : 'bg-border'
                }`}
              />
            ))}
          </View>

          <Text className="text-muted mb-6">Digite seu PIN de 4 dígitos</Text>

          {/* Teclado numérico */}
          <View className="gap-4">
            {[[1, 2, 3], [4, 5, 6], [7, 8, 9], ['', 0, 'del']].map((row, rowIndex) => (
              <View key={rowIndex} className="flex-row gap-4 justify-center">
                {row.map((digit, digitIndex) => {
                  if (digit === '') {
                    return <View key={digitIndex} className="w-20 h-16" />;
                  }
                  if (digit === 'del') {
                    return (
                      <TouchableOpacity
                        key={digitIndex}
                        className="w-20 h-16 rounded-2xl bg-surface items-center justify-center active:opacity-80"
                        onPress={handleDeletePin}
                      >
                        <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
                      </TouchableOpacity>
                    );
                  }
                  return (
                    <TouchableOpacity
                      key={digitIndex}
                      className="w-20 h-16 rounded-2xl bg-surface items-center justify-center active:opacity-80"
                      onPress={() => handlePinInput(digit.toString())}
                      disabled={isLoading}
                    >
                      <Text className="text-2xl font-semibold text-foreground">
                        {digit}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
