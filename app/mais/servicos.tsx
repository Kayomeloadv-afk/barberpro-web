import { Text, View, TouchableOpacity, FlatList, TextInput, Alert, Modal, Switch, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useState } from "react";
import { router, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId, formatCurrency } from "@/lib/data-context";
import { Service } from "@/types";

export default function ServicosScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();

  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('30');
  const [isActive, setIsActive] = useState(true);

  const openNewServiceModal = () => {
    setEditingService(null);
    setName('');
    setPrice('');
    setDuration('30');
    setIsActive(true);
    setShowModal(true);
  };

  const openEditServiceModal = (service: Service) => {
    setEditingService(service);
    setName(service.name);
    setPrice(service.price.toString());
    setDuration(service.duration.toString());
    setIsActive(service.isActive);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome do serviço');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      Alert.alert('Erro', 'Digite um preço válido');
      return;
    }
    if (!duration || parseInt(duration) <= 0) {
      Alert.alert('Erro', 'Digite uma duração válida');
      return;
    }

    if (editingService) {
      dispatch({
        type: 'UPDATE_SERVICE',
        payload: {
          ...editingService,
          name: name.trim(),
          price: parseFloat(price),
          duration: parseInt(duration),
          isActive,
        },
      });
    } else {
      const newService: Service = {
        id: generateId(),
        name: name.trim(),
        price: parseFloat(price),
        duration: parseInt(duration),
        isActive,
      };
      dispatch({ type: 'ADD_SERVICE', payload: newService });
    }

    setShowModal(false);
  };

  const handleDelete = (service: Service) => {
    Alert.alert('Excluir Serviço', `Deseja excluir "${service.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_SERVICE', payload: service.id }),
      },
    ]);
  };

  const renderServiceItem = ({ item }: { item: Service }) => (
    <TouchableOpacity
      className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
      onPress={() => openEditServiceModal(item)}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="text-foreground font-semibold text-base">{item.name}</Text>
            {!item.isActive && (
              <View className="ml-2 bg-muted/20 px-2 py-0.5 rounded-full">
                <Text className="text-muted text-xs">Inativo</Text>
              </View>
            )}
          </View>
          <Text className="text-muted text-sm">{item.duration} minutos</Text>
        </View>
        <View className="flex-row items-center">
          <Text className="text-primary font-bold text-lg mr-3">
            {formatCurrency(item.price)}
          </Text>
          <TouchableOpacity
            onPress={() => handleDelete(item)}
            className="p-2"
          >
            <IconSymbol name="trash.fill" size={18} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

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
          title: 'Serviços',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']} className="px-4">
        {/* Header Stats */}
        <View className="flex-row gap-3 my-4">
          <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
            <Text className="text-muted text-sm">Total</Text>
            <Text className="text-foreground text-2xl font-bold">
              {state.services.length}
            </Text>
          </View>
          <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
            <Text className="text-muted text-sm">Ativos</Text>
            <Text className="text-success text-2xl font-bold">
              {state.services.filter((s) => s.isActive).length}
            </Text>
          </View>
        </View>

        {/* Services List */}
        {state.services.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="scissors" size={48} color={colors.muted} />
            <Text className="text-muted text-center mt-4">
              Nenhum serviço cadastrado
            </Text>
            <TouchableOpacity
              className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
              onPress={openNewServiceModal}
            >
              <Text className="text-background font-medium">Adicionar Serviço</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={state.services}
            renderItem={renderServiceItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}

        {/* FAB */}
        <TouchableOpacity
          className="absolute bottom-24 right-4 bg-primary w-14 h-14 rounded-full items-center justify-center shadow-lg active:opacity-80"
          onPress={openNewServiceModal}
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
                  {editingService ? 'Editar Serviço' : 'Novo Serviço'}
                </Text>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Nome *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Ex: Corte de cabelo"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Preço (R$) *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="0,00"
                  placeholderTextColor={colors.muted}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Duração (minutos) *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="30"
                  placeholderTextColor={colors.muted}
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                />
              </View>

              <View className="mb-6">
                <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-4 border border-border">
                  <Text className="text-foreground font-medium">Ativo</Text>
                  <Switch
                    value={isActive}
                    onValueChange={setIsActive}
                    trackColor={{ false: colors.muted, true: colors.primary }}
                    thumbColor={colors.background}
                  />
                </View>
              </View>

              <TouchableOpacity
                  className="bg-primary rounded-xl py-4 items-center active:opacity-80 mb-6"
                  onPress={handleSave}
                >
                  <Text className="text-background font-semibold text-lg">
                    {editingService ? 'Salvar' : 'Adicionar'}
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
