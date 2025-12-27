// Load environment variables with proper priority (system > .env)
import "./scripts/load-env.js";
import type { ExpoConfig } from "expo/config";

// =============================================================================
// CONFIGURAÇÕES DE PRODUÇÃO - BarberPro
// =============================================================================
// IMPORTANTE: Para publicação nas lojas, defina um package definitivo.
// O package NÃO deve mudar entre versões, senão perde o canal de atualização.
// 
// Opções de package sugeridas:
// - br.com.barberpro.app (recomendado para Brasil)
// - com.barberpro.gestao
// - app.barberpro.manager
// =============================================================================

// Package definitivo para produção (altere conforme sua preferência)
const PRODUCTION_PACKAGE = "br.com.barberpro.app";

// Use o package de produção ou o de desenvolvimento
const USE_PRODUCTION_PACKAGE = false; // Altere para true quando for publicar

const bundleId = USE_PRODUCTION_PACKAGE 
  ? PRODUCTION_PACKAGE 
  : "space.manus.barbershop.app.t20251224164825";

// Deep link scheme
const scheme = USE_PRODUCTION_PACKAGE ? "barberpro" : `manus${bundleId.split(".").pop()?.replace(/^t/, "") ?? ""}`;

const env = {
  // App branding
  appName: "BarberPro",
  appSlug: "barbershop-app",
  // S3 URL of the app logo
  logoUrl: "https://files.manuscdn.com/user_upload_by_module/session_file/310419663028669550/QDYtLNfogOFUjDtD.png",
  scheme: scheme,
  iosBundleId: bundleId,
  androidPackage: bundleId,
};

const config: ExpoConfig = {
  name: env.appName,
  slug: env.appSlug,
  // ==========================================================================
  // VERSÃO DO APP
  // - version: Versão visível ao usuário (ex: 1.0.0, 1.1.0, 2.0.0)
  // - android.versionCode: DEVE ser incrementado a cada build para Google Play
  // ==========================================================================
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: env.scheme,
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  
  ios: {
    supportsTablet: true,
    bundleIdentifier: env.iosBundleId,
    infoPlist: {
      // Justificativas de permissões para App Store
      NSCameraUsageDescription: "O BarberPro usa a câmera para tirar fotos de cortes e adicionar ao portfólio da barbearia.",
      NSPhotoLibraryUsageDescription: "O BarberPro acessa suas fotos para adicionar imagens de cortes ao portfólio.",
      NSFaceIDUsageDescription: "O BarberPro usa Face ID para login seguro no aplicativo.",
    },
  },
  
  android: {
    adaptiveIcon: {
      backgroundColor: "#1E3A5F",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    package: env.androidPackage,
    // ==========================================================================
    // VERSÃO CODE - IMPORTANTE PARA GOOGLE PLAY
    // Deve ser incrementado a cada nova versão publicada
    // ==========================================================================
    versionCode: 1,
    // ==========================================================================
    // PERMISSÕES ANDROID
    // Apenas as permissões realmente necessárias para o funcionamento do app
    // ==========================================================================
    permissions: [
      "POST_NOTIFICATIONS",      // Notificações push de lembretes
      "CAMERA",                  // Fotos de cortes para portfólio
      "READ_MEDIA_IMAGES",       // Acesso à galeria (Android 13+)
      "USE_BIOMETRIC",           // Login com biometria
      "VIBRATE",                 // Feedback háptico
    ],
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          {
            scheme: env.scheme,
            host: "*",
          },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  
  plugins: [
    "expo-router",
    [
      "expo-camera",
      {
        cameraPermission: "O BarberPro usa a câmera para tirar fotos de cortes e adicionar ao portfólio.",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "O BarberPro acessa suas fotos para adicionar imagens de cortes ao portfólio.",
      },
    ],
    [
      "expo-local-authentication",
      {
        faceIDPermission: "O BarberPro usa Face ID para login seguro no aplicativo.",
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: "#1E3A5F",
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 200,
        resizeMode: "contain",
        backgroundColor: "#ffffff",
        dark: {
          backgroundColor: "#1E3A5F",
        },
      },
    ],
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: ["armeabi-v7a", "arm64-v8a"],
          // Remover permissões legadas desnecessárias
          blockedPermissions: [
            "android.permission.READ_EXTERNAL_STORAGE",
            "android.permission.WRITE_EXTERNAL_STORAGE",
            "android.permission.SYSTEM_ALERT_WINDOW",
            "android.permission.RECORD_AUDIO",
            "android.permission.MODIFY_AUDIO_SETTINGS",
          ],
        },
        ios: {
          deploymentTarget: "14.0",
        },
      },
    ],
  ],
  
  // ==========================================================================
  // CONFIGURAÇÕES EXTRAS
  // ==========================================================================
  extra: {
    // Informações para suporte e contato
    supportEmail: "suporte@barberpro.com.br",
    supportPhone: "+55 11 99999-9999",
    privacyPolicyUrl: "https://barberpro.com.br/privacidade",
    termsOfServiceUrl: "https://barberpro.com.br/termos",
    // EAS Build
    eas: {
      projectId: "your-eas-project-id", // Substitua pelo ID do projeto EAS
    },
  },
  
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
