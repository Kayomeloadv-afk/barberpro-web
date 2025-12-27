import { Text, View, TouchableOpacity, FlatList, TextInput, Alert, Modal, Switch, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useState, useMemo } from "react";
import { router, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { Partner } from "@/types";

export default function SociosScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();

  const [showModal, setShowModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [name, setName] = useState('');
  const [sharePercentage, setSharePercentage] = useState('');
  const [isActive, setIsActive] = useState(true);

  const totalPercentage = useMemo(() => {
    return state.partners
      .filter((p) => p.isActive)
      .reduce((sum, p) => sum + p.sharePercentage, 0);
  }, [state.partners]);

  const openNewPartnerModal = () => {
    setEditingPartner(null);
    setName('');
    setSharePercentage('');
    setIsActive(true);
    setShowModal(true);
  };

  const openEditPartnerModal = (partner: Partner) => {
    setEditingPartner(partner);
    setName(partner.name);
    setSharePercentage(partner.sharePercentage.toString());
    setIsActive(partner.isActive);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome do sócio');
      return;
    }

    const percentage = parseFloat(sharePercentage);
    if (isNaN(percentage) || percentage <= 0 || percentage > 100) {
      Alert.alert('Erro', 'O percentual deve ser entre 0 e 100');
      return;
    }

    // Check if total would exceed 100%
    const currentTotal = state.partners
      .filter((p) => p.isActive && p.id !== editingPartner?.id)
      .reduce((sum, p) => sum + p.sharePercentage, 0);

    if (isActive && currentTotal + percentage > 100) {
      Alert.alert(
        'Erro',
        `O total de participação não pode exceder 100%. Disponível: ${(100 - currentTotal).toFixed(1)}%`
      );
      return;
    }

    if (editingPartner) {
      dispatch({
        type: 'UPDATE_PARTNER',
        payload: {
          ...editingPartner,
          name: name.trim(),
          sharePercentage: percentage,
          isActive,
        },
      });
    } else {
      const newPartner: Partner = {
        id: generateId(),
        name: name.trim(),
        sharePercentage: percentage,
        isActive,
      };
      dispatch({ type: 'ADD_PARTNER', payload: newPartner });
    }

    setShowModal(false);
  };

  const handleDelete = (partner: Partner) => {
    Alert.alert('Excluir Sócio', `Deseja excluir "${partner.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_PARTNER', payload: partner.id }),
      },
    ]);
  };

  const renderPartnerItem = ({ item }: { item: Partner }) => (
    <TouchableOpacity
      className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
      onPress={() => openEditPartnerModal(item)}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View
            className="w-12 h-12 rounded-full items-center justify-center mr-4"
            style={{ backgroundColor: colors.primary + '20' }}
          >
            <Text className="text-primary text-lg font-bold">
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="text-foreground font-semibold text-base">{item.name}</Text>
              {!item.isActive && (
                <View className="ml-2 bg-muted/20 px-2 py-0.5 rounded-full">
                  <Text className="text-muted text-xs">Inativo</Text>
                </View>
              )}
            </View>
            <Text className="text-muted text-sm">Participação nos lucros</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          <View className="bg-primary/10 px-3 py-1 rounded-full mr-3">
            <Text className="text-primary font-bold text-lg">{item.sharePercentage}%</Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item)} className="p-2">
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
          title: 'Sócios',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']} className="px-4">
        {/* Total Percentage Card */}
        <View
          className={`rounded-2xl p-4 border mb-4 mt-4 ${
            totalPercentage === 100
              ? 'bg-success/10 border-success/30'
              : totalPercentage > 100
              ? 'bg-error/10 border-error/30'
              : 'bg-warning/10 border-warning/30'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-muted text-sm">Total de Participação</Text>
              <Text
                className={`text-2xl font-bold ${
                  totalPercentage === 100
                    ? 'text-success'
                    : totalPercentage > 100
                    ? 'text-error'
                    : 'text-warning'
                }`}
              >
                {totalPercentage.toFixed(1)}%
              </Text>
            </View>
            {totalPercentage !== 100 && (
              <View
                className={`px-3 py-1 rounded-full ${
                  totalPercentage > 100 ? 'bg-error/20' : 'bg-warning/20'
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    totalPercentage > 100 ? 'text-error' : 'text-warning'
                  }`}
                >
                  {totalPercentage > 100
                    ? `Excede ${(totalPercentage - 100).toFixed(1)}%`
                    : `Falta ${(100 - totalPercentage).toFixed(1)}%`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Partners List */}
        {state.partners.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="person.2.fill" size={48} color={colors.muted} />
            <Text className="text-muted text-center mt-4">Nenhum sócio cadastrado</Text>
            <Text className="text-muted text-center text-sm mt-1">
              Cadastre os sócios para distribuição de lucros
            </Text>
            <TouchableOpacity
              className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
              onPress={openNewPartnerModal}
            >
              <Text className="text-background font-medium">Adicionar Sócio</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={state.partners}
            renderItem={renderPartnerItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}

        {/* FAB */}
        <TouchableOpacity
          className="absolute bottom-24 right-4 bg-primary w-14 h-14 rounded-full items-center justify-center shadow-lg active:opacity-80"
          onPress={openNewPartnerModal}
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
                  {editingPartner ? 'Editar Sócio' : 'Novo Sócio'}
                </Text>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">Nome *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Nome do sócio"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View className="mb-4">
                <Text className="text-foreground font-medium mb-2">
                  Participação nos Lucros (%) *
                </Text>
                <View className="flex-row items-center">
                  <TextInput
                    className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border flex-1 text-2xl font-bold text-center"
                    placeholder="50"
                    placeholderTextColor={colors.muted}
                    value={sharePercentage}
                    onChangeText={setSharePercentage}
                    keyboardType="decimal-pad"
                  />
                  <Text className="text-foreground text-2xl font-bold ml-2">%</Text>
                </View>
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
                    {editingPartner ? 'Salvar' : 'Adicionar'}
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
