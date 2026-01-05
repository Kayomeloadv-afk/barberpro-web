# BarberPro - TODO

## Configuração Inicial
- [x] Gerar logo do aplicativo
- [x] Configurar tema de cores (azul escuro e dourado)
- [x] Configurar navegação por tabs

## Módulo de Barbeiros
- [x] Tela de listagem de barbeiros
- [x] Formulário de cadastro/edição de barbeiro
- [x] Configuração de comissão individual
- [x] Status ativo/inativo

## Módulo de Serviços
- [x] Tela de listagem de serviços
- [x] Formulário de cadastro/edição de serviço
- [x] Preço e duração do serviço

## Módulo de Clientes
- [x] Tela de listagem de clientes
- [x] Formulário de cadastro/edição de cliente
- [x] Histórico de atendimentos por cliente

## Módulo de Agendamentos
- [x] Calendário visual
- [x] Lista de agendamentos por dia
- [x] Formulário de novo agendamento
- [x] Seleção de cliente, barbeiro e serviço
- [x] Status do agendamento (agendado/confirmado/concluído/cancelado)

## Módulo Financeiro
- [x] Dashboard financeiro
- [x] Registro de receitas (atendimentos)
- [x] Registro de despesas
- [x] Filtros por período
- [x] Gráficos de faturamento

## Módulo de Comissões
- [x] Cálculo automático de comissões
- [x] Listagem por barbeiro
- [x] Status de pagamento (pendente/pago)
- [x] Histórico de pagamentos

## Módulo de Distribuição de Lucros
- [x] Cadastro de sócios/participantes
- [x] Configuração de percentuais
- [x] Cálculo de lucro líquido
- [x] Distribuição automática por percentual

## Dashboard (Home)
- [x] Resumo financeiro do dia/semana/mês
- [x] Próximos agendamentos
- [x] Métricas de desempenho
- [x] Acesso rápido às funções principais

## Configurações
- [x] Dados da barbearia
- [x] Horário de funcionamento
- [x] Backup/restauração de dados (limpar dados)


## Notificações Push
- [x] Configurar expo-notifications
- [x] Criar serviço de agendamento de notificações
- [x] Adicionar configurações de lembretes nas settings
- [x] Agendar notificações ao criar/atualizar agendamentos
- [x] Cancelar notificações ao cancelar agendamentos

## Perfil do Cliente
- [x] Criar tela de perfil do cliente
- [x] Exibir histórico completo de agendamentos
- [x] Mostrar serviços realizados
- [x] Adicionar estatísticas do cliente (total gasto, visitas, etc.)
- [x] Permitir edição dos dados do cliente

## Sistema de Fidelidade
- [x] Criar tipos para pontos, níveis e recompensas
- [x] Implementar lógica de acúmulo de pontos (R$1 = X pontos)
- [x] Criar sistema de níveis de fidelidade (Bronze, Prata, Ouro, Diamante)
- [x] Criar tela de programa de fidelidade
- [x] Implementar cadastro de recompensas resgatáveis
- [x] Criar histórico de transações de pontos
- [x] Integrar pontos ao perfil do cliente
- [x] Acumular pontos automaticamente ao concluir agendamentos
- [x] Permitir resgate de recompensas

## Sistema de Indicação de Amigos
- [x] Criar tipos para indicações (Referral)
- [x] Adicionar código de indicação ao cliente
- [x] Implementar geração de códigos únicos
- [x] Criar tela de indicação com código e compartilhamento
- [x] Rastrear indicações (quem indicou quem)
- [x] Bonificar indicador quando indicado completar primeiro atendimento
- [x] Exibir histórico de indicações no perfil
- [x] Configurar pontos de bônus por indicação

## Exportação de Relatórios em PDF
- [x] Instalar expo-print e expo-sharing
- [x] Criar serviço de geração de PDF
- [x] Implementar template de relatório financeiro
- [x] Implementar template de relatório de comissões
- [x] Adicionar botão de exportar na tela de relatórios
- [x] Adicionar botão de exportar na tela de comissões
- [x] Permitir compartilhar ou imprimir o PDF gerado

