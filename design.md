# BarberPro - Design do Aplicativo

## Visão Geral
Aplicativo de gestão completa para barbearias, focado em agendamentos, controle financeiro, comissionamento de barbeiros e distribuição de lucros. Interface mobile-first seguindo as diretrizes do Apple Human Interface Guidelines.

---

## Paleta de Cores

### Cores Principais
- **Primary (Azul Escuro)**: `#1E3A5F` - Cor principal para botões e elementos de destaque
- **Secondary (Dourado)**: `#C9A227` - Acentos e elementos premium
- **Background Light**: `#FFFFFF` - Fundo principal modo claro
- **Background Dark**: `#0D1B2A` - Fundo principal modo escuro
- **Surface Light**: `#F5F7FA` - Cards e superfícies modo claro
- **Surface Dark**: `#1B2838` - Cards e superfícies modo escuro
- **Success**: `#22C55E` - Confirmações e status positivos
- **Warning**: `#F59E0B` - Alertas e pendências
- **Error**: `#EF4444` - Erros e cancelamentos

### Tipografia
- Títulos: SF Pro Display Bold
- Corpo: SF Pro Text Regular
- Números/Valores: SF Pro Display Medium (monospace para valores)

---

## Lista de Telas

### 1. Home (Dashboard)
- Resumo financeiro do dia/semana/mês
- Próximos agendamentos
- Barbeiros ativos e disponibilidade
- Acesso rápido às principais funções

### 2. Agendamentos
- Calendário visual (dia/semana/mês)
- Lista de agendamentos do dia selecionado
- Botão flutuante para novo agendamento
- Filtro por barbeiro

### 3. Novo Agendamento
- Seleção de cliente (existente ou novo)
- Seleção de barbeiro
- Seleção de serviço(s)
- Seleção de data e horário
- Observações opcionais

### 4. Barbeiros
- Lista de barbeiros cadastrados
- Status (ativo/inativo)
- Percentual de comissão individual
- Acesso ao perfil detalhado

### 5. Perfil do Barbeiro
- Informações pessoais
- Configuração de comissão
- Histórico de atendimentos
- Relatório de ganhos

### 6. Serviços
- Lista de serviços oferecidos
- Preço de cada serviço
- Duração estimada
- Status (ativo/inativo)

### 7. Clientes
- Lista de clientes cadastrados
- Histórico de atendimentos por cliente
- Informações de contato

### 8. Financeiro
- Resumo de receitas e despesas
- Gráfico de faturamento
- Registro de atendimentos concluídos
- Filtros por período

### 9. Comissões
- Cálculo automático de comissões por barbeiro
- Período de apuração
- Status de pagamento (pendente/pago)
- Histórico de pagamentos

### 10. Distribuição de Lucros
- Lucro líquido do período
- Configuração de sócios/participantes
- Percentual de cada participante
- Cálculo automático de distribuição

### 11. Relatórios
- Relatório de faturamento
- Relatório por barbeiro
- Relatório por serviço
- Exportação de dados

### 12. Configurações
- Dados da barbearia
- Horário de funcionamento
- Configurações de notificação
- Backup de dados

---

## Fluxos Principais

### Fluxo de Agendamento
1. Usuário acessa aba "Agendamentos"
2. Toca no botão "+" para novo agendamento
3. Seleciona ou cadastra cliente
4. Escolhe barbeiro disponível
5. Seleciona serviço(s)
6. Escolhe data e horário disponível
7. Confirma agendamento
8. Sistema registra e notifica

### Fluxo de Atendimento Concluído
1. Barbeiro finaliza atendimento
2. Marca agendamento como "Concluído"
3. Sistema registra valor no financeiro
4. Comissão é calculada automaticamente
5. Dashboard atualiza métricas

### Fluxo de Fechamento de Comissões
1. Gestor acessa aba "Comissões"
2. Seleciona período de apuração
3. Sistema calcula comissões por barbeiro
4. Gestor revisa valores
5. Marca como "Pago"
6. Histórico é atualizado

