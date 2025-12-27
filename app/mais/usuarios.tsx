import { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ScrollView, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { useData } from '@/lib/data-context';
import { getRoleName, getRoleColor } from '@/lib/auth-context';
import { User, UserRole } from '@/types';

export default function UsuariosScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('assistant');
  const [pin, setPin] = useState('');
  const [barberId, setBarberId] = useState<string | undefined>(undefined);

  const activeUsers = state.users.filter(u => u.isActive);

  const resetForm = () => {
    setName('');
    setRole('assistant');
    setPin('');
    setBarberId(undefined);
    setEditingUser(null);
  };

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setName(user.name);
      setRole(user.role);
      setPin(user.pin);
      setBarberId(user.barberId);
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    resetForm();
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome do usuário');
      return;
    }
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      Alert.alert('Erro', 'O PIN deve ter exatamente 4 dígitos numéricos');
      return;
    }
    
    // Verificar se PIN já existe (exceto para o usuário sendo editado)
    const existingPin = state.users.find(u => u.pin === pin && u.id !== editingUser?.id);
    if (existingPin) {
      Alert.alert('Erro', 'Este PIN já está em uso por outro usuário');
      return;
    }

    if (role === 'barber' && !barberId) {
      Alert.alert('Erro', 'Selecione o barbeiro vinculado a este perfil');
      return;
    }

    const userData: User = {
      id: editingUser?.id || Date.now().toString(),
      name: name.trim(),
      role,
      pin,
      barberId: role === 'barber' ? barberId : undefined,
      isActive: true,
      createdAt: editingUser?.createdAt || new Date().toISOString(),
    };

    if (editingUser) {
      dispatch({ type: 'UPDATE_USER', payload: userData });
    } else {
      dispatch({ type: 'ADD_USER', payload: userData });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    handleCloseModal();
  };

  const handleDelete = (user: User) => {
    Alert.alert(
      'Excluir Usuário',
      `Deseja excluir o usuário "${user.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_USER', payload: user.id });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const roles: { value: UserRole; label: string; description: string }[] = [
    { value: 'manager', label: 'Gestor', description: 'Acesso total ao sistema' },
    { value: 'assistant', label: 'Assistente', description: 'Agendamentos e clientes' },
    { value: 'barber', label: 'Barbeiro', description: 'Visualiza própria produção' },
  ];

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
          title: 'Usuários do Sistema',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Info */}
          <View className="mt-4 mb-4 bg-primary/10 rounded-2xl p-4 border border-primary/20">
            <View className="flex-row items-center mb-2">
              <IconSymbol name="exclamationmark.triangle.fill" size={20} color={colors.primary} />
              <Text className="text-primary font-semibold ml-2">Sobre os Perfis</Text>
            </View>
            <Text className="text-muted text-sm">
              Cada usuário tem um PIN de 4 dígitos para acesso. O Gestor tem acesso total, 
              o Assistente gerencia agendamentos e clientes, e o Barbeiro visualiza sua própria produção.
            </Text>
          </View>

          {/* Lista de usuários */}
          {activeUsers.length === 0 ? (
            <View className="bg-surface rounded-2xl p-8 items-center border border-border">
              <IconSymbol name="person.2.fill" size={48} color={colors.muted} />
              <Text className="text-muted mt-4 text-center">
                Nenhum usuário cadastrado.{'\n'}Adicione usuários para controlar o acesso.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {activeUsers.map((user) => {
                const barber = user.barberId 
                  ? state.barbers.find(b => b.id === user.barberId)
                  : null;
                
                return (
                  <View
                    key={user.id}
                    className="bg-surface rounded-2xl p-4 border border-border"
                  >
                    <View className="flex-row items-center">
                      <View 
                        className="w-12 h-12 rounded-full items-center justify-center mr-3"
                        style={{ backgroundColor: getRoleColor(user.role) + '20' }}
                      >
                        <IconSymbol 
                          name={user.role === 'barber' ? 'scissors' : user.role === 'manager' ? 'crown.fill' : 'person.fill'} 
                          size={24} 
                          color={getRoleColor(user.role)} 
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-foreground font-semibold text-lg">
                          {user.name}
                        </Text>
                        <Text style={{ color: getRoleColor(user.role) }} className="text-sm font-medium">
                          {getRoleName(user.role)}
                          {barber && ` • ${barber.name}`}
                        </Text>
                      </View>
                      <View className="flex-row gap-2">
                        <TouchableOpacity
                          className="p-2"
                          onPress={() => handleOpenModal(user)}
                        >
                          <IconSymbol name="pencil" size={20} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          className="p-2"
                          onPress={() => handleDelete(user)}
                        >
                          <IconSymbol name="trash.fill" size={20} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View className="mt-3 pt-3 border-t border-border flex-row items-center">
                      <Text className="text-muted text-sm">PIN: </Text>
                      <Text className="text-foreground font-mono">••••</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Botão adicionar */}
          <TouchableOpacity
            className="bg-primary rounded-xl py-4 items-center mt-6 mb-8 active:opacity-80"
            onPress={() => handleOpenModal()}
          >
            <View className="flex-row items-center">
              <IconSymbol name="plus" size={20} color={colors.background} />
              <Text className="text-background font-semibold text-lg ml-2">
                Adicionar Usuário
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* Modal de adicionar/editar */}
        <Modal visible={showModal} animationType="slide" transparent>
          <View className="flex-1 bg-black/50 justify-end">
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <View className="bg-background rounded-t-3xl p-6 max-h-[90%]">
                <View className="flex-row items-center justify-between mb-6">
                  <Text className="text-xl font-bold text-foreground">
                    {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                  </Text>
                  <TouchableOpacity onPress={handleCloseModal}>
                    <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Nome */}
                  <View className="mb-4">
                    <Text className="text-muted text-sm mb-2">Nome</Text>
                    <TextInput
                      className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                      placeholder="Nome do usuário"
                      placeholderTextColor={colors.muted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>

                  {/* Perfil */}
                  <View className="mb-4">
                    <Text className="text-muted text-sm mb-2">Perfil de Acesso</Text>
                    <View className="gap-2">
                      {roles.map((r) => (
                        <TouchableOpacity
                          key={r.value}
                          className={`rounded-xl p-4 border ${
                            role === r.value
                              ? 'border-primary bg-primary/10'
                              : 'border-border bg-surface'
                          }`}
                          onPress={() => setRole(r.value)}
                        >
                          <View className="flex-row items-center">
                            <View 
                              className="w-10 h-10 rounded-full items-center justify-center mr-3"
                              style={{ backgroundColor: getRoleColor(r.value) + '20' }}
                            >
                              <IconSymbol 
                                name={r.value === 'barber' ? 'scissors' : r.value === 'manager' ? 'crown.fill' : 'person.fill'} 
                                size={20} 
                                color={getRoleColor(r.value)} 
                              />
                            </View>
                            <View className="flex-1">
                              <Text className={`font-semibold ${role === r.value ? 'text-primary' : 'text-foreground'}`}>
                                {r.label}
                              </Text>
                              <Text className="text-muted text-sm">{r.description}</Text>
                            </View>
                            {role === r.value && (
                              <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                            )}
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Barbeiro vinculado (se perfil for barbeiro) */}
                  {role === 'barber' && (
                    <View className="mb-4">
                      <Text className="text-muted text-sm mb-2">Barbeiro Vinculado</Text>
                      <View className="gap-2">
                        {state.barbers.filter(b => b.isActive).map((barber) => (
                          <TouchableOpacity
                            key={barber.id}
                            className={`rounded-xl p-4 border flex-row items-center ${
                              barberId === barber.id
                                ? 'border-primary bg-primary/10'
                                : 'border-border bg-surface'
                            }`}
                            onPress={() => setBarberId(barber.id)}
                          >
                            <IconSymbol name="scissors" size={20} color={colors.primary} />
                            <Text className={`ml-3 flex-1 ${barberId === barber.id ? 'text-primary font-semibold' : 'text-foreground'}`}>
                              {barber.name}
                            </Text>
                            {barberId === barber.id && (
                              <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                            )}
                          </TouchableOpacity>
                        ))}
                        {state.barbers.filter(b => b.isActive).length === 0 && (
                          <Text className="text-muted text-center py-4">
                            Nenhum barbeiro cadastrado. Cadastre barbeiros primeiro.
                          </Text>
                        )}
                      </View>
                    </View>
                  )}

                  {/* PIN */}
                  <View className="mb-6">
                    <Text className="text-muted text-sm mb-2">PIN de Acesso (4 dígitos)</Text>
                    <TextInput
                      className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border text-center text-2xl font-mono tracking-widest"
                      placeholder="0000"
                      placeholderTextColor={colors.muted}
                      value={pin}
                      onChangeText={(text) => setPin(text.replace(/\D/g, '').slice(0, 4))}
                      keyboardType="number-pad"
                      maxLength={4}
                      secureTextEntry
                    />
                    <Text className="text-muted text-xs mt-2 text-center">
                      Este PIN será usado para fazer login no sistema
                    </Text>
                  </View>

                  {/* Botão salvar */}
                  <TouchableOpacity
                    className="bg-primary rounded-xl py-4 items-center mb-4 active:opacity-80"
                    onPress={handleSave}
                  >
                    <Text className="text-background font-semibold text-lg">
                      {editingUser ? 'Salvar Alterações' : 'Criar Usuário'}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </ScreenContainer>
    </>
  );
}
