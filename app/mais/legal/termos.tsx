import { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import { Stack, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function TermosScreen() {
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
      id: "aceitacao",
      title: "1. Aceitação dos Termos",
      content: `Ao baixar, instalar ou utilizar o aplicativo BarberPro, você concorda com estes Termos de Uso. Se você não concordar com qualquer parte destes Termos, não utilize o Aplicativo.`
    },
    {
      id: "definicoes",
      title: "2. Definições",
      content: `• Aplicativo: Software BarberPro para dispositivos móveis e web
• Usuário: Pessoa física ou jurídica que utiliza o Aplicativo
• Conta: Perfil de acesso criado no Aplicativo
• Conteúdo: Dados, textos, imagens e informações inseridos no Aplicativo
• Serviços: Funcionalidades oferecidas pelo Aplicativo`
    },
    {
      id: "descricao",
      title: "3. Descrição do Serviço",
      content: `O BarberPro é um aplicativo de gestão para barbearias que oferece:

• Gerenciamento de agendamentos e agenda
• Cadastro de clientes e barbeiros
• Controle financeiro (receitas e despesas)
• Cálculo de comissões
• Programa de fidelidade
• Sistema de indicações
• Gestão de múltiplas unidades
• Controle de estoque
• Relatórios e análises
• Backup de dados`
    },
    {
      id: "cadastro",
      title: "4. Cadastro e Conta",
      content: `Requisitos para utilizar o Aplicativo:
• Ter pelo menos 18 anos de idade
• Fornecer informações verdadeiras e atualizadas
• Manter a confidencialidade de suas credenciais de acesso

Você é responsável por:
• Todas as atividades realizadas em sua conta
• Manter suas credenciais (PIN, senha) em sigilo
• Notificar imediatamente sobre uso não autorizado

Perfis de acesso disponíveis:
• Gestor: Acesso total a todas as funcionalidades
• Assistente: Agendamentos, clientes e operações do dia a dia
• Barbeiro: Visualização de agenda pessoal e comissões`
    },
    {
      id: "uso_permitido",
      title: "5. Uso Permitido",
      content: `Você concorda em utilizar o Aplicativo apenas para:

• Gerenciar operações legítimas de sua barbearia
• Armazenar dados de clientes com consentimento adequado
• Fins comerciais lícitos`
    },
    {
      id: "uso_proibido",
      title: "6. Uso Proibido",
      content: `É expressamente proibido:

• Utilizar o Aplicativo para fins ilegais ou fraudulentos
• Inserir dados falsos ou de terceiros sem autorização
• Tentar acessar áreas restritas ou contornar medidas de segurança
• Realizar engenharia reversa, descompilar ou modificar o Aplicativo
• Utilizar o Aplicativo para enviar spam ou comunicações não solicitadas
• Compartilhar credenciais de acesso com terceiros não autorizados
• Utilizar o Aplicativo de forma que prejudique outros usuários`
    },
    {
      id: "propriedade",
      title: "7. Propriedade Intelectual",
      content: `Direitos da BarberPro:
O Aplicativo, incluindo seu código, design, logotipos, textos e funcionalidades, é protegido por direitos autorais e propriedade intelectual. A BarberPro detém todos os direitos sobre o Aplicativo.

Licença de uso:
Concedemos a você uma licença limitada, não exclusiva, intransferível e revogável para usar o Aplicativo conforme estes Termos.

Conteúdo do usuário:
Você mantém a propriedade dos dados e conteúdos que inserir no Aplicativo.`
    },
    {
      id: "disponibilidade",
      title: "8. Disponibilidade do Serviço",
      content: `O Aplicativo é fornecido "como está". Não garantimos disponibilidade ininterrupta ou livre de erros.

Podemos realizar manutenções programadas ou emergenciais que podem afetar temporariamente a disponibilidade do Aplicativo.

Podemos lançar atualizações do Aplicativo a qualquer momento. Algumas funcionalidades podem ser alteradas, adicionadas ou removidas.`
    },
    {
      id: "limitacao",
      title: "9. Limitação de Responsabilidade",
      content: `A BarberPro não será responsável por:

• Danos indiretos, incidentais, especiais ou consequenciais
• Perda de lucros, receitas, dados ou oportunidades de negócio
• Danos decorrentes de uso indevido do Aplicativo
• Danos causados por terceiros ou eventos fora de nosso controle

Nossa responsabilidade total está limitada ao valor pago pelo Usuário nos últimos 12 meses, ou R$ 500,00 (quinhentos reais), o que for maior.`
    },
    {
      id: "backup",
      title: "10. Backup e Recuperação de Dados",
      content: `Você é responsável por manter backups regulares de seus dados. Recomendamos utilizar a funcionalidade de backup em nuvem (Google Drive) do Aplicativo.

A BarberPro não se responsabiliza por perda de dados decorrente de:
• Falha do dispositivo do usuário
• Desinstalação do Aplicativo sem backup
• Uso indevido das funcionalidades de backup/restauração
• Eventos fora de nosso controle`
    },
    {
      id: "suspensao",
      title: "11. Suspensão e Encerramento",
      content: `Podemos suspender ou encerrar seu acesso ao Aplicativo se:
• Você violar estes Termos
• Identificarmos atividades suspeitas ou fraudulentas
• For necessário por motivos legais ou de segurança

Você pode encerrar sua conta a qualquer momento através das configurações do Aplicativo ou entrando em contato conosco.

Após o encerramento:
• Seu acesso ao Aplicativo será revogado
• Dados poderão ser retidos conforme obrigações legais
• Você poderá exportar seus dados antes do encerramento`
    },
    {
      id: "alteracoes",
      title: "12. Alterações nos Termos",
      content: `Podemos modificar estes Termos a qualquer momento. Alterações significativas serão notificadas através do Aplicativo ou por e-mail. O uso continuado do Aplicativo após as alterações constitui aceitação dos novos Termos.`
    },
    {
      id: "disposicoes",
      title: "13. Disposições Gerais",
      content: `Lei aplicável:
Estes Termos são regidos pelas leis da República Federativa do Brasil.

Foro:
Fica eleito o foro da comarca de São Paulo/SP para dirimir quaisquer controvérsias decorrentes destes Termos.

Independência das cláusulas:
Se qualquer disposição destes Termos for considerada inválida ou inexequível, as demais disposições permanecerão em pleno vigor e efeito.`
    },
    {
      id: "contato",
      title: "14. Contato",
      content: `Para dúvidas sobre estes Termos de Uso:

E-mail: suporte@barberpro.com.br`
    }
  ];

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Termos de Uso",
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
            Termos de Uso
          </Text>
          <Text className="text-sm text-muted mb-4">
            Última atualização: 27 de dezembro de 2024
          </Text>
          <Text className="text-sm text-muted mb-6">
            Leia atentamente estes termos antes de utilizar o aplicativo BarberPro.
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