### Fluxo de Distribuição de Lucros
1. Gestor acessa "Distribuição de Lucros"
2. Seleciona período
3. Sistema calcula lucro líquido (receita - despesas - comissões)
4. Aplica percentuais dos sócios
5. Exibe valores a distribuir
6. Gestor confirma distribuição

---

## Navegação (Tab Bar)

### Tabs Principais (5 abas)
1. **Home** - Dashboard com resumo geral
2. **Agenda** - Calendário e agendamentos
3. **Financeiro** - Controle de receitas e despesas
4. **Equipe** - Barbeiros e comissões
5. **Mais** - Configurações e relatórios

---

## Componentes Principais

### Cards de Resumo (Dashboard)
- Faturamento do dia
- Agendamentos do dia
- Comissões pendentes
- Lucro do período

### Card de Agendamento
- Nome do cliente
- Serviço(s)
- Horário
- Barbeiro responsável
- Status (confirmado/pendente/concluído)

### Card de Barbeiro
- Foto/Avatar
- Nome
- Especialidade
- % Comissão
- Status

### Gráficos
- Gráfico de barras (faturamento por dia/semana)
- Gráfico de pizza (distribuição por serviço)
- Gráfico de linha (evolução mensal)

---

## Interações e Feedback

### Ações com Feedback Háptico
- Confirmação de agendamento
- Conclusão de atendimento
- Pagamento de comissão
- Exclusão de registros

### Estados de Loading
- Skeleton screens para listas
- Spinner para ações de salvamento
- Pull-to-refresh em listas

### Confirmações
- Modal de confirmação para exclusões
- Toast para ações bem-sucedidas
- Alert para erros

---

## Armazenamento de Dados

### Dados Locais (AsyncStorage)
- Barbeiros cadastrados
- Serviços oferecidos
- Clientes
- Agendamentos
- Registros financeiros
- Configurações de comissão
- Configurações de distribuição de lucros

### Estrutura de Dados

```typescript
// Barbeiro
interface Barber {
  id: string;
  name: string;
  phone: string;
  email?: string;
  commissionRate: number; // percentual 0-100
  isActive: boolean;
  createdAt: string;
}

// Serviço
interface Service {
  id: string;
  name: string;
  price: number;
  duration: number; // minutos
  isActive: boolean;
}

// Cliente
interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  createdAt: string;
}

// Agendamento
interface Appointment {
  id: string;
  clientId: string;
  barberId: string;
  serviceIds: string[];
  date: string; // ISO date
  time: string; // HH:mm
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  totalPrice: number;
  notes?: string;
  createdAt: string;
}

// Registro Financeiro
interface FinancialRecord {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  appointmentId?: string;
  barberId?: string;
  date: string;
  createdAt: string;
}

// Comissão
interface Commission {
  id: string;
  barberId: string;
  period: string; // YYYY-MM
  totalSales: number;
  commissionRate: number;
  commissionAmount: number;
  status: 'pending' | 'paid';
  paidAt?: string;
}

// Sócio (para distribuição de lucros)
interface Partner {
  id: string;
  name: string;
  sharePercentage: number; // percentual 0-100
  isActive: boolean;
}

// Distribuição de Lucros
interface ProfitDistribution {
  id: string;
  period: string; // YYYY-MM
  totalRevenue: number;
  totalExpenses: number;
  totalCommissions: number;
  netProfit: number;
  distributions: {
    partnerId: string;
    amount: number;
  }[];
  status: 'calculated' | 'distributed';
  distributedAt?: string;
}
```

---

## Responsividade

### Mobile (Padrão)
- Layout otimizado para uso com uma mão
- Botões de ação no alcance do polegar
- Cards com tamanho adequado para toque

### Tablet
- Layout em duas colunas quando apropriado
- Sidebar opcional para navegação
- Mais informações visíveis por tela
