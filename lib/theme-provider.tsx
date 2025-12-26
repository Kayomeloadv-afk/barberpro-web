import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, View, useColorScheme as useSystemColorScheme } from "react-native";
import { colorScheme as nativewindColorScheme, vars } from "nativewind";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { SchemeColors, type ColorScheme } from "@/constants/theme";
import { CustomColors } from "@/types";

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = '@barberpro_theme_mode';
const CUSTOM_COLORS_KEY = '@barberpro_custom_colors';

type ThemeContextValue = {
  colorScheme: ColorScheme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  customColors: CustomColors | null;
  setCustomColors: (colors: CustomColors | null) => void;
  getColor: (colorName: string) => string;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme() ?? "light";
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [customColors, setCustomColorsState] = useState<CustomColors | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Calcula o colorScheme baseado no themeMode
  const colorScheme: ColorScheme = useMemo(() => {
    if (themeMode === 'system') {
      return systemScheme;
    }
    return themeMode;
  }, [themeMode, systemScheme]);

  // Função para obter cor (personalizada ou padrão)
  const getColor = useCallback((colorName: string): string => {
    if (customColors && colorName in customColors) {
      return customColors[colorName as keyof CustomColors] || SchemeColors[colorScheme][colorName as keyof typeof SchemeColors.light] || '#000000';
    }
    return SchemeColors[colorScheme][colorName as keyof typeof SchemeColors.light] || '#000000';
  }, [customColors, colorScheme]);

  const applyScheme = useCallback((scheme: ColorScheme, colors: CustomColors | null) => {
    nativewindColorScheme.set(scheme);
    Appearance.setColorScheme?.(scheme);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.theme = scheme;
      root.classList.toggle("dark", scheme === "dark");
      const palette = SchemeColors[scheme];
      
      // Aplicar cores do tema base
      Object.entries(palette).forEach(([token, value]) => {
        root.style.setProperty(`--color-${token}`, value);
      });
      
      // Sobrescrever com cores personalizadas se existirem
      if (colors) {
        if (colors.primary) root.style.setProperty('--color-primary', colors.primary);
        if (colors.accent) root.style.setProperty('--color-accent', colors.accent);
        if (colors.success) root.style.setProperty('--color-success', colors.success);
        if (colors.warning) root.style.setProperty('--color-warning', colors.warning);
        if (colors.error) root.style.setProperty('--color-error', colors.error);
      }
    }
  }, []);

  // Carrega preferências salvas
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(THEME_STORAGE_KEY),
      AsyncStorage.getItem(CUSTOM_COLORS_KEY),
    ]).then(([savedMode, savedColors]) => {
      if (savedMode && ['light', 'dark', 'system'].includes(savedMode)) {
        setThemeModeState(savedMode as ThemeMode);
      }
      if (savedColors) {
        try {
          const parsed = JSON.parse(savedColors);
          setCustomColorsState(parsed);
        } catch (e) {
          // Ignorar erro de parse
        }
      }
      setIsLoaded(true);
    }).catch(() => {
      setIsLoaded(true);
    });
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(console.error);
  }, []);

  const setCustomColors = useCallback((colors: CustomColors | null) => {
    setCustomColorsState(colors);
    if (colors) {
      AsyncStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(colors)).catch(console.error);
    } else {
      AsyncStorage.removeItem(CUSTOM_COLORS_KEY).catch(console.error);
    }
    // Reaplicar esquema com novas cores
    applyScheme(colorScheme, colors);
  }, [colorScheme, applyScheme]);

  useEffect(() => {
    if (isLoaded) {
      applyScheme(colorScheme, customColors);
    }
  }, [applyScheme, colorScheme, customColors, isLoaded]);

  const themeVariables = useMemo(() => {
    const baseColors = SchemeColors[colorScheme];
    return vars({
      "color-primary": customColors?.primary || baseColors.primary,
      "color-background": baseColors.background,
      "color-surface": baseColors.surface,
      "color-foreground": baseColors.foreground,
      "color-muted": baseColors.muted,
      "color-border": baseColors.border,
      "color-success": customColors?.success || baseColors.success,
      "color-warning": customColors?.warning || baseColors.warning,
      "color-error": customColors?.error || baseColors.error,
      "color-accent": customColors?.accent || (baseColors as any).accent || baseColors.primary,
    });
  }, [colorScheme, customColors]);

  const value = useMemo(
    () => ({
      colorScheme,
      themeMode,
      setThemeMode,
      customColors,
      setCustomColors,
      getColor,
    }),
    [colorScheme, themeMode, setThemeMode, customColors, setCustomColors, getColor],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, themeVariables]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeContext must be used within ThemeProvider");
  }
  return ctx;
}
