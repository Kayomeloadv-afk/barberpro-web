import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert } from "react-native";
import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useThemeContext } from "@/lib/theme-provider";
import { CustomColors } from "@/types";

// Paletas de cores predefinidas
const COLOR_PRESETS = [
  {
    name: 'Clássico',
    colors: {
      primary: '#0a7ea4',
      accent: '#6366F1',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Elegante',
    colors: {
      primary: '#1E293B',
      accent: '#64748B',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
    },
  },
  {
    name: 'Vintage',
    colors: {
      primary: '#78350F',
      accent: '#92400E',
      success: '#166534',
      warning: '#B45309',
      error: '#991B1B',
    },
  },
  {
    name: 'Moderno',
    colors: {
      primary: '#7C3AED',
      accent: '#8B5CF6',
      success: '#10B981',
      warning: '#FBBF24',
      error: '#F43F5E',
    },
  },
  {
    name: 'Azul',
    colors: {
      primary: '#2563EB',
      accent: '#3B82F6',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Verde',
    colors: {
      primary: '#059669',
      accent: '#10B981',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  {
    name: 'Vermelho',
    colors: {
      primary: '#DC2626',
      accent: '#EF4444',
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#B91C1C',
    },
  },
  {
    name: 'Dourado',
    colors: {
      primary: '#B45309',
      accent: '#D97706',
      success: '#22C55E',
      warning: '#FBBF24',
      error: '#EF4444',
    },
  },
];

const COLOR_LABELS: Record<keyof CustomColors, { label: string; description: string }> = {
  primary: { label: 'Cor Principal', description: 'Botões, links e destaques' },
  accent: { label: 'Cor de Acento', description: 'Elementos secundários' },
  success: { label: 'Cor de Sucesso', description: 'Confirmações e receitas' },
  warning: { label: 'Cor de Aviso', description: 'Alertas e pendências' },
  error: { label: 'Cor de Erro', description: 'Erros e despesas' },
};

export default function CoresScreen() {
  const colors = useColors();
  const router = useRouter();
  const { customColors: savedColors, setCustomColors } = useThemeContext();

  const [localColors, setLocalColors] = useState<CustomColors>({
    primary: savedColors?.primary || '#0a7ea4',
    accent: savedColors?.accent || '#6366F1',
    success: savedColors?.success || '#22C55E',
    warning: savedColors?.warning || '#F59E0B',
    error: savedColors?.error || '#EF4444',
  });

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [editingColor, setEditingColor] = useState<keyof CustomColors | null>(null);
  const [tempColorValue, setTempColorValue] = useState('');

  const handlePresetSelect = (preset: typeof COLOR_PRESETS[0]) => {
    setLocalColors(preset.colors);
    setSelectedPreset(preset.name);
    // Aplicar imediatamente
    setCustomColors(preset.colors);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleColorEdit = (colorKey: keyof CustomColors) => {
    setEditingColor(colorKey);
    setTempColorValue(localColors[colorKey] || '');
  };

  const handleColorSave = () => {
    if (!editingColor) return;
    
    // Validar formato de cor hex
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexRegex.test(tempColorValue)) {
      Alert.alert('Erro', 'Digite uma cor válida no formato #RRGGBB');
      return;
    }

    const newColors = {
      ...localColors,
      [editingColor]: tempColorValue.toUpperCase(),
    };
    setLocalColors(newColors);
    setEditingColor(null);
    setSelectedPreset(null);
    // Aplicar imediatamente
    setCustomColors(newColors);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSave = () => {
    setCustomColors(localColors);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Sucesso',
      'Cores personalizadas aplicadas!',
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Restaurar Cores Padrão',
      'Deseja restaurar as cores para o padrão do sistema?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: () => {
            const defaultColors = {
              primary: '#0a7ea4',
              accent: '#6366F1',
              success: '#22C55E',
              warning: '#F59E0B',
              error: '#EF4444',
            };
            setLocalColors(defaultColors);
            setSelectedPreset('Clássico');
            setCustomColors(null); // Remove cores personalizadas
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
          title: 'Personalizar Cores',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView 
          className="flex-1 px-4" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Preview */}
          <View className="mt-4 mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Pré-visualização</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row gap-3 mb-4">
                <View 
                  className="flex-1 h-12 rounded-xl items-center justify-center"
                  style={{ backgroundColor: localColors.primary }}
                >
                  <Text className="text-white font-semibold">Principal</Text>
                </View>
                <View 
                  className="flex-1 h-12 rounded-xl items-center justify-center"
                  style={{ backgroundColor: localColors.accent }}
                >
                  <Text className="text-white font-semibold">Acento</Text>
                </View>
              </View>
              <View className="flex-row gap-3">
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: localColors.success }}
                >
                  <Text className="text-white text-sm font-medium">Sucesso</Text>
                </View>
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: localColors.warning }}
                >
                  <Text className="text-white text-sm font-medium">Aviso</Text>
                </View>
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: localColors.error }}
                >
                  <Text className="text-white text-sm font-medium">Erro</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Paletas Predefinidas */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Paletas Predefinidas</Text>
            <Text className="text-muted text-sm mb-3">Toque em uma paleta para aplicar instantaneamente</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 16 }}
            >
              {COLOR_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.name}
                  className={`mr-3 rounded-xl p-3 border ${
                    selectedPreset === preset.name 
                      ? 'border-primary bg-primary/10' 
                      : 'border-border bg-surface'
                  }`}
                  onPress={() => handlePresetSelect(preset)}
                  style={selectedPreset === preset.name ? { borderColor: localColors.primary, backgroundColor: localColors.primary + '20' } : {}}
                >
                  <View className="flex-row gap-1 mb-2">
                    {Object.values(preset.colors).slice(0, 3).map((color, i) => (
                      <View
                        key={i}
                        className="w-6 h-6 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </View>
                  <Text className="text-foreground font-medium text-center">{preset.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Cores Individuais */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Cores Individuais</Text>
            <Text className="text-muted text-sm mb-3">Toque para editar cada cor manualmente</Text>
            <View className="bg-surface rounded-2xl border border-border overflow-hidden">
              {(Object.keys(COLOR_LABELS) as (keyof CustomColors)[]).map((colorKey, index) => (
                <TouchableOpacity
                  key={colorKey}
                  className={`flex-row items-center p-4 ${
                    index < Object.keys(COLOR_LABELS).length - 1 ? 'border-b border-border' : ''
                  }`}
                  onPress={() => handleColorEdit(colorKey)}
                >
                  <View
                    className="w-12 h-12 rounded-xl mr-4"
                    style={{ backgroundColor: localColors[colorKey] }}
                  />
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">
                      {COLOR_LABELS[colorKey].label}
                    </Text>
                    <Text className="text-muted text-sm">
                      {COLOR_LABELS[colorKey].description}
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    <Text className="text-muted text-sm mr-2">
                      {localColors[colorKey]}
                    </Text>
                    <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Modal de Edição de Cor */}
          {editingColor && (
            <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Editar {COLOR_LABELS[editingColor].label}
              </Text>
              <View className="flex-row items-center gap-3 mb-4">
                <View
                  className="w-16 h-16 rounded-xl"
                  style={{ backgroundColor: tempColorValue || '#CCCCCC' }}
                />
                <TextInput
                  className="flex-1 bg-background rounded-xl px-4 py-3 text-foreground border border-border font-mono"
                  value={tempColorValue}
                  onChangeText={setTempColorValue}
                  placeholder="#RRGGBB"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                  maxLength={7}
                />
              </View>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 bg-border rounded-xl py-3 items-center active:opacity-80"
                  onPress={() => setEditingColor(null)}
                >
                  <Text className="text-foreground font-medium">Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 rounded-xl py-3 items-center active:opacity-80"
                  style={{ backgroundColor: localColors.primary }}
                  onPress={handleColorSave}
                >
                  <Text className="text-white font-medium">Aplicar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Botões de Ação */}
          <View className="gap-3 mb-8">
            <TouchableOpacity
              className="rounded-xl py-4 items-center active:opacity-80"
              style={{ backgroundColor: localColors.primary }}
              onPress={handleSave}
            >
              <Text className="text-white font-semibold text-lg">Salvar e Voltar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              className="bg-surface rounded-xl py-4 items-center border border-border active:opacity-80"
              onPress={handleReset}
            >
              <Text className="text-foreground font-medium">Restaurar Padrão</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
