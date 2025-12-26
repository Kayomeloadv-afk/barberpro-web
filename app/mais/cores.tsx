import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert } from "react-native";
import { useState, useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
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
  const { state, dispatch } = useData();

  const [customColors, setCustomColors] = useState<CustomColors>({
    primary: state.settings.customColors?.primary || '#0a7ea4',
    accent: state.settings.customColors?.accent || '#6366F1',
    success: state.settings.customColors?.success || '#22C55E',
    warning: state.settings.customColors?.warning || '#F59E0B',
    error: state.settings.customColors?.error || '#EF4444',
  });

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [editingColor, setEditingColor] = useState<keyof CustomColors | null>(null);
  const [tempColorValue, setTempColorValue] = useState('');

  const handlePresetSelect = (preset: typeof COLOR_PRESETS[0]) => {
    setCustomColors(preset.colors);
    setSelectedPreset(preset.name);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleColorEdit = (colorKey: keyof CustomColors) => {
    setEditingColor(colorKey);
    setTempColorValue(customColors[colorKey] || '');
  };

  const handleColorSave = () => {
    if (!editingColor) return;
    
    // Validar formato de cor hex
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexRegex.test(tempColorValue)) {
      Alert.alert('Erro', 'Digite uma cor válida no formato #RRGGBB');
      return;
    }

    setCustomColors(prev => ({
      ...prev,
      [editingColor]: tempColorValue.toUpperCase(),
    }));
    setEditingColor(null);
    setSelectedPreset(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSave = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        ...state.settings,
        customColors,
      },
    });
    
    Alert.alert(
      'Sucesso',
      'Cores personalizadas salvas! As alterações serão aplicadas na próxima vez que você abrir o app.',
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
            setCustomColors({
              primary: '#0a7ea4',
              accent: '#6366F1',
              success: '#22C55E',
              warning: '#F59E0B',
              error: '#EF4444',
            });
            setSelectedPreset('Clássico');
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
                  style={{ backgroundColor: customColors.primary }}
                >
                  <Text className="text-white font-semibold">Principal</Text>
                </View>
                <View 
                  className="flex-1 h-12 rounded-xl items-center justify-center"
                  style={{ backgroundColor: customColors.accent }}
                >
                  <Text className="text-white font-semibold">Acento</Text>
                </View>
              </View>
              <View className="flex-row gap-3">
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: customColors.success }}
                >
                  <Text className="text-white text-sm font-medium">Sucesso</Text>
                </View>
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: customColors.warning }}
                >
                  <Text className="text-white text-sm font-medium">Aviso</Text>
                </View>
                <View 
                  className="flex-1 h-10 rounded-lg items-center justify-center"
                  style={{ backgroundColor: customColors.error }}
                >
                  <Text className="text-white text-sm font-medium">Erro</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Paletas Predefinidas */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Paletas Predefinidas</Text>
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
                    style={{ backgroundColor: customColors[colorKey] }}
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
                      {customColors[colorKey]}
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
                  className="flex-1 bg-primary rounded-xl py-3 items-center active:opacity-80"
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
              className="bg-primary rounded-xl py-4 items-center active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-white font-semibold text-lg">Salvar Cores</Text>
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
