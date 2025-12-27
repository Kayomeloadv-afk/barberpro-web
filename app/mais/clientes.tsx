import { useState, useMemo } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, Modal, Alert, Image, KeyboardAvoidingView, Platform, ScrollView, Linking, ActionSheetIOS } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { Client } from "@/types";
import { pickImage, showImagePickerOptions, type ImageSource } from "@/lib/image-upload";
import { exportClientsHTML, exportClientsCSV } from "@/lib/export";

export default function ClientesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const handlePickPhoto = () => {
    showImagePickerOptions(async (source: ImageSource) => {
      const uri = await pickImage(source);
      if (uri) {
        setPhotoUrl(uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });
  };

  const handleFetchInstagramPhoto = async () => {
    if (!instagramHandle.trim()) {
      Alert.alert('Erro', 'Digite o @ do Instagram primeiro');
      return;
    }
    // Abrir perfil do Instagram para o usuário copiar a foto manualmente
    const handle = instagramHandle.replace('@', '').trim();
    const url = `https://instagram.com/${handle}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
      Alert.alert(
        'Dica',
        'Abra o perfil do Instagram, salve a foto de perfil e depois use "Adicionar Foto" para selecionar da galeria.'
      );
    } else {
      Alert.alert('Erro', 'Não foi possível abrir o Instagram');
    }
  };

  const [isExporting, setIsExporting] = useState(false);

  // Ordenar clientes alfabeticamente e filtrar
  const filteredClients = useMemo(() => {
    let clients = [...state.clients].sort((a, b) => 
      a.name.localeCompare(b.name, 'pt-BR')
    );
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      clients = clients.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.phone.toLowerCase().includes(query)
      );
    }
    
    return clients;
  }, [state.clients, searchQuery]);

  // Função de exportar clientes
  const handleExportClients = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancelar', 'Exportar como HTML/PDF', 'Exportar como CSV/Excel'],
          cancelButtonIndex: 0,
          title: 'Exportar Lista de Clientes',
        },
        async (buttonIndex) => {
          if (buttonIndex === 1) {
            await exportAsHTML();
          } else if (buttonIndex === 2) {
            await exportAsCSV();
          }
        }
      );
    } else {
      Alert.alert(
        'Exportar Lista de Clientes',
        'Escolha o formato de exportação:',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'HTML/PDF', onPress: exportAsHTML },
          { text: 'CSV/Excel', onPress: exportAsCSV },
        ]
      );
    }
  };

  const exportAsHTML = async () => {
    setIsExporting(true);
    try {
      const success = await exportClientsHTML(
        state.clients,
        state.appointments,
        state.settings.barbershopName
      );
      if (success) {
        Alert.alert('Sucesso', 'Lista de clientes exportada em HTML!');
      } else {
        Alert.alert('Erro', 'Não foi possível exportar a lista.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Ocorreu um erro ao exportar.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportAsCSV = async () => {
    setIsExporting(true);
    try {
      const success = await exportClientsCSV(state.clients, state.appointments);
      if (success) {
        Alert.alert('Sucesso', 'Lista de clientes exportada em CSV!');
      } else {
        Alert.alert('Erro', 'Não foi possível exportar a lista.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Ocorreu um erro ao exportar.');
    } finally {
      setIsExporting(false);
    }
  };

  const openNewClientModal = () => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setInstagramHandle('');
    setPhotoUrl('');
    setShowModal(true);
  };

  const openEditClientModal = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setPhone(client.phone);
    setEmail(client.email || '');
    setNotes(client.notes || '');
    setInstagramHandle(client.instagramHandle || '');
    setPhotoUrl(client.photoUrl || '');
    setShowModal(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome do cliente');
      return;
    }

    if (editingClient) {
      dispatch({
        type: 'UPDATE_CLIENT',
        payload: {
          ...editingClient,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          notes: notes.trim() || undefined,
          instagramHandle: instagramHandle.trim() || undefined,
          photoUrl: photoUrl || undefined,
        },
      });
    } else {
      const newClient: Client = {
        id: generateId(),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        notes: notes.trim() || undefined,
        instagramHandle: instagramHandle.trim() || undefined,
        photoUrl: photoUrl || undefined,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_CLIENT', payload: newClient });
    }

    setShowModal(false);
  };

  const handleDelete = (client: Client) => {
    Alert.alert('Excluir Cliente', `Deseja excluir "${client.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_CLIENT', payload: client.id }),
      },
    ]);
  };

  const getClientAppointmentsCount = (clientId: string) => {
    return state.appointments.filter((a) => a.clientId === clientId).length;
  };

  const renderClientItem = ({ item }: { item: Client }) => {
    const appointmentsCount = getClientAppointmentsCount(item.id);

    return (
      <TouchableOpacity
        className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
        onPress={() => router.push(`/mais/cliente/${item.id}` as any)}
        onLongPress={() => openEditClientModal(item)}
      >
        <View className="flex-row items-center">
          <View
            className="w-12 h-12 rounded-full items-center justify-center mr-4"
            style={{ backgroundColor: colors.primary + '20' }}
          >
            <Text className="text-primary text-lg font-bold">
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="text-foreground font-semibold text-base">{item.name}</Text>
            {item.phone && <Text className="text-muted text-sm">{item.phone}</Text>}
            <Text className="text-muted text-xs">
              {appointmentsCount} agendamento{appointmentsCount !== 1 ? 's' : ''}
            </Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item)} className="p-2">
            <IconSymbol name="trash.fill" size={18} color={colors.error} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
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
          title: 'Clientes',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () => (
            <TouchableOpacity
              onPress={handleExportClients}
              disabled={isExporting}
              className="mr-4 active:opacity-70"
            >
              <IconSymbol
                name="square.and.arrow.up"
                size={22}
                color={isExporting ? colors.muted : colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']} className="px-4">
        {/* Search */}
        <View className="my-4">
          <TextInput
            className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
            placeholder="Buscar cliente..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Stats */}
        <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
          <Text className="text-muted text-sm">Total de Clientes</Text>
          <Text className="text-foreground text-2xl font-bold">{state.clients.length}</Text>
        </View>

        {/* Clients List */}
        {filteredClients.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="person.fill" size={48} color={colors.muted} />
            <Text className="text-muted text-center mt-4">
              {searchQuery ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
                onPress={openNewClientModal}
              >
                <Text className="text-background font-medium">Adicionar Cliente</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredClients}
            renderItem={renderClientItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}

        {/* FAB */}
        <TouchableOpacity
          className="absolute bottom-24 right-4 bg-primary w-14 h-14 rounded-full items-center justify-center shadow-lg active:opacity-80"
          onPress={openNewClientModal}
        >
          <IconSymbol name="plus" size={28} color={colors.background} />
        </TouchableOpacity>

        {/* Modal */}
        <Modal visible={showModal} animationType="slide" transparent>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 justify-end bg-black/50"
          >
            <View className="bg-background rounded-t-3xl p-6 max-h-[90%]">
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View className="flex-row justify-between items-center mb-6">
                <Text className="text-foreground text-xl font-bold">
                  {editingClient ? 'Editar Cliente' : 'Novo Cliente'}
                </Text>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                </TouchableOpacity>
              </View>

              {/* Foto do Cliente */}
              <View className="mb-4 items-center">
                {photoUrl ? (
                  <View className="items-center">
                    <Image
                      source={{ uri: photoUrl }}
                      className="w-24 h-24 rounded-full mb-3"
                    />
                    <TouchableOpacity
                      className="bg-primary/10 rounded-xl px-4 py-2 flex-row items-center"
                      onPress={handlePickPhoto}
                    >
                      <IconSymbol name="photo" size={16} color={colors.primary} />
                      <Text className="text-primary font-medium ml-2">Alterar Foto</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    className="items-center"
                    onPress={handlePickPhoto}
                  >
                    <View className="w-24 h-24 rounded-full bg-primary/10 items-center justify-center mb-2">
                      <IconSymbol name="person.fill" size={36} color={colors.primary} />
                    </View>
                    <Text className="text-primary font-medium">Adicionar Foto</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Nome *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Nome do cliente"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Telefone</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="(00) 00000-0000"
                  placeholderTextColor={colors.muted}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Email</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="email@exemplo.com"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Instagram</Text>
                <View className="flex-row gap-2">
                  <TextInput
                    className="flex-1 bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                    placeholder="@usuario"
                    placeholderTextColor={colors.muted}
                    value={instagramHandle}
                    onChangeText={setInstagramHandle}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    className="bg-primary/10 rounded-xl px-4 items-center justify-center"
                    onPress={handleFetchInstagramPhoto}
                  >
                    <IconSymbol name="link" size={20} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                <Text className="text-muted text-xs mt-1">Toque no ícone para abrir o perfil</Text>
              </View>

              <View className="mb-6">
                <Text className="text-foreground font-medium mb-2">Observações</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border min-h-[80px]"
                  placeholder="Observações sobre o cliente..."
                  placeholderTextColor={colors.muted}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <TouchableOpacity
                  className="bg-primary rounded-xl py-4 items-center active:opacity-80 mb-6"
                  onPress={handleSave}
                >
                  <Text className="text-background font-semibold text-lg">
                    {editingClient ? 'Salvar' : 'Adicionar'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </ScreenContainer>
    </>
  );
}