## Sistema de Bônus de Aniversário
- [x] Adicionar campo birthDate ao tipo Client
- [x] Atualizar formulário de cadastro/edição de cliente com data de nascimento
- [x] Adicionar configurações de bônus de aniversário (pontos, ativo/inativo)
- [x] Implementar lógica de verificação se é mês de aniversário
- [x] Conceder bônus automaticamente ao concluir atendimento no mês de aniversário
- [x] Exibir indicador de aniversário no perfil do cliente
- [x] Mostrar lista de aniversariantes do mês no dashboard

## Integração com WhatsApp
- [x] Criar serviço de integração com WhatsApp (deep links)
- [x] Implementar templates de mensagens de confirmação
- [x] Implementar templates de mensagens de lembrete
- [x] Adicionar botão de WhatsApp na tela de detalhes do agendamento
- [x] Adicionar botão de WhatsApp no perfil do cliente
- [x] Adicionar opção de envio automático ao criar agendamento
- [x] Formatar número de telefone para padrão internacional

## Backup e Restauração de Dados
- [x] Criar serviço de serialização/deserialização de dados
- [x] Implementar exportação de backup para arquivo JSON
- [x] Implementar importação de backup de arquivo JSON
- [x] Criar tela de gerenciamento de backup
- [x] Adicionar validação de integridade dos dados
- [x] Implementar backup automático opcional
- [x] Adicionar compartilhamento de arquivo de backup
- [x] Exibir informações do último backup

## Agendamento Online para Clientes
- [x] Criar tela de agendamento online com fluxo guiado
- [x] Implementar seleção de serviços com preços e duração
- [x] Adicionar seleção de barbeiro (opcional ou obrigatório)
- [x] Implementar calendário com horários disponíveis
- [x] Criar formulário de dados do cliente (nome, telefone)
- [x] Adicionar tela de confirmação e resumo
- [x] Implementar geração de link compartilhável
- [x] Adicionar QR Code para compartilhamento
- [x] Criar configurações de agendamento online (ativar/desativar)

## Correção de Bugs
- [x] Corrigir botões de salvar ocultos em formulários de cadastro
- [x] Adicionar KeyboardAvoidingView para evitar sobreposição do teclado
- [x] Garantir que ScrollView permita rolar até o botão de salvar
- [x] Adicionar padding inferior para compensar a tab bar

## Modo Escuro
- [x] Implementar lógica de alternância de tema no ThemeProvider
- [x] Criar opção de tema nas configurações (Claro/Escuro/Sistema)
- [x] Persistir preferência de tema com AsyncStorage
- [x] Atualizar cores automaticamente ao trocar tema
- [x] Testar todas as telas em modo escuro

## Sistema de Acesso Multi-Perfil
- [x] Criar tipos para perfis de acesso (Gestor, Assistente, Barbeiro)
- [x] Implementar tela de login com seleção de perfil
- [x] Criar sistema de PIN/senha para cada perfil
- [x] Implementar permissões por perfil
- [x] Criar dashboard específico para Gestor (acesso total)
- [x] Criar dashboard específico para Assistente/Recepção (agendamentos e clientes)
- [x] Criar dashboard específico para Barbeiro (produção individual, comissões, faturamento)

## Upload de Imagens
- [x] Implementar upload de logomarca da barbearia nas configurações
- [x] Adicionar campo de foto no cadastro de barbeiros
- [x] Exibir logomarca no header do aplicativo
- [x] Exibir fotos dos barbeiros nas listagens e detalhes

## Redes Sociais dos Clientes
- [x] Adicionar campo de Instagram no cadastro de clientes
- [x] Adicionar campo de outras redes sociais (opcional)
- [x] Buscar foto do perfil do Instagram automaticamente
- [x] Implementar análise de perfil por IA para identificar estilo/preferências
- [x] Exibir sugestões de estilo baseadas na análise do perfil

