import { useState, useCallback } from "react";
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
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { createTrackedLink, SOURCE_NAMES } from "@/lib/analytics";
import { BookingSource } from "@/types";

const SOURCES: BookingSource[] = [
  "whatsapp",
  "instagram",
  "facebook",
  "google",
  "social_media",
  "online_link",
  "referral",
  "other",
];

export default function NovoLinkScreen() {
  const colors = useColors();
  const router = useRouter();

  const [name, setName] = useState("");
  const [source, setSource] = useState<BookingSource>("whatsapp");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCreateLink = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert("Erro", "Digite um nome para o link.");
      return;
    }

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setSaving(true);

    try {
      // Gerar URL base para agendamento
      const baseUrl = "https://barberpro.app/agendar";
      
      const link = await createTrackedLink(
        name.trim(),
        source,
        baseUrl,
        {
          campaignId: utmCampaign.trim() || undefined,
        }
      );

      setGeneratedLink(link.fullUrl);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      Alert.alert("Erro", "Não foi possível criar o link.");
    } finally {
      setSaving(false);
    }
  }, [name, source, utmCampaign, utmMedium]);

  const handleCopyLink = useCallback(async () => {
    if (!generatedLink) return;

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    await Clipboard.setStringAsync(generatedLink);
    Alert.alert("Copiado!", "Link copiado para a área de transferência.");
  }, [generatedLink]);

  const handleShareLink = useCallback(async () => {
    if (!generatedLink) return;

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      // On mobile, we'd share the link
      // For now, just copy it
      await Clipboard.setStringAsync(generatedLink);
      Alert.alert("Link pronto!", "Link copiado. Compartilhe onde preferir.");
    } else {
      await Clipboard.setStringAsync(generatedLink);
      Alert.alert("Copiado!", "Link copiado para a área de transferência.");
    }
  }, [generatedLink]);

  const handleCreateAnother = useCallback(() => {
    setName("");
    setUtmCampaign("");
    setUtmMedium("");
    setGeneratedLink(null);
  }, []);

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Criar Link",
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {!generatedLink ? (
          <>
            {/* Name Input */}
            <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground, marginBottom: 8 }}>
              Nome do Link
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Promoção de Verão"
              placeholderTextColor={colors.muted}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 12,
                fontSize: 16,
                color: colors.foreground,
                marginBottom: 20,
              }}
            />

            {/* Source Selection */}
            <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground, marginBottom: 8 }}>
              Fonte de Tráfego
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
              {SOURCES.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => {
                    if (Platform.OS !== "web") {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                    setSource(s);
                  }}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: source === s ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor: source === s ? colors.primary : colors.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: source === s ? colors.background : colors.foreground,
                    }}
                  >
                    {SOURCE_NAMES[s]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* UTM Parameters */}
            <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground, marginBottom: 8 }}>
              Campanha (opcional)
            </Text>
            <TextInput
              value={utmCampaign}
              onChangeText={setUtmCampaign}
              placeholder="Ex: black-friday-2024"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 12,
                fontSize: 16,
                color: colors.foreground,
                marginBottom: 16,
              }}
            />

            <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground, marginBottom: 8 }}>
              Mídia (opcional)
            </Text>
            <TextInput
              value={utmMedium}
              onChangeText={setUtmMedium}
              placeholder="Ex: stories, feed, bio"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 12,
                fontSize: 16,
                color: colors.foreground,
                marginBottom: 24,
              }}
            />

            {/* Info Box */}
            <View
              style={{
                backgroundColor: colors.primary + "15",
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                <IconSymbol name="info.circle.fill" size={20} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 14, fontWeight: "600", color: colors.primary }}>
                  Como funciona
                </Text>
              </View>
              <Text style={{ fontSize: 13, color: colors.foreground, lineHeight: 20 }}>
                Links rastreáveis permitem identificar de onde vêm seus clientes. 
                Compartilhe links diferentes em cada canal (WhatsApp, Instagram, etc.) 
                para descobrir qual traz mais agendamentos.
              </Text>
            </View>

            {/* Create Button */}
            <TouchableOpacity
              onPress={handleCreateLink}
              disabled={saving || !name.trim()}
              style={{
                backgroundColor: name.trim() ? colors.primary : colors.muted,
                borderRadius: 12,
                padding: 16,
                alignItems: "center",
                opacity: saving ? 0.7 : 1,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: colors.background }}>
                {saving ? "Criando..." : "Criar Link"}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* Success State */}
            <View style={{ alignItems: "center", marginTop: 32, marginBottom: 32 }}>
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: colors.success + "20",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <IconSymbol name="checkmark.circle.fill" size={48} color={colors.success} />
              </View>
              <Text style={{ fontSize: 20, fontWeight: "600", color: colors.foreground, marginBottom: 8 }}>
                Link Criado!
              </Text>
              <Text style={{ fontSize: 14, color: colors.muted, textAlign: "center" }}>
                Seu link rastreável está pronto para ser compartilhado.
              </Text>
            </View>

            {/* Link Display */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 8 }}>
                SEU LINK
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.primary,
                  fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
                }}
                numberOfLines={2}
              >
                {generatedLink}
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={{ gap: 12 }}>
              <TouchableOpacity
                onPress={handleCopyLink}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primary,
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <IconSymbol name="doc.on.doc" size={20} color={colors.background} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: "600", color: colors.background }}>
                  Copiar Link
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleShareLink}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="square.and.arrow.up" size={20} color={colors.foreground} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: "600", color: colors.foreground }}>
                  Compartilhar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleCreateAnother}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 16,
                }}
              >
                <IconSymbol name="plus" size={20} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: "500", color: colors.primary }}>
                  Criar Outro Link
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
