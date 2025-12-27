import { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Linking, Image } from "react-native";
import { Stack, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { getConsentRecord, formatConsentDate } from "@/lib/consent";
import { useEffect } from "react";

const APP_VERSION = "1.0.0";
const BUILD_NUMBER = "1";

interface ChangelogEntry {
  version: string;
  date: string;
  changes: string[];
}

const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.0.0",
    date: "Dezembro 2024",
    changes: [
      "Lançamento oficial do BarberPro",
      "Gestão completa de agendamentos",
      "Cadastro de clientes e barbeiros",
      "Controle financeiro com relatórios",
      "Sistema de fidelidade e indicações",
      "Backup automático em nuvem",
      "Integração com Google Drive",
      "Múltiplas unidades de barbearia",
      "Metas de faturamento por unidade",
      "Controle de estoque de produtos",
      "Testes A/B para links de agendamento",
      "Analytics de conversões",
      "Política de Privacidade e Termos de Uso",
    ],
  },
];

interface TeamMember {
  name: string;
  role: string;
  avatar?: string;
}

const TEAM: TeamMember[] = [
  { name: "Equipe BarberPro", role: "Desenvolvimento e Design" },
  { name: "Manus AI", role: "Assistente de Desenvolvimento" },
];

export default function SobreScreen() {
  const colors = useColors();
  const router = useRouter();
  const [expandedVersion, setExpandedVersion] = useState<string | null>(CHANGELOG[0]?.version || null);
  const [consentDate, setConsentDate] = useState<string | null>(null);

  useEffect(() => {
    loadConsentDate();
  }, []);

  const loadConsentDate = async () => {
    const record = await getConsentRecord();
    if (record?.termsAcceptedAt) {
      setConsentDate(formatConsentDate(record.termsAcceptedAt));
    }
  };

  const toggleVersion = (version: string) => {
    setExpandedVersion(expandedVersion === version ? null : version);
  };

  const openEmail = () => {
    Linking.openURL("mailto:suporte@barberpro.com.br");
  };

  const openWebsite = () => {
    Linking.openURL("https://barberpro.com.br");
  };

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Sobre o App",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-4">
          {/* Header com Logo */}
          <View className="items-center py-6">
            <View
              className="w-24 h-24 rounded-3xl items-center justify-center mb-4"
              style={{ backgroundColor: colors.primary }}
            >
              <IconSymbol name="scissors" size={48} color="#FFFFFF" />
            </View>
            <Text className="text-2xl font-bold text-foreground">BarberPro</Text>
            <Text className="text-muted mt-1">Gestão completa para barbearias</Text>
            <View className="flex-row items-center mt-3">
              <View className="bg-surface px-3 py-1 rounded-full border border-border">
                <Text className="text-sm text-foreground">
                  Versão {APP_VERSION} ({BUILD_NUMBER})
                </Text>
              </View>
            </View>
          </View>

          {/* Informações do App */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Informações</Text>
            
            <View className="flex-row justify-between py-2 border-b border-border">
              <Text className="text-muted">Versão</Text>
              <Text className="text-foreground font-medium">{APP_VERSION}</Text>
            </View>
            
            <View className="flex-row justify-between py-2 border-b border-border">
              <Text className="text-muted">Build</Text>
              <Text className="text-foreground font-medium">{BUILD_NUMBER}</Text>
            </View>
            
            <View className="flex-row justify-between py-2 border-b border-border">
              <Text className="text-muted">Plataforma</Text>
              <Text className="text-foreground font-medium">iOS / Android / Web</Text>
            </View>
            
            <View className="flex-row justify-between py-2 border-b border-border">
              <Text className="text-muted">Framework</Text>
              <Text className="text-foreground font-medium">React Native + Expo</Text>
            </View>
            
            {consentDate && (
              <View className="flex-row justify-between py-2">
                <Text className="text-muted">Termos aceitos em</Text>
                <Text className="text-foreground font-medium">{consentDate}</Text>
              </View>
            )}
          </View>

          {/* Changelog */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Histórico de Atualizações</Text>
            
            {CHANGELOG.map((entry) => (
              <View key={entry.version} className="mb-2">
                <TouchableOpacity
                  onPress={() => toggleVersion(entry.version)}
                  className="flex-row items-center justify-between py-3 border-b border-border"
                >
                  <View className="flex-row items-center">
                    <View
                      className="w-8 h-8 rounded-full items-center justify-center mr-3"
                      style={{ backgroundColor: colors.primary + "20" }}
                    >
                      <IconSymbol name="arrow.up.circle.fill" size={20} color={colors.primary} />
                    </View>
                    <View>
                      <Text className="text-foreground font-medium">Versão {entry.version}</Text>
                      <Text className="text-muted text-sm">{entry.date}</Text>
                    </View>
                  </View>
                  <IconSymbol
                    name={expandedVersion === entry.version ? "chevron.down" : "chevron.right"}
                    size={20}
                    color={colors.muted}
                  />
                </TouchableOpacity>
                
                {expandedVersion === entry.version && (
                  <View className="py-3 pl-11">
                    {entry.changes.map((change, index) => (
                      <View key={index} className="flex-row items-start mb-2">
                        <Text className="text-primary mr-2">•</Text>
                        <Text className="text-muted flex-1">{change}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Equipe */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Créditos</Text>
            
            {TEAM.map((member, index) => (
              <View
                key={index}
                className="flex-row items-center py-3"
                style={{ borderBottomWidth: index < TEAM.length - 1 ? 1 : 0, borderBottomColor: colors.border }}
              >
                <View
                  className="w-12 h-12 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.primary + "20" }}
                >
                  <IconSymbol name="person.fill" size={24} color={colors.primary} />
                </View>
                <View>
                  <Text className="text-foreground font-medium">{member.name}</Text>
                  <Text className="text-muted text-sm">{member.role}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Contato e Suporte */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Contato e Suporte</Text>
            
            <TouchableOpacity
              onPress={openEmail}
              className="flex-row items-center py-3 border-b border-border"
            >
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.primary + "20" }}
              >
                <IconSymbol name="envelope.fill" size={20} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-medium">E-mail de Suporte</Text>
                <Text className="text-muted text-sm">suporte@barberpro.com.br</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={openWebsite}
              className="flex-row items-center py-3"
            >
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: colors.primary + "20" }}
              >
                <IconSymbol name="globe" size={20} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-medium">Website</Text>
                <Text className="text-muted text-sm">barberpro.com.br</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Agradecimentos */}
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Agradecimentos</Text>
            <Text className="text-muted leading-6">
              Agradecemos a todos os barbeiros e proprietários de barbearias que contribuíram 
              com feedback e sugestões durante o desenvolvimento do BarberPro. Seu apoio foi 
              fundamental para criar uma ferramenta que realmente atende às necessidades do dia a dia.
            </Text>
          </View>

          {/* Tecnologias */}
          <View className="bg-surface rounded-2xl p-4 mb-6 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">Tecnologias Utilizadas</Text>
            <View className="flex-row flex-wrap">
              {["React Native", "Expo", "TypeScript", "NativeWind", "AsyncStorage"].map((tech) => (
                <View
                  key={tech}
                  className="bg-background px-3 py-1 rounded-full mr-2 mb-2 border border-border"
                >
                  <Text className="text-sm text-muted">{tech}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Copyright */}
          <View className="items-center py-4 mb-8">
            <Text className="text-muted text-sm text-center">
              © 2024 BarberPro. Todos os direitos reservados.
            </Text>
            <Text className="text-muted text-xs text-center mt-1">
              Feito com ❤️ para a comunidade de barbearias
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