## Galeria de Cortes / Portfólio
- [x] Criar tipos para fotos de cortes (HaircutPhoto)
- [x] Adicionar galeria ao estado do aplicativo
- [x] Implementar tela de galeria com grid de fotos
- [x] Permitir upload de fotos com câmera ou galeria
- [x] Associar foto ao cliente, barbeiro e agendamento
- [x] Adicionar tags/categorias aos cortes
- [x] Exibir galeria no perfil do cliente
- [x] Exibir portfólio no perfil do barbeiro
- [x] Permitir visualização em tela cheia
- [x] Adicionar opção de compartilhar foto
- [x] Marcar fotos como destaque no portfólio
- [x] Adicionar botão de foto após concluir atendimento

## Ajustes de Formato de Data
- [x] Alterar formato de data para DD/MM/AAAA em todo o aplicativo
- [x] Atualizar função formatDate no data-context
- [x] Verificar todas as telas que exibem datas

## Sistema de Pagamento com Stripe
- [x] Configurar integração com Stripe
- [x] Criar tela de pagamento após concluir atendimento
- [x] Gerar link de pagamento para envio via WhatsApp
- [x] Gerar QR Code de pagamento para leitura presencial
- [x] Registrar pagamento automaticamente na gestão financeira
- [x] Adicionar tipo PaymentMethod ao sist## Página Inicial por Perfil de Acesso
- [x] Criar página inicial personalizada para Gestor
- [x] Criar página inicial personalizada para Assistente
- [x] Criar página inicial personalizada para Barbeiro
- [x] Exibir informações relevantes conforme permissõesl

## Correção de Navegação
- [x] Corrigir botões de voltar em todas as telas
- [x] Ajustar nomenclatura dos headers (headerBackTitle = 'Voltar')
- [ ] Garantir navegação consistente

## Site Web Responsivo
- [x] Criar versão web do aplicativo
- [x] Implementar dashboard com estatísticas
- [x] Implementar gestão de agenda
- [x] Implementar gestão de clientes
- [x] Implementar gestão de equipe
- [x] Implementar gestão de serviços
- [x] Implementar controle financeiro
- [x] Implementar tema claro/escuro
- [x] Design responsivo para mobile e desktop
- [ ] Implementar todas as funcionalidades do mobile
- [ ] Design responsivo para desktop e tablet
- [ ] Manter consistência visual com o app

## Sistema de Notificações Push
- [x] Criar serviço de notificações push com Expo
- [x] Implementar registro de push token do dispositivo
- [x] Criar lógica de agendamento de lembretes (24h antes)
- [x] Criar lógica de agendamento de lembretes (1h antes)
- [x] Adicionar configurações de notificação por cliente
- [x] Criar tela de preferências de notificações
- [x] Integrar notificações ao criar novo agendamento
- [x] Cancelar notificações ao cancelar agendamento
- [x] Adicionar histórico de notificações enviadas

## Correções e Novas Funcionalidades
- [x] Corrigir sistema de indicações pelo cliente (adicionado configurações na tela de settings)
- [x] Implementar sistema de feedback/avaliação após conclusão
- [x] Criar seção de histórico de serviços no perfil do cliente
- [x] Implementar botão de compartilhar detalhes do agendamento

## Agendamento Recorrente
- [x] Criar tipo RecurringAppointment para agendamentos recorrentes
- [x] Adicionar campo recurringId ao tipo Appointment
- [x] Implementar lógica de geração de agendamentos futuros
- [x] Adicionar opção de recorrência na tela de novo agendamento
- [x] Permitir seleção de intervalo (1, 2, 3, 4 semanas)
- [x] Criar tela de gerenciamento de séries recorrentes
- [x] Permitir cancelamento individual ou de toda a série
- [x] Exibir indicador visual de agendamento recorrente
- [x] Adicionar botão de acesso rápido na agenda

## Lista de Espera
- [x] Criar tipo WaitlistEntry para entradas na lista de espera
- [x] Adicionar waitlist ao estado do aplicativo
- [x] Implementar lógica de priorização da fila
- [x] Criar tela de cadastro na lista de espera
- [x] Criar tela de gerenciamento da lista de espera
- [x] Notificar cliente quando horário ficar disponível
- [x] Expiração automática de solicitações antigas
- [x] Converter entrada da lista em agendamento
- [x] Adicionar botão de acesso rápido na agenda

