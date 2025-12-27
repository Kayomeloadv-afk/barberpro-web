import { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import { Stack, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function PrivacidadeScreen() {
  const colors = useColors();
  const router = useRouter();
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const sections = [
    {
      id: "intro",
      title: "1. Introdução",
      content: `A BarberPro está comprometida em proteger a privacidade dos usuários do aplicativo BarberPro. Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações pessoais, em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).`
    },
    {
      id: "dados",
      title: "2. Dados Coletados",
      content: `Coletamos os seguintes tipos de dados:

• Cadastro da Barbearia: Nome, endereço, telefone, CNPJ
• Cadastro de Barbeiros: Nome, telefone, foto, comissão
• Cadastro de Clientes: Nome, telefone, e-mail, data de nascimento
• Agendamentos: Data, horário, serviços, barbeiro, cliente
• Financeiro: Receitas, despesas, formas de pagamento
• Fotos de Cortes: Imagens capturadas pela câmera ou galeria

Dados coletados automaticamente:
• Identificador do dispositivo (para notificações push)
• Logs de uso (diagnóstico de erros)
• Preferências do app (personalização)`
    },
    {
      id: "base",
      title: "3. Base Legal",
      content: `O tratamento de dados pessoais é realizado com base nas seguintes hipóteses legais da LGPD:

• Execução de contrato (Art. 7º, V): Prestação dos serviços do aplicativo
• Consentimento (Art. 7º, I): Envio de comunicações de marketing
• Legítimo interesse (Art. 7º, IX): Melhorias no aplicativo
• Cumprimento de obrigação legal (Art. 7º, II): Retenção de dados fiscais`
    },
    {
      id: "finalidades",
      title: "4. Finalidades do Tratamento",
      content: `Os dados pessoais são tratados para:

• Prestação de serviços: Gerenciamento de agendamentos, clientes, barbeiros e finanças
• Comunicação: Envio de lembretes via WhatsApp e notificações push
• Programa de fidelidade: Acúmulo de pontos, níveis e recompensas
• Indicações: Rastreamento de indicações e bonificações
• Relatórios: Geração de relatórios financeiros e de desempenho
• Backup: Armazenamento seguro de dados para recuperação
• Melhorias: Análise de uso para aprimoramento do aplicativo`
    },
    {
      id: "compartilhamento",
      title: "5. Compartilhamento de Dados",
      content: `A BarberPro NÃO vende, aluga ou comercializa dados pessoais de usuários para terceiros.

Podemos compartilhar dados apenas com:
• Google Drive: Backup em nuvem (opcional, com consentimento)
• Serviços de pagamento: Processamento de pagamentos
• Autoridades competentes: Cumprimento de ordem judicial`
    },
    {
      id: "seguranca",
      title: "6. Armazenamento e Segurança",
      content: `Os dados são armazenados:
• Localmente no dispositivo do usuário (AsyncStorage)
• Em nuvem (Google Drive), quando habilitado pelo usuário

Medidas de segurança implementadas:
• Criptografia de dados em trânsito (HTTPS/TLS)
• Autenticação por PIN ou biometria
• Controle de acesso por perfis
• Backup criptografado
• Logs de auditoria`
    },
    {
      id: "retencao",
      title: "7. Retenção de Dados",
      content: `Períodos de retenção:
• Dados de cadastro: Enquanto a conta estiver ativa
• Histórico de agendamentos: 5 anos (obrigação fiscal)
• Dados financeiros: 5 anos (obrigação fiscal)
• Backups: Conforme configuração do usuário
• Logs de sistema: 90 dias

Após o período de retenção, os dados são anonimizados ou excluídos de forma segura.`
    },
    {
      id: "direitos",
      title: "8. Seus Direitos (LGPD)",
      content: `Em conformidade com a LGPD, você tem os seguintes direitos:

• Confirmação: Saber se tratamos seus dados
• Acesso: Obter cópia dos seus dados
• Correção: Atualizar dados incompletos ou incorretos
• Anonimização: Solicitar anonimização de dados desnecessários
• Portabilidade: Receber seus dados em formato estruturado
• Eliminação: Solicitar exclusão de dados tratados com consentimento
• Revogação: Retirar consentimento a qualquer momento
• Oposição: Opor-se ao tratamento em certas situações

Para exercer seus direitos, entre em contato pelo e-mail: suporte@barberpro.com.br`
    },
    {
      id: "camera",
      title: "9. Uso de Câmera e Galeria",
      content: `O BarberPro solicita acesso à câmera e galeria de fotos exclusivamente para:

• Capturar fotos de cortes realizados
• Adicionar imagens ao portfólio da barbearia
• Registrar fotos de perfil de barbeiros

As fotos são armazenadas localmente no dispositivo e, opcionalmente, no backup em nuvem. NÃO utilizamos reconhecimento facial ou análise automatizada de imagens.`
    },
    {
      id: "notificacoes",
      title: "10. Notificações",
      content: `O BarberPro envia notificações push para:

• Lembretes de agendamentos (24h e 1h antes)
• Alertas de metas atingidas
• Notificações de testes A/B

Você pode desativar as notificações nas configurações do aplicativo ou do dispositivo a qualquer momento.`
    },
    {
      id: "contato",
      title: "11. Contato",
      content: `Para dúvidas, sugestões ou reclamações sobre esta Política de Privacidade:

E-mail: suporte@barberpro.com.br

Prazo de resposta: 15 dias úteis`
    }
  ];

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Política de Privacidade",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
            </TouchableOpacity>
          ),
        }}
      />
      
      <ScrollView className="flex-1 px-4">
        <View className="py-4">
          <Text className="text-2xl font-bold text-foreground mb-2">
            Política de Privacidade
          </Text>
          <Text className="text-sm text-muted mb-4">
            Última atualização: 27 de dezembro de 2024
          </Text>
          <Text className="text-sm text-muted mb-6">
            Esta política descreve como o BarberPro coleta, usa e protege seus dados pessoais em conformidade com a LGPD.
          </Text>
        </View>

        {sections.map((section) => (
          <View key={section.id} className="mb-3">
            <TouchableOpacity
              onPress={() => toggleSection(section.id)}
              className="flex-row items-center justify-between bg-surface p-4 rounded-lg"
              style={{ opacity: 1 }}
            >
              <Text className="text-base font-semibold text-foreground flex-1 mr-2">
                {section.title}
              </Text>
              <IconSymbol
                name={expandedSections.includes(section.id) ? "chevron.down" : "chevron.right"}
                size={20}
                color={colors.muted}
              />
            </TouchableOpacity>
            
            {expandedSections.includes(section.id) && (
              <View className="bg-surface/50 p-4 rounded-b-lg -mt-1 border-t border-border">
                <Text className="text-sm text-foreground leading-6">
                  {section.content}
                </Text>
              </View>
            )}
          </View>
        ))}

        <View className="py-6 items-center">
          <Text className="text-xs text-muted text-center">
            BarberPro - Gestão completa para sua barbearia
          </Text>
          <Text className="text-xs text-muted text-center mt-1">
            © 2024 BarberPro. Todos os direitos reservados.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
