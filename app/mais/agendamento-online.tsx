import { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";

// Simple QR Code component using SVG
function QRCodeDisplay({ value, size = 200 }: { value: string; size?: number }) {
  const colors = useColors();
  
  // Generate a simple visual representation
  // In production, you would use a proper QR code library
  const cells = useMemo(() => {
    const result: boolean[][] = [];
    const gridSize = 21;
    
    // Simple hash-based pattern (not a real QR code, just visual)
    for (let y = 0; y < gridSize; y++) {
      const row: boolean[] = [];
      for (let x = 0; x < gridSize; x++) {
        // Position patterns (corners)
        const isPositionPattern =
          (x < 7 && y < 7) || // Top-left
          (x >= gridSize - 7 && y < 7) || // Top-right
          (x < 7 && y >= gridSize - 7); // Bottom-left

        if (isPositionPattern) {
          // Create the finder pattern
          const inOuter =
            x === 0 || x === 6 || y === 0 || y === 6 ||
            x === gridSize - 7 || x === gridSize - 1 ||
            y === gridSize - 7 || y === gridSize - 1;
          const inInner =
            (x >= 2 && x <= 4 && y >= 2 && y <= 4) ||
            (x >= gridSize - 5 && x <= gridSize - 3 && y >= 2 && y <= 4) ||
            (x >= 2 && x <= 4 && y >= gridSize - 5 && y <= gridSize - 3);
          row.push(inOuter || inInner);
        } else {
          // Data area - use hash of value and position
          const hash = (value.charCodeAt((x + y) % value.length) + x * y) % 3;
          row.push(hash === 0);
        }
      }
      result.push(row);
    }
    return result;
  }, [value]);

  const cellSize = size / cells.length;

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: "#fff",
        padding: 10,
        borderRadius: 12,
      }}
    >
      <View style={{ flex: 1, flexDirection: "column" }}>
        {cells.map((row, y) => (
          <View key={y} style={{ flexDirection: "row", flex: 1 }}>
            {row.map((cell, x) => (
              <View
                key={x}
                style={{
                  flex: 1,
                  backgroundColor: cell ? "#000" : "#fff",
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

export default function AgendamentoOnlineScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, dispatch } = useData();

  const [isEnabled, setIsEnabled] = useState(true);
  const [copied, setCopied] = useState(false);

  // Generate booking URL using the deep links library
  const bookingUrl = useMemo(() => {
    // Gera um ID único para a barbearia baseado no nome
    const shopId = state.settings.barbershopName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .replace(/[^a-z0-9]+/g, '-') // Substitui caracteres especiais por hífen
      .replace(/^-+|-+$/g, ''); // Remove hífens do início e fim
    
    // URL base: usa o deep link do app para abrir diretamente no dispositivo
    // Quando o app estiver publicado, o link universal será configurado
    // Por enquanto, usa o scheme do app para deep linking
    const Constants = require('expo-constants').default;
    const scheme = Constants.expoConfig?.scheme || 'barberpro';
    
    // Para compartilhamento, usamos o link do Expo Go ou o deep link
    // Em produção com domínio próprio, substituir pela URL real
    return `${scheme}://agendar-online?shop=${shopId}`;
  }, [state.settings.barbershopName]);

  // Copy link to clipboard
  const handleCopyLink = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    await Clipboard.setStringAsync(bookingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    Alert.alert("Link Copiado!", "O link foi copiado para a área de transferência.");
  };

  // Share link
  const handleShareLink = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    try {
      await Share.share({
        message: `Agende seu horário na ${state.settings.barbershopName}!\n\n${bookingUrl}`,
        title: `Agendar na ${state.settings.barbershopName}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  // Share via WhatsApp
  const handleShareWhatsApp = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const shareMessage = `💈 *Agende seu horário na ${state.settings.barbershopName}!*

📅 Clique no link abaixo para escolher o melhor horário:
${bookingUrl}

Esperamos você! ✂️`;
    
    const message = encodeURIComponent(shareMessage);
    const whatsappUrl = `https://wa.me/?text=${message}`;

    if (Platform.OS === "web") {
      window.open(whatsappUrl, "_blank");
    } else {
      const { Linking } = require("react-native");
      Linking.openURL(whatsappUrl);
    }
  };

  // Preview booking page
  const handlePreview = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.push("/agendar-online" as any);
  };

  // Statistics
  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    const onlineBookings = state.appointments.filter((apt) => {
      const aptDate = new Date(apt.date);
      return (
        aptDate.getMonth() === thisMonth &&
        aptDate.getFullYear() === thisYear &&
        apt.notes?.includes("Agendamento online")
      );
    });

    return {
      totalThisMonth: onlineBookings.length,
      pending: state.appointments.filter((a) => a.status === "scheduled").length,
    };
  }, [state.appointments]);

  return (
    <ScreenContainer className="px-4 pt-4">
      {/* Header */}
      <View className="flex-row items-center mb-6">
        <TouchableOpacity
          className="w-10 h-10 items-center justify-center rounded-full mr-3"
          style={{ backgroundColor: colors.surface }}
          onPress={() => router.back()}
        >
          <IconSymbol name="chevron.left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-foreground font-bold text-xl">
            Agendamento Online
          </Text>
          <Text className="text-muted text-sm">
            Compartilhe o link com seus clientes
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Enable/Disable Toggle */}
        <View className="bg-surface rounded-xl p-4 border border-border mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <Text className="text-foreground font-semibold text-lg">
                Agendamento Online
              </Text>
              <Text className="text-muted text-sm">
                Permitir que clientes agendem online
              </Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={setIsEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {isEnabled && (
          <>
            {/* QR Code */}
            <View className="bg-surface rounded-xl p-6 border border-border mb-4 items-center">
              <Text className="text-foreground font-semibold text-lg mb-4">
                QR Code para Agendamento
              </Text>
              <QRCodeDisplay value={bookingUrl} size={200} />
              <Text className="text-muted text-sm mt-4 text-center">
                Escaneie o código para acessar a página de agendamento
              </Text>
            </View>

            {/* Link */}
            <View className="bg-surface rounded-xl p-4 border border-border mb-4">
              <Text className="text-muted text-sm mb-2">Link de Agendamento</Text>
              <View className="bg-background rounded-lg p-3 mb-3">
                <Text className="text-foreground text-sm" numberOfLines={1}>
                  {bookingUrl}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center py-3 rounded-lg"
                  style={{ backgroundColor: copied ? colors.success : colors.primary }}
                  onPress={handleCopyLink}
                >
                  <IconSymbol
                    name={copied ? "checkmark" : "doc.on.doc.fill"}
                    size={18}
                    color="#fff"
                  />
                  <Text className="text-white font-medium ml-2">
                    {copied ? "Copiado!" : "Copiar"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center py-3 rounded-lg"
                  style={{ backgroundColor: colors.primary }}
                  onPress={handleShareLink}
                >
                  <IconSymbol name="square.and.arrow.up" size={18} color="#fff" />
                  <Text className="text-white font-medium ml-2">Compartilhar</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Share Options */}
            <View className="bg-surface rounded-xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold mb-3">
                Compartilhar via
              </Text>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 items-center py-4 rounded-xl"
                  style={{ backgroundColor: "#25D366" }}
                  onPress={handleShareWhatsApp}
                >
                  <IconSymbol name="message.fill" size={24} color="#fff" />
                  <Text className="text-white font-medium mt-2">WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 items-center py-4 rounded-xl"
                  style={{ backgroundColor: colors.primary }}
                  onPress={handleShareLink}
                >
                  <IconSymbol name="square.and.arrow.up" size={24} color="#fff" />
                  <Text className="text-white font-medium mt-2">Outros</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Preview Button */}
            <TouchableOpacity
              className="bg-surface rounded-xl p-4 border border-border mb-4 flex-row items-center"
              onPress={handlePreview}
            >
              <View
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: colors.primary + "20" }}
              >
                <IconSymbol name="eye.fill" size={24} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-semibold">
                  Visualizar Página
                </Text>
                <Text className="text-muted text-sm">
                  Veja como os clientes veem a página
                </Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </TouchableOpacity>

            {/* Stats */}
            <View className="bg-surface rounded-xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold mb-3">
                Estatísticas
              </Text>
              <View className="flex-row">
                <View className="flex-1 items-center py-3 border-r border-border">
                  <Text
                    className="text-3xl font-bold"
                    style={{ color: colors.primary }}
                  >
                    {stats.totalThisMonth}
                  </Text>
                  <Text className="text-muted text-sm text-center">
                    Agendamentos{"\n"}este mês
                  </Text>
                </View>
                <View className="flex-1 items-center py-3">
                  <Text
                    className="text-3xl font-bold"
                    style={{ color: colors.warning }}
                  >
                    {stats.pending}
                  </Text>
                  <Text className="text-muted text-sm text-center">
                    Aguardando{"\n"}confirmação
                  </Text>
                </View>
              </View>
            </View>

            {/* Tips */}
            <View className="bg-primary/10 rounded-xl p-4 mb-4">
              <View className="flex-row items-start">
                <IconSymbol
                  name="lightbulb.fill"
                  size={20}
                  color={colors.primary}
                />
                <View className="flex-1 ml-3">
                  <Text className="text-foreground font-semibold mb-1">
                    Dicas para mais agendamentos
                  </Text>
                  <Text className="text-muted text-sm">
                    • Coloque o QR Code na recepção{"\n"}
                    • Compartilhe o link nas redes sociais{"\n"}
                    • Adicione o link na bio do Instagram{"\n"}
                    • Envie para clientes via WhatsApp
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {!isEnabled && (
          <View className="items-center py-12">
            <IconSymbol
              name="calendar.badge.exclamationmark"
              size={64}
              color={colors.muted}
            />
            <Text className="text-muted text-center mt-4">
              O agendamento online está desativado.{"\n"}
              Ative para permitir que clientes agendem.
            </Text>
          </View>
        )}

        <View className="h-24" />
      </ScrollView>
    </ScreenContainer>
  );
}