## Dashboard de Desempenho
- [x] Criar funções de cálculo de métricas de desempenho
- [x] Calcular média de avaliações por barbeiro
- [x] Calcular taxa de recomendação (NPS)
- [x] Criar ranking de barbeiros
- [x] Implementar tela de dashboard de desempenho geral
- [x] Criar tela de detalhes de desempenho por barbeiro
- [x] Exibir gráficos de evolução temporal
- [x] Mostrar comentários recentes dos clientes

## Página Inicial e Login
- [x] Criar página inicial com logo do app (welcome.tsx)
- [x] Implementar fluxo de login com PIN (login.tsx já existente)
- [x] Exibir identificação da barbearia após login
- [x] Mostrar dados do perfil/usuário logado no dashboard

## Exportação de Relatórios
- [x] Exportar relatório de desempenho em HTML/PDF
- [x] Ordenar lista de clientes em ordem alfabética
- [x] Exportar lista de clientes em CSV/Excel
- [x] Exportar lista de clientes em HTML/PDF

## Despesas Fixas e Recorrentes
- [x] Criar tipo RecurrenceType para despesas recorrentes
- [x] Adicionar opção de despesa fixa/recorrente
- [x] Permitir gerar lançamentos futuros automaticamente
- [x] Exibir indicador 'Fixo' na lista de registros
- [ ] Implementar geração automática de despesas recorrentes
- [ ] Exibir despesas recorrentes na gestão financeira

## Personalização de Cores
- [x] Criar tela de personalização de cores
- [x] Permitir escolher cor primária do tema
- [x] Salvar preferências de cores
- [x] Implementar 8 paletas predefinidas
- [x] Permitir edição de cores individuais
- [x] Adicionar link nas configurações

## Página de Acesso Principal
- [x] Criar tela de splash/boas-vindas com logo
- [x] Exibir nome da barbearia na tela inicial
- [x] Implementar botão de entrar/acessar
- [x] Configurar como tela inicial do app (index.tsx)
- [x] Redirecionar para login após clicar em entrar

## Login Social (Google e Apple)
- [x] Implementar botão de login com Google
- [x] Implementar botão de login com Apple (iOS)
- [x] Configurar fluxo de autenticação OAuth
- [x] Vincular conta social ao perfil do usuário
- [x] Manter opção de login por PIN como alternativa

## Correção de Acesso e Logout
- [x] Verificar e corrigir fluxo de acesso na tela inicial
- [x] Adicionar botão de sair/logout no aplicativo
- [x] Garantir que o botão "Entrar no Sistema" funcione corretamente

## Melhorias Solicitadas
- [x] Ajustar saída do sistema para retornar à página de login
- [x] Criar seção de cadastro de barbeiros dedicada (já existe em Equipe > Novo Barbeiro)
- [x] Corrigir personalização de cores para funcionar efetivamente (aplicação em tempo real)
- [x] Melhorar horário de funcionamento com dias da semana diferenciados
- [x] Criar tela dedicada para configuração de horários por dia
- [x] Adicionar suporte a fins de semana e feriados

## Sistema de Backup em Nuvem
- [x] Criar serviço de backup com exportação de dados em JSON
- [x] Implementar importação/restauração de backup
- [x] Criar tela de gerenciamento de backups
- [x] Adicionar backup automático periódico (diário/semanal/mensal)
- [x] Exibir histórico de backups salvos
- [x] Permitir download do arquivo de backup
- [x] Restaurar backup do histórico
- [x] Excluir backups antigos


## Integração com Google Drive
- [x] Pesquisar e configurar autenticação OAuth com Google Drive
- [x] Criar serviço de integração com Google Drive API
- [x] Implementar upload de backups para o Drive
- [x] Implementar download/restauração de backups do Drive
- [x] Adicionar opção de sincronização automática
- [x] Atualizar tela de backup com opções de Google Drive
- [x] Exibir lista de backups salvos no Drive
- [x] Permitir conectar/desconectar conta Google


