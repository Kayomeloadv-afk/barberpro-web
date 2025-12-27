import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  createABTest,
  createDefaultVariant,
  VARIANT_TEMPLATES,
  VariantTemplate,
} from "@/lib/ab-testing";
import { ABVariant } from "@/types";

const COLORS = [
  "#0a7ea4",
  "#22C55E",
  "#EF4444",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#10B981",
];

export default function NovoABTestScreen() {
  const colors = useColors();
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [variants, setVariants] = useState<Partial<ABVariant>[]>([
    createDefaultVariant("Controle (A)", true),
    createDefaultVariant("Variante B", false),
  ]);
  const [saving, setSaving] = useState(false);

  const handleAddVariant = () => {
    if (variants.length >= 5) {
      Alert.alert("Limite atingido", "Máximo de 5 variantes por teste");
      return;
    }

    const letter = String.fromCharCode(65 + variants.length);
    setVariants([...variants, createDefaultVariant(`Variante ${letter}`)]);
  };

  const handleRemoveVariant = (index: number) => {
    if (variants.length <= 2) {
      Alert.alert("Mínimo de variantes", "Um teste precisa de pelo menos 2 variantes");
      return;
    }
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleUpdateVariant = (index: number, updates: Partial<ABVariant>) => {
    setVariants(
      variants.map((v, i) => (i === index ? { ...v, ...updates } : v))
    );
  };

  const handleApplyTemplate = (index: number, template: VariantTemplate) => {
    const templateData = VARIANT_TEMPLATES[template];
    handleUpdateVariant(index, templateData);

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Nome obrigatório", "Digite um nome para o teste");
      return;
    }

    setSaving(true);

    try {
      const test = await createABTest(name.trim(), description.trim() || undefined, variants);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      Alert.alert("Teste criado", "Seu teste A/B foi criado com sucesso!", [
        {
          text: "Ver Teste",
          onPress: () => router.replace(`/mais/ab-testing/${test.id}` as any),
        },
      ]);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível criar o teste");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Novo Teste A/B",
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
        {/* Informações Básicas */}
        <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
          <Text className="text-foreground font-semibold mb-4">
            Informações do Teste
          </Text>

          <View className="mb-4">
            <Text className="text-muted text-sm mb-2">Nome do teste</Text>
            <TextInput
              className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
              placeholder="Ex: Teste botão verde vs azul"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View>
            <Text className="text-muted text-sm mb-2">Descrição (opcional)</Text>
            <TextInput
              className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
              placeholder="Descreva o objetivo do teste"
              placeholderTextColor={colors.muted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />
          </View>
        </View>

        {/* Variantes */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-foreground font-semibold">Variantes</Text>
            <TouchableOpacity
              className="flex-row items-center px-3 py-1 rounded-full"
              style={{ backgroundColor: colors.primary + "20" }}
              onPress={handleAddVariant}
            >
              <IconSymbol name="plus" size={16} color={colors.primary} />
              <Text
                className="text-sm font-medium ml-1"
                style={{ color: colors.primary }}
              >
                Adicionar
              </Text>
            </TouchableOpacity>
          </View>

          {variants.map((variant, index) => (
            <View
              key={index}
              className="bg-surface rounded-2xl p-4 mb-3 border border-border"
            >
              {/* Header da Variante */}
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center">
                  <View
                    className="w-8 h-8 rounded-full items-center justify-center mr-2"
                    style={{ backgroundColor: variant.buttonColor }}
                  >
                    <Text className="text-white font-bold">
                      {String.fromCharCode(65 + index)}
                    </Text>
                  </View>
                  <Text className="text-foreground font-semibold">
                    {variant.name}
                  </Text>
                  {index === 0 && (
                    <View
                      className="ml-2 px-2 py-0.5 rounded"
                      style={{ backgroundColor: colors.primary + "20" }}
                    >
                      <Text
                        className="text-xs"
                        style={{ color: colors.primary }}
                      >
                        Controle
                      </Text>
                    </View>
                  )}
                </View>
                {index > 0 && (
                  <TouchableOpacity
                    onPress={() => handleRemoveVariant(index)}
                    className="p-2"
                  >
                    <IconSymbol name="xmark" size={20} color={colors.error} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Templates */}
              <View className="mb-4">
                <Text className="text-muted text-xs mb-2">Aplicar template:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2">
                    {(Object.keys(VARIANT_TEMPLATES) as VariantTemplate[]).map(
                      (template) => (
                        <TouchableOpacity
                          key={template}
                          className="px-3 py-1.5 rounded-full border border-border"
                          onPress={() => handleApplyTemplate(index, template)}
                        >
                          <Text className="text-foreground text-xs">
                            {VARIANT_TEMPLATES[template].name}
                          </Text>
                        </TouchableOpacity>
                      )
                    )}
                  </View>
                </ScrollView>
              </View>

              {/* Texto do Título */}
              <View className="mb-3">
                <Text className="text-muted text-xs mb-1">Título</Text>
                <TextInput
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground text-sm"
                  value={variant.headlineText}
                  onChangeText={(text) =>
                    handleUpdateVariant(index, { headlineText: text })
                  }
                  placeholder="Título principal"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Subtítulo */}
              <View className="mb-3">
                <Text className="text-muted text-xs mb-1">Subtítulo</Text>
                <TextInput
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground text-sm"
                  value={variant.subheadlineText}
                  onChangeText={(text) =>
                    handleUpdateVariant(index, { subheadlineText: text })
                  }
                  placeholder="Texto de apoio"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Texto do Botão */}
              <View className="mb-3">
                <Text className="text-muted text-xs mb-1">Texto do botão</Text>
                <TextInput
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground text-sm"
                  value={variant.buttonText}
                  onChangeText={(text) =>
                    handleUpdateVariant(index, { buttonText: text })
                  }
                  placeholder="Ex: Agendar Agora"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Cor do Botão */}
              <View>
                <Text className="text-muted text-xs mb-2">Cor do botão</Text>
                <View className="flex-row flex-wrap gap-2">
                  {COLORS.map((color) => (
                    <TouchableOpacity
                      key={color}
                      className="w-8 h-8 rounded-full items-center justify-center"
                      style={{
                        backgroundColor: color,
                        borderWidth: variant.buttonColor === color ? 3 : 0,
                        borderColor: colors.foreground,
                      }}
                      onPress={() =>
                        handleUpdateVariant(index, { buttonColor: color })
                      }
                    >
                      {variant.buttonColor === color && (
                        <IconSymbol name="checkmark" size={16} color="#fff" />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Preview */}
              <View className="mt-4 pt-4 border-t border-border">
                <Text className="text-muted text-xs mb-2">Preview:</Text>
                <View className="bg-background rounded-xl p-4 items-center">
                  <Text className="text-foreground font-bold text-lg text-center">
                    {variant.headlineText}
                  </Text>
                  <Text className="text-muted text-sm text-center mt-1">
                    {variant.subheadlineText}
                  </Text>
                  <TouchableOpacity
                    className="mt-3 px-6 py-3 rounded-full"
                    style={{ backgroundColor: variant.buttonColor }}
                  >
                    <Text className="text-white font-semibold">
                      {variant.buttonText}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Botão Salvar */}
        <TouchableOpacity
          className="py-4 rounded-2xl items-center mb-8"
          style={{
            backgroundColor: saving ? colors.muted : colors.primary,
          }}
          onPress={handleSave}
          disabled={saving}
        >
          <Text className="text-background font-semibold text-lg">
            {saving ? "Criando..." : "Criar Teste A/B"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
}
