import { ScrollView, Text, View, TouchableOpacity, Alert, Platform } from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { useAuth } from "@/lib/auth-context";

interface MenuItemProps {
  icon: any;
  title: string;
  subtitle?: string;
  onPress: () => void;
  badge?: string;
  badgeColor?: string;
}

function MenuItem({ icon, title, subtitle, onPress, badge, badgeColor }: MenuItemProps) {
  const colors = useColors();

  return (
    <TouchableOpacity
      className="flex-row items-center py-4 border-b border-border active:opacity-80"
      onPress={onPress}
    >
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-4"
        style={{ backgroundColor: colors.primary + '20' }}
      >
        <IconSymbol name={icon} size={20} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="text-foreground font-medium text-base">{title}</Text>
        {subtitle && <Text className="text-muted text-sm">{subtitle}</Text>}
      </View>
      {badge && (
        <View
          className="px-2 py-1 rounded-full mr-2"
          style={{ backgroundColor: badgeColor || colors.primary }}
        >
          <Text className="text-background text-xs font-medium">{badge}</Text>
        </View>
      )}
      <IconSymbol name="chevron.right" size={20} color={colors.muted} />
    </TouchableOpacity>
  );
}

export default function MaisScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();
  const { logout, currentUser } = useAuth();

  const handleLogout = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    Alert.alert(
      'Sair do Sistema',
      'Deseja realmente sair do BarberPro?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const activeServices = state.services.filter((s) => s.isActive).length;
  const totalClients = state.clients.length;
  const activePartners = state.partners.filter((p) => p.isActive).length;

  return (
    <ScreenContainer className="px-4 pt-4">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text className="text-2xl font-bold text-foreground mb-6">Mais</Text>

        {/* Cadastros Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Cadastros
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="scissors"
              title="Serviços"
              subtitle={`${activeServices} serviço${activeServices !== 1 ? 's' : ''} ativo${activeServices !== 1 ? 's' : ''}`}
              onPress={() => router.push('/mais/servicos' as any)}
            />
            <MenuItem
              icon="person.fill"
              title="Clientes"
              subtitle={`${totalClients} cliente${totalClients !== 1 ? 's' : ''} cadastrado${totalClients !== 1 ? 's' : ''}`}
              onPress={() => router.push('/mais/clientes' as any)}
            />
            <MenuItem
              icon="star.fill"
              title="Programa de Fidelidade"
              subtitle="Pontos e recompensas"
              onPress={() => router.push('/mais/fidelidade' as any)}
            />
            <MenuItem
              icon="person.2.fill"
              title="Indicações"
              subtitle="Indique amigos e ganhe pontos"
              onPress={() => router.push('/mais/indicacoes' as any)}
            />
            <MenuItem
              icon="photo"
              title="Galeria de Cortes"
              subtitle="Portfólio de trabalhos"
              onPress={() => router.push('/mais/galeria' as any)}
            />
          </View>
        </View>

        {/* Gestão Financeira Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Gestão Financeira
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="person.2.fill"
              title="Sócios"
              subtitle={`${activePartners} sócio${activePartners !== 1 ? 's' : ''} ativo${activePartners !== 1 ? 's' : ''}`}
              onPress={() => router.push('/mais/socios' as any)}
            />
            <MenuItem
              icon="chart.bar.fill"
              title="Distribuição de Lucros"
              subtitle="Calcular e distribuir lucros"
              onPress={() => router.push('/mais/distribuicao' as any)}
            />
            <MenuItem
              icon="dollarsign.circle.fill"
              title="Relatórios"
              subtitle="Relatórios financeiros"
              onPress={() => router.push('/mais/relatorios' as any)}
            />
          </View>
        </View>

        {/* Agendamento Online Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Agendamento Online
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="link"
              title="Link de Agendamento"
              subtitle="QR Code e compartilhamento"
              onPress={() => router.push('/mais/agendamento-online' as any)}
            />
            <MenuItem
              icon="chart.line.uptrend.xyaxis"
              title="Analytics de Conversões"
              subtitle="Rastrear origem dos agendamentos"
              onPress={() => router.push('/mais/analytics' as any)}
            />
            <MenuItem
              icon="flask.fill"
              title="Testes A/B"
              subtitle="Otimizar conversões com experimentos"
              onPress={() => router.push('/mais/ab-testing' as any)}
            />
          </View>
        </View>

        {/* Múltiplas Unidades Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Rede de Barbearias
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="building.2.fill"
              title="Minhas Unidades"
              subtitle="Gerenciar todas as unidades"
              onPress={() => router.push('/mais/unidades' as any)}
            />
            <MenuItem
              icon="chart.pie.fill"
              title="Dashboard Consolidado"
              subtitle="Visão geral de todas as unidades"
              onPress={() => router.push('/mais/unidades/dashboard' as any)}
            />
            <MenuItem
              icon="chart.bar.fill"
              title="Metas de Faturamento"
              subtitle="Acompanhar metas por unidade"
              onPress={() => router.push('/mais/unidades/metas-dashboard' as any)}
            />
          </View>
        </View>

        {/* Controle de Estoque Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Controle de Estoque
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="cube.fill"
              title="Produtos"
              subtitle="Gerenciar produtos de revenda"
              onPress={() => router.push('/mais/estoque' as any)}
            />
            <MenuItem
              icon="chart.pie.fill"
              title="Dashboard de Estoque"
              subtitle="Visão geral e alertas"
              onPress={() => router.push('/mais/estoque/dashboard' as any)}
            />
            <MenuItem
              icon="clock.arrow.circlepath"
              title="Movimentações"
              subtitle="Histórico de entradas e saídas"
              onPress={() => router.push('/mais/estoque/movimentacoes' as any)}
            />
          </View>
        </View>

        {/* Configurações Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Configurações
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="gearshape.fill"
              title="Dados da Barbearia"
              subtitle={state.settings.barbershopName}
              onPress={() => router.push('/mais/configuracoes' as any)}
            />
            <MenuItem
              icon="bell.fill"
              title="Notificações"
              subtitle="Lembretes de agendamentos"
              onPress={() => router.push('/mais/notificacoes' as any)}
            />
            <MenuItem
              icon="externaldrive.fill"
              title="Backup e Restauração"
              subtitle="Exportar e importar dados"
              onPress={() => router.push('/mais/backup' as any)}
            />
            <MenuItem
              icon="person.2.fill"
              title="Usuários e Acessos"
              subtitle="Gerenciar perfis de acesso"
              onPress={() => router.push('/mais/usuarios' as any)}
            />
          </View>
        </View>

        {/* Conta Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Conta
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            {currentUser && (
              <View className="py-4 border-b border-border">
                <View className="flex-row items-center">
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-4"
                    style={{ backgroundColor: colors.primary + '20' }}
                  >
                    <IconSymbol name="person.circle" size={20} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium text-base">{currentUser.name}</Text>
                    <Text className="text-muted text-sm">{currentUser.role === 'manager' ? 'Gestor' : currentUser.role === 'assistant' ? 'Assistente' : 'Barbeiro'}</Text>
                  </View>
                </View>
              </View>
            )}
            <TouchableOpacity
              className="flex-row items-center py-4 active:opacity-80"
              onPress={handleLogout}
            >
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: colors.error + '20' }}
              >
                <IconSymbol name="rectangle.portrait.and.arrow.right" size={20} color={colors.error} />
              </View>
              <View className="flex-1">
                <Text className="font-medium text-base" style={{ color: colors.error }}>Sair do Sistema</Text>
                <Text className="text-muted text-sm">Encerrar sessão atual</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Legal Section */}
        <View className="mb-6">
          <Text className="text-muted text-sm font-medium mb-2 uppercase">
            Legal
          </Text>
          <View className="bg-surface rounded-2xl px-4 border border-border">
            <MenuItem
              icon="doc.text.fill"
              title="Política de Privacidade"
              subtitle="Como protegemos seus dados"
              onPress={() => router.push('/mais/legal/privacidade' as any)}
            />
            <MenuItem
              icon="doc.plaintext.fill"
              title="Termos de Uso"
              subtitle="Regras de utilização do app"
              onPress={() => router.push('/mais/legal/termos' as any)}
            />
            <MenuItem
              icon="info.circle.fill"
              title="Sobre o App"
              subtitle="Versão, changelog e créditos"
              onPress={() => router.push('/mais/legal/sobre' as any)}
            />
          </View>
        </View>

        {/* App Info */}
        <TouchableOpacity 
          className="items-center py-8"
          onPress={() => router.push('/mais/legal/sobre' as any)}
        >
          <Text className="text-muted text-sm">BarberPro v1.0.0</Text>
          <Text className="text-muted text-xs mt-1">
            Toque para ver detalhes
          </Text>
        </TouchableOpacity>

        {/* Spacer for tab bar */}
        <View className="h-24" />
      </ScrollView>
    </ScreenContainer>
  );
}