## Revisão Geral do Aplicativo
- [x] Verificar e corrigir erros de "text node" no console (erro de renderização web - não afeta funcionalidade)
- [x] Revisar fluxo de login e autenticação
- [x] Verificar navegação entre abas
- [x] Testar funcionalidades de agendamento
- [x] Verificar gestão de clientes
- [x] Testar gestão de barbeiros e serviços
- [x] Verificar módulo financeiro
- [x] Testar sistema de backup
- [x] Verificar configurações gerais
- [x] Corrigir inconsistências de UI/UX (aspas não escapadas corrigidas)


## Módulo de Múltiplas Unidades
- [x] Definir tipos e interfaces para unidades (BarbershopUnit)
- [x] Criar serviço de gerenciamento de unidades (units.ts)
- [x] Implementar tela de listagem de unidades
- [x] Criar tela de seleção de unidade ativa
- [x] Implementar cadastro e edição de unidades
- [x] Criar dashboard consolidado para proprietário
- [x] Adaptar contexto de dados para filtrar por unidade
- [x] Implementar troca de unidade ativa
- [x] Adicionar relatórios comparativos entre unidades
- [x] Permitir visualização de métricas consolidadas


## Sistema de Metas por Unidade
- [x] Definir tipos para metas (UnitGoal, GoalProgress)
- [x] Criar serviço de gerenciamento de metas (goals.ts)
- [x] Implementar tela de definição de metas por unidade
- [x] Criar dashboard de acompanhamento de metas
- [x] Adicionar indicador visual de progresso (barra, percentual)
- [x] Integrar metas no dashboard consolidado
- [x] Exibir alertas quando meta estiver próxima ou atingida
- [x] Permitir histórico de metas anteriores
- [x] Calcular projeção de atingimento baseado no ritmo atual


## Módulo de Controle de Estoque
- [x] Definir tipos para produtos e movimentações
- [x] Criar serviço de gerenciamento de estoque (inventory.ts)
- [x] Implementar tela de listagem de produtos
- [x] Criar tela de cadastro de novo produto
- [x] Criar tela de edição de produto
- [x] Implementar movimentações de estoque (entrada/saída)
- [x] Criar dashboard de estoque com alertas
- [x] Adicionar alertas de estoque baixo
- [x] Exibir histórico de movimentações
- [x] Calcular valor total em estoquetoque
- [ ] Permitir transferência entre unidades


## Correção de Botões de Voltar
- [x] Verificar e corrigir botões de voltar nas telas de estoque
- [x] Verificar e corrigir botões de voltar nas telas de unidades
- [x] Verificar e corrigir botões de voltar nas telas de metas
- [x] Verificar e corrigir botões de voltar nas demais telas
- [x] Garantir navegação consistente em todo o aplicativo


## Revisão de Links e Geradores
- [x] Verificar link de agendamento enviado para clientes
- [x] Revisar links de compartilhamento WhatsApp
- [x] Verificar links de indicações
- [x] Revisar geradores de relatórios PDF
- [x] Verificar links de backup/exportação
- [x] Garantir que todos os links funcionem corretamente
- [x] Criar biblioteca de deep links centralizada
- [x] Melhorar mensagens de compartilhamento


## Rastreamento de Conversões
- [x] Definir tipos para eventos de rastreamento
- [x] Criar serviço de analytics (lib/analytics.ts)
- [x] Implementar captura de origem nos agendamentos online
- [x] Rastrear conversões de links de indicação
- [x] Rastrear conversões de links de WhatsApp
- [x] Criar dashboard de métricas de conversão
- [x] Exibir taxa de conversão por canal
- [x] Calcular ROI de campanhas de indicação
- [x] Adicionar gráficos de tendência de conversões
- [x] Criar tela de criação de links rastreáveis
- [x] Exibir top indicadores
- [x] Permitir filtrar por período (7d, 30d, 90d)


## Sistema de Testes A/B
- [x] Definir tipos para testes A/B (ABTest, ABVariant, ABResult)
- [x] Criar serviço de gerenciamento de testes (ab-testing.ts)
- [x] Implementar distribuição aleatória de variantes
- [x] Criar tela de criação de novo teste A/B
- [x] Permitir personalizar texto do botão de agendamento
- [x] Permitir personalizar cores e aparência
- [x] Criar dashboard de resultados dos testes
- [x] Exibir taxa de conversão por variante
- [x] Calcular significância estatística (p-value, intervalo de confiança)
- [x] Permitir declarar vencedor e encerrar teste
- [x] Adicionar templates de variantes predefinidos (Urgência, Benefício, Prova Social, etc.)


