import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { createUnit, grantUnitAccess, setCurrentUnitId } from '@/lib/units';
import { useAuth } from '@/lib/auth-context';
import { BarbershopUnit, UnitType, UnitStatus } from '@/types';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
];

export default function NewUnitScreen() {
  const colors = useColors();
  const { currentUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<UnitType>('owned');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('19:00');
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);

  const toggleWorkDay = (day: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (workDays.includes(day)) {
      setWorkDays(workDays.filter((d) => d !== day));
    } else {
      setWorkDays([...workDays, day].sort());
    }
  };

  const validateForm = (): boolean => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome da unidade');
      return false;
    }
    if (!address.trim()) {
      Alert.alert('Erro', 'Digite o endereço');
      return false;
    }
    if (!city.trim()) {
      Alert.alert('Erro', 'Digite a cidade');
      return false;
    }
    if (!state.trim()) {
      Alert.alert('Erro', 'Digite o estado');
      return false;
    }
    if (!phone.trim()) {
      Alert.alert('Erro', 'Digite o telefone');
      return false;
    }
    if (workDays.length === 0) {
      Alert.alert('Erro', 'Selecione pelo menos um dia de funcionamento');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const newUnit = await createUnit({
        name: name.trim(),
        type,
        status: 'active',
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        zipCode: zipCode.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        openTime,
        closeTime,
        workDays,
      });

      // Conceder acesso ao usuário atual como gerente
      if (currentUser) {
        await grantUnitAccess(currentUser.id, newUnit.id, 'manager', {
          canViewFinancials: true,
          canEditSettings: true,
          canManageStaff: true,
        });
      }

      // Definir como unidade ativa
      await setCurrentUnitId(newUnit.id);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Sucesso',
        'Unidade cadastrada com sucesso!',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error) {
      console.error('Erro ao criar unidade:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Erro', 'Não foi possível criar a unidade. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatPhone = (text: string) => {
    const numbers = text.replace(/\D/g, '');
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
  };

  const formatZipCode = (text: string) => {
    const numbers = text.replace(/\D/g, '');
    return numbers.replace(/(\d{5})(\d{0,3})/, '$1-$2');
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Nova Unidade',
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
        }}
      />
      <ScreenContainer>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Informações Básicas */}
            <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Informações Básicas
              </Text>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-1">Nome da Unidade *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Ex: Barbearia Centro"
                  placeholderTextColor={colors.muted}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                  style={{ color: colors.foreground }}
                />
              </View>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-2">Tipo de Unidade</Text>
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => setType('owned')}
                    className={`flex-1 p-3 rounded-xl border ${
                      type === 'owned' ? 'border-primary bg-primary/10' : 'border-border'
                    }`}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center justify-center">
                      <IconSymbol
                        name="building.fill"
                        size={18}
                        color={type === 'owned' ? colors.primary : colors.muted}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          type === 'owned' ? 'text-primary' : 'text-muted'
                        }`}
                      >
                        Própria
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setType('franchise')}
                    className={`flex-1 p-3 rounded-xl border ${
                      type === 'franchise' ? 'border-primary bg-primary/10' : 'border-border'
                    }`}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center justify-center">
                      <IconSymbol
                        name="network"
                        size={18}
                        color={type === 'franchise' ? colors.primary : colors.muted}
                      />
                      <Text
                        className={`ml-2 font-medium ${
                          type === 'franchise' ? 'text-primary' : 'text-muted'
                        }`}
                      >
                        Franquia
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Endereço */}
            <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Endereço
              </Text>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-1">Endereço *</Text>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Rua, número, bairro"
                  placeholderTextColor={colors.muted}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                  style={{ color: colors.foreground }}
                />
              </View>

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-1">Cidade *</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="Cidade"
                    placeholderTextColor={colors.muted}
                    className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                    style={{ color: colors.foreground }}
                  />
                </View>
                <View className="w-24">
                  <Text className="text-muted text-sm mb-1">Estado *</Text>
                  <TextInput
                    value={state}
                    onChangeText={(text) => setState(text.toUpperCase().slice(0, 2))}
                    placeholder="UF"
                    placeholderTextColor={colors.muted}
                    className="bg-background border border-border rounded-xl px-4 py-3 text-foreground text-center"
                    style={{ color: colors.foreground }}
                    maxLength={2}
                    autoCapitalize="characters"
                  />
                </View>
              </View>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-1">CEP</Text>
                <TextInput
                  value={zipCode}
                  onChangeText={(text) => setZipCode(formatZipCode(text))}
                  placeholder="00000-000"
                  placeholderTextColor={colors.muted}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                  style={{ color: colors.foreground }}
                  keyboardType="numeric"
                  maxLength={9}
                />
              </View>
            </View>

            {/* Contato */}
            <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Contato
              </Text>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-1">Telefone *</Text>
                <TextInput
                  value={phone}
                  onChangeText={(text) => setPhone(formatPhone(text))}
                  placeholder="(00) 00000-0000"
                  placeholderTextColor={colors.muted}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                  style={{ color: colors.foreground }}
                  keyboardType="phone-pad"
                  maxLength={15}
                />
              </View>

              <View>
                <Text className="text-muted text-sm mb-1">E-mail</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="contato@barbearia.com"
                  placeholderTextColor={colors.muted}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                  style={{ color: colors.foreground }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Horário de Funcionamento */}
            <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Horário de Funcionamento
              </Text>

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-1">Abertura</Text>
                  <TextInput
                    value={openTime}
                    onChangeText={setOpenTime}
                    placeholder="09:00"
                    placeholderTextColor={colors.muted}
                    className="bg-background border border-border rounded-xl px-4 py-3 text-foreground text-center"
                    style={{ color: colors.foreground }}
                    maxLength={5}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-1">Fechamento</Text>
                  <TextInput
                    value={closeTime}
                    onChangeText={setCloseTime}
                    placeholder="19:00"
                    placeholderTextColor={colors.muted}
                    className="bg-background border border-border rounded-xl px-4 py-3 text-foreground text-center"
                    style={{ color: colors.foreground }}
                    maxLength={5}
                  />
                </View>
              </View>

              <Text className="text-muted text-sm mb-2">Dias de Funcionamento</Text>
              <View className="flex-row flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => (
                  <TouchableOpacity
                    key={day.value}
                    onPress={() => toggleWorkDay(day.value)}
                    className={`px-4 py-2 rounded-full ${
                      workDays.includes(day.value)
                        ? 'bg-primary'
                        : 'bg-background border border-border'
                    }`}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`font-medium ${
                        workDays.includes(day.value) ? 'text-white' : 'text-muted'
                      }`}
                    >
                      {day.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Botão Salvar */}
            <TouchableOpacity
              onPress={handleSave}
              disabled={isLoading}
              className={`bg-primary py-4 rounded-xl items-center ${
                isLoading ? 'opacity-50' : ''
              }`}
              activeOpacity={0.8}
            >
              <Text className="text-white font-bold text-lg">
                {isLoading ? 'Salvando...' : 'Cadastrar Unidade'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
