import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Switch, Image, KeyboardAvoidingView, Platform } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
import { useThemeContext, type ThemeMode } from "@/lib/theme-provider";
import { pickImage, showImagePickerOptions, type ImageSource } from "@/lib/image-upload";

export default function ConfiguracoesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();
  const { themeMode, setThemeMode } = useThemeContext();

  const [barbershopName, setBarbershopName] = useState(state.settings.barbershopName);
  const [openTime, setOpenTime] = useState(state.settings.openTime);
  const [closeTime, setCloseTime] = useState(state.settings.closeTime);
  const [slotDuration, setSlotDuration] = useState(state.settings.slotDuration.toString());
  const [currency, setCurrency] = useState(state.settings.currency);
  const [birthdayBonusEnabled, setBirthdayBonusEnabled] = useState(state.settings.birthdayBonusEnabled ?? true);
  const [birthdayBonusPoints, setBirthdayBonusPoints] = useState((state.settings.birthdayBonusPoints || 200).toString());
  const [logoUrl, setLogoUrl] = useState(state.settings.logoUrl || '');
  const [referralEnabled, setReferralEnabled] = useState(state.settings.referralEnabled ?? true);
  const [referralBonusPoints, setReferralBonusPoints] = useState((state.settings.referralBonusPoints || 100).toString());
  const [referredBonusPoints, setReferredBonusPoints] = useState((state.settings.referredBonusPoints || 50).toString());

  const handlePickLogo = () => {
    showImagePickerOptions(async (source: ImageSource) => {
      const uri = await pickImage(source);
      if (uri) {
        setLogoUrl(uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });
  };

  const handleRemoveLogo = () => {
    Alert.alert(
      'Remover Logo',
      'Deseja remover a logomarca da barbearia?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => {
            setLogoUrl('');
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          },
        },
      ]
    );
  };

  const handleSave = () => {
    const duration = parseInt(slotDuration);
    if (isNaN(duration) || duration < 15 || duration > 120) {
      Alert.alert('Erro', 'A duração do slot deve ser entre 15 e 120 minutos');
      return;
    }

    const bonusPoints = parseInt(birthdayBonusPoints) || 200;

    const referralBonus = parseInt(referralBonusPoints) || 100;
    const referredBonus = parseInt(referredBonusPoints) || 50;

    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        barbershopName: barbershopName.trim() || 'Minha Barbearia',
        logoUrl: logoUrl || undefined,
        openTime,
        closeTime,
        slotDuration: duration,
        currency,
        workDays: state.settings.workDays,
        birthdayBonusEnabled,
        birthdayBonusPoints: bonusPoints,
        referralEnabled,
        referralBonusPoints: referralBonus,
        referredBonusPoints: referredBonus,
      },
    });

    Alert.alert('Sucesso', 'Configurações salvas com sucesso!');
  };

  const handleClearData = () => {
    Alert.alert(
      'Limpar Dados',
      'Esta ação irá apagar TODOS os dados do aplicativo (agendamentos, clientes, barbeiros, financeiro). Esta ação não pode ser desfeita. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar Tudo',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'CLEAR_ALL_DATA' });
            Alert.alert('Dados Limpos', 'Todos os dados foram apagados.');
          },
        },
      ]
    );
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
          title: 'Configurações',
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
            contentContainerStyle={{ paddingBottom: 120 }}
            keyboardShouldPersistTaps="handled"
          >
          {/* Aparência */}
          <View className="mt-4 mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Aparência
            </Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-3">
                <IconSymbol name="moon.fill" size={24} color={colors.primary} />
                <Text className="text-foreground font-medium ml-3">Tema do Aplicativo</Text>
              </View>
              <View className="flex-row gap-2">
                {[
                  { mode: 'light' as ThemeMode, label: 'Claro', icon: 'sun.max.fill' },
                  { mode: 'dark' as ThemeMode, label: 'Escuro', icon: 'moon.fill' },
                  { mode: 'system' as ThemeMode, label: 'Sistema', icon: 'gear' },
                ].map(({ mode, label, icon }) => (
                  <TouchableOpacity
                    key={mode}
                    className={`flex-1 rounded-xl py-3 items-center border ${
                      themeMode === mode
                        ? 'bg-primary/10 border-primary'
                        : 'bg-background border-border'
                    }`}
                    onPress={() => setThemeMode(mode)}
                  >
                    <IconSymbol 
                      name={icon as any} 
                      size={20} 
                      color={themeMode === mode ? colors.primary : colors.muted} 
                    />
                    <Text
                      className={`font-medium mt-1 text-sm ${
                        themeMode === mode ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text className="text-muted text-xs mt-3">
                Escolha entre tema claro, escuro ou siga a configuração do sistema
              </Text>
              
              {/* Link para Personalização de Cores */}
              <TouchableOpacity
                className="flex-row items-center justify-between mt-4 pt-4 border-t border-border active:opacity-70"
                onPress={() => router.push('/mais/cores' as any)}
              >
                <View className="flex-row items-center">
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: colors.primary + '20' }}
                  >
                    <IconSymbol name="paintbrush.fill" size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text className="text-foreground font-medium">Personalizar Cores</Text>
                    <Text className="text-muted text-sm">Altere as cores do aplicativo</Text>
                  </View>
                </View>
                <IconSymbol name="chevron.right" size={16} color={colors.muted} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Logomarca */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Logomarca
            </Text>
            <View className="bg-surface rounded-2xl p-4 border border-border items-center">
              {logoUrl ? (
                <View className="items-center">
                  <Image
                    source={{ uri: logoUrl }}
                    className="w-32 h-32 rounded-2xl mb-4"
                    resizeMode="contain"
                  />
                  <View className="flex-row gap-3">
                    <TouchableOpacity
                      className="bg-primary/10 rounded-xl px-4 py-2 flex-row items-center"
                      onPress={handlePickLogo}
                    >
                      <IconSymbol name="photo" size={18} color={colors.primary} />
                      <Text className="text-primary font-medium ml-2">Alterar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="bg-error/10 rounded-xl px-4 py-2 flex-row items-center"
                      onPress={handleRemoveLogo}
                    >
                      <IconSymbol name="trash.fill" size={18} color={colors.error} />
                      <Text className="text-error font-medium ml-2">Remover</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  className="items-center py-6"
                  onPress={handlePickLogo}
                >
                  <View className="w-24 h-24 rounded-2xl bg-primary/10 items-center justify-center mb-3">
                    <IconSymbol name="photo" size={40} color={colors.primary} />
                  </View>
                  <Text className="text-primary font-medium">Adicionar Logomarca</Text>
                  <Text className="text-muted text-sm mt-1">Toque para selecionar uma imagem</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Barbershop Info */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Informações da Barbearia
            </Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-muted text-sm mb-2">Nome da Barbearia</Text>
              <TextInput
                className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Nome da barbearia"
                placeholderTextColor={colors.muted}
                value={barbershopName}
                onChangeText={setBarbershopName}
              />
            </View>
          </View>

          {/* Operating Hours */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Horário de Funcionamento
            </Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row gap-4 mb-4">
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-2">Abertura (Padrão)</Text>
                  <TextInput
                    className="bg-background rounded-xl px-4 py-3 text-foreground border border-border text-center"
                    placeholder="08:00"
                    placeholderTextColor={colors.muted}
                    value={openTime}
                    onChangeText={setOpenTime}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-2">Fechamento (Padrão)</Text>
                  <TextInput
                    className="bg-background rounded-xl px-4 py-3 text-foreground border border-border text-center"
                    placeholder="20:00"
                    placeholderTextColor={colors.muted}
                    value={closeTime}
                    onChangeText={setCloseTime}
                  />
                </View>
              </View>
              <TouchableOpacity
                className="flex-row items-center justify-between bg-primary/10 rounded-xl p-3 active:opacity-80"
                onPress={() => router.push('/mais/horarios')}
              >
                <View className="flex-row items-center">
                  <IconSymbol name="clock.fill" size={20} color={colors.primary} />
                  <View className="ml-3">
                    <Text className="text-foreground font-medium">Horários por Dia da Semana</Text>
                    <Text className="text-muted text-sm">Configure horários diferentes para cada dia</Text>
                  </View>
                </View>
                <IconSymbol name="chevron.right" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Scheduling */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Agendamento</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-muted text-sm mb-2">Duração do Slot (minutos)</Text>
              <TextInput
                className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="30"
                placeholderTextColor={colors.muted}
                value={slotDuration}
                onChangeText={setSlotDuration}
                keyboardType="number-pad"
              />
              <Text className="text-muted text-xs mt-2">
                Intervalo entre horários disponíveis (15-120 min)
              </Text>
            </View>
          </View>

          {/* Currency */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Moeda</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row gap-2">
                {['BRL', 'USD', 'EUR'].map((curr) => (
                  <TouchableOpacity
                    key={curr}
                    className={`flex-1 rounded-xl py-3 items-center border ${
                      currency === curr
                        ? 'bg-primary/10 border-primary'
                        : 'bg-background border-border'
                    }`}
                    onPress={() => setCurrency(curr)}
                  >
                    <Text
                      className={`font-medium ${
                        currency === curr ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {curr}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Birthday Bonus */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Bônus de Aniversário</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <TouchableOpacity
                className="flex-row items-center justify-between mb-4"
                onPress={() => setBirthdayBonusEnabled(!birthdayBonusEnabled)}
              >
                <View className="flex-row items-center flex-1">
                  <IconSymbol name="gift.fill" size={24} color={colors.warning} />
                  <View className="ml-3">
                    <Text className="text-foreground font-medium">Ativar Bônus de Aniversário</Text>
                    <Text className="text-muted text-sm">Concede pontos extras no mês de aniversário</Text>
                  </View>
                </View>
                <View
                  className={`w-12 h-7 rounded-full justify-center ${birthdayBonusEnabled ? 'bg-warning items-end' : 'bg-muted/30 items-start'}`}
                >
                  <View className="w-5 h-5 rounded-full bg-white m-1" />
                </View>
              </TouchableOpacity>
              
              {birthdayBonusEnabled && (
                <>
                  <Text className="text-muted text-sm mb-2">Pontos de Bônus</Text>
                  <TextInput
                    className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                    placeholder="200"
                    placeholderTextColor={colors.muted}
                    value={birthdayBonusPoints}
                    onChangeText={setBirthdayBonusPoints}
                    keyboardType="number-pad"
                  />
                  <Text className="text-muted text-xs mt-2">
                    Pontos concedidos automaticamente no primeiro atendimento do mês de aniversário
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* Referral Program */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Programa de Indicações</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <TouchableOpacity
                className="flex-row items-center justify-between mb-4"
                onPress={() => setReferralEnabled(!referralEnabled)}
              >
                <View className="flex-row items-center flex-1">
                  <IconSymbol name="person.2.fill" size={24} color={colors.primary} />
                  <View className="ml-3">
                    <Text className="text-foreground font-medium">Ativar Indicações</Text>
                    <Text className="text-muted text-sm">Clientes ganham pontos ao indicar amigos</Text>
                  </View>
                </View>
                <View
                  className={`w-12 h-7 rounded-full justify-center ${referralEnabled ? 'bg-primary items-end' : 'bg-muted/30 items-start'}`}
                >
                  <View className="w-5 h-5 rounded-full bg-white m-1" />
                </View>
              </TouchableOpacity>
              
              {referralEnabled && (
                <>
                  <View className="mb-4">
                    <Text className="text-muted text-sm mb-2">Pontos para quem indica</Text>
                    <TextInput
                      className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                      placeholder="100"
                      placeholderTextColor={colors.muted}
                      value={referralBonusPoints}
                      onChangeText={setReferralBonusPoints}
                      keyboardType="number-pad"
                    />
                    <Text className="text-muted text-xs mt-1">
                      Pontos ganhos quando o indicado completa o primeiro atendimento
                    </Text>
                  </View>
                  <View>
                    <Text className="text-muted text-sm mb-2">Pontos para quem é indicado</Text>
                    <TextInput
                      className="bg-background rounded-xl px-4 py-3 text-foreground border border-border"
                      placeholder="50"
                      placeholderTextColor={colors.muted}
                      value={referredBonusPoints}
                      onChangeText={setReferredBonusPoints}
                      keyboardType="number-pad"
                    />
                    <Text className="text-muted text-xs mt-1">
                      Bônus de boas-vindas para novos clientes indicados
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            className="bg-primary rounded-xl py-4 items-center mb-6 active:opacity-80"
            onPress={handleSave}
          >
            <Text className="text-background font-semibold text-lg">Salvar Configurações</Text>
          </TouchableOpacity>

          {/* Danger Zone */}
          <View className="mb-8">
            <Text className="text-lg font-semibold text-error mb-3">Zona de Perigo</Text>
            <View className="bg-error/5 rounded-2xl p-4 border border-error/30">
              <Text className="text-foreground font-medium mb-2">Limpar Todos os Dados</Text>
              <Text className="text-muted text-sm mb-4">
                Remove todos os agendamentos, clientes, barbeiros e registros financeiros.
                Esta ação não pode ser desfeita.
              </Text>
              <TouchableOpacity
                className="bg-error/10 rounded-xl py-3 items-center border border-error/30 active:opacity-80"
                onPress={handleClearData}
              >
                <Text className="text-error font-semibold">Limpar Dados</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* App Info */}
            <View className="items-center pb-8">
              <Text className="text-muted text-sm">BarberPro v1.0.0</Text>
              <Text className="text-muted text-xs mt-1">
                Gestão completa para sua barbearia
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