## Notificações de Testes A/B
- [ ] Definir tipos para## Notificações de Testes A/B
- [x] Criar serviço de monitoramento de testes A/B
- [x] Implementar verificação automática de significância estatística
- [x] Enviar notificação push quando teste atingir significância
- [x] Notificar marcos de impressões (100, 500, 1000, 5000)
- [x] Enviar alerta quando p-value < 0.05
- [x] Incluir detalhes do teste na notificação (variante vencedora, taxa de conversão)
- [x] Adicionar configurações de notificações de testes A/B
- [x] Criar tela de histórico de notificações
- [x] Permitir ativar/desativar notificações por tipo

## Preparação para Publicação e Venda
- [x] Definir package definitivo (br.com.barberpro.app)
- [x] Configurar versionCode crescente para atualizações
- [x] Revisar e remover permissões desnecessárias (blockedPermissions configurado)
- [x] Criar Política de Privacidade (LGPD) - docs/POLITICA_PRIVACIDADE.md
- [x] Criar Termos de Uso - docs/TERMOS_DE_USO.md
- [x] Criar guia de publicação - docs/GUIA_PUBLICACAO.md
- [x] Criar descrição do app para lojas
- [ ] Preparar screenshots para lojas (Google Play/App Store)
- [ ] Configurar build AAB para Google Play
- [ ] Implementar Firebase Crashlytics para monitoramento
- [ ] Criar página de suporte/contato
- [ ] Hospedar Política de Privacidade e Termos em URL pública


## Telas de Documentos Jurídicos
- [x] Criar tela de Política de Privacidade
- [x] Criar tela de Termos de Uso
- [x] Adicionar links nas configurações do app
- [x] Adicionar seção "Legal" no menu Mais


## Sistema de Aceite de Termos
- [x] Criar serviço de gerenciamento de consentimento
- [x] Implementar tela de aceite de termos obrigatória
- [x] Armazenar data e versão do aceite
- [x] Integrar verificação no fluxo inicial do app
- [x] Permitir visualizar termos antes de aceitar
- [x] Exigir novo aceite quando termos forem atualizados


## Tela Sobre o App
- [x] Criar tela com informações da versão
- [x] Adicionar changelog com histórico de atualizações
- [x] Incluir créditos da equipe
- [x] Adicionar link na seção Legal do menu Mais
- [x] Exibir tecnologias utilizadas
- [x] Adicionar contato e suporte
- [x] Mostrar data do aceite dos termos


## Revisão Completa do Aplicativo
- [ ] Verificar erros de TypeScript
- [ ] Executar todos os testes unitários
- [ ] Verificar logs de erro do servidor
- [ ] Corrigir problemas encontrados
- [ ] Validar funcionamento de todas as telas

## Perfil Completo do Barbeiro
- [ ] Criar tela de perfil do barbeiro com foto, especialidades e avaliações


## Perfil Completo do Barbeiro
- [x] Criar tela de perfil completo do barbeiro com foto, bio e especialidades
- [x] Adicionar campo de especialidades ao tipo Barber (corte_masculino, barba, degradê, etc.)
- [x] Adicionar campo de anos de experiência ao tipo Barber
- [x] Adicionar campo de Instagram ao tipo Barber
- [x] Adicionar campo de biografia ao tipo Barber
- [x] Exibir estatísticas do barbeiro (atendimentos, clientes, avaliações)
- [x] Exibir avaliações detalhadas (qualidade, pontualidade, limpeza)
- [x] Exibir comentários recentes dos clientes
- [x] Exibir portfólio de fotos do barbeiro
- [x] Atualizar formulário de cadastro de barbeiro com novos campos
- [x] Atualizar formulário de edição de barbeiro com novos campos
- [x] Criar testes unitários para cálculos de avaliações
