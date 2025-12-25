import { Client, PointsTransaction } from '@/types';

/**
 * Verifica se o cliente está no mês de aniversário
 */
export const isClientBirthdayMonth = (client: Client): boolean => {
  if (!client.birthDate) return false;
  
  const today = new Date();
  const birthDate = new Date(client.birthDate + 'T12:00:00');
  
  return birthDate.getMonth() === today.getMonth();
};

/**
 * Verifica se é o dia exato do aniversário do cliente
 */
export const isClientBirthdayToday = (client: Client): boolean => {
  if (!client.birthDate) return false;
  
  const today = new Date();
  const birthDate = new Date(client.birthDate + 'T12:00:00');
  
  return (
    birthDate.getMonth() === today.getMonth() &&
    birthDate.getDate() === today.getDate()
  );
};

/**
 * Verifica se o cliente já recebeu o bônus de aniversário este ano
 */
export const hasReceivedBirthdayBonusThisYear = (client: Client): boolean => {
  const currentYear = new Date().getFullYear();
  return client.birthdayBonusYear === currentYear;
};

/**
 * Verifica se o cliente pode receber o bônus de aniversário
 */
export const canReceiveBirthdayBonus = (client: Client): boolean => {
  return (
    isClientBirthdayMonth(client) &&
    !hasReceivedBirthdayBonusThisYear(client)
  );
};

/**
 * Calcula a idade do cliente
 */
export const getClientAge = (client: Client): number | null => {
  if (!client.birthDate) return null;
  
  const today = new Date();
  const birthDate = new Date(client.birthDate + 'T12:00:00');
  
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

/**
 * Formata a data de aniversário para exibição
 */
export const formatBirthday = (birthDate: string): string => {
  const date = new Date(birthDate + 'T12:00:00');
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
};

/**
 * Formata a data de aniversário curta
 */
export const formatBirthdayShort = (birthDate: string): string => {
  const date = new Date(birthDate + 'T12:00:00');
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

/**
 * Retorna os dias até o próximo aniversário
 */
export const getDaysUntilBirthday = (client: Client): number | null => {
  if (!client.birthDate) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const birthDate = new Date(client.birthDate + 'T12:00:00');
  const nextBirthday = new Date(
    today.getFullYear(),
    birthDate.getMonth(),
    birthDate.getDate()
  );
  
  // Se já passou este ano, pega o do próximo ano
  if (nextBirthday < today) {
    nextBirthday.setFullYear(nextBirthday.getFullYear() + 1);
  }
  
  const diffTime = nextBirthday.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
};

/**
 * Retorna os clientes que fazem aniversário no mês atual
 */
export const getBirthdayClientsThisMonth = (clients: Client[]): Client[] => {
  return clients.filter((client) => isClientBirthdayMonth(client));
};

/**
 * Retorna os clientes que fazem aniversário hoje
 */
export const getBirthdayClientsToday = (clients: Client[]): Client[] => {
  return clients.filter((client) => isClientBirthdayToday(client));
};

/**
 * Retorna os clientes que podem receber bônus de aniversário
 */
export const getClientsEligibleForBirthdayBonus = (clients: Client[]): Client[] => {
  return clients.filter((client) => canReceiveBirthdayBonus(client));
};

/**
 * Verifica se o cliente recebeu bônus de aniversário em transações
 */
export const hasBirthdayBonusTransaction = (
  transactions: PointsTransaction[],
  clientId: string,
  year: number
): boolean => {
  return transactions.some(
    (t) =>
      t.clientId === clientId &&
      t.type === 'birthday' &&
      new Date(t.createdAt).getFullYear() === year
  );
};

/**
 * Retorna o total de pontos de bônus de aniversário ganhos pelo cliente
 */
export const getTotalBirthdayBonusPoints = (
  transactions: PointsTransaction[],
  clientId: string
): number => {
  return transactions
    .filter((t) => t.clientId === clientId && t.type === 'birthday')
    .reduce((sum, t) => sum + t.points, 0);
};

/**
 * Gera mensagem de parabéns personalizada
 */
export const generateBirthdayMessage = (
  client: Client,
  bonusPoints: number,
  barbershopName: string
): string => {
  const age = getClientAge(client);
  const ageText = age ? ` pelos seus ${age} anos` : '';
  
  return `🎂 Parabéns${ageText}, ${client.name}!\n\nA ${barbershopName} deseja um feliz aniversário e presenteia você com ${bonusPoints} pontos de fidelidade!\n\nAproveite seus pontos em sua próxima visita.`;
};

/**
 * Retorna estatísticas de aniversários
 */
export const getBirthdayStats = (clients: Client[]) => {
  const today = new Date();
  const currentMonth = today.getMonth();
  
  const birthdaysThisMonth = clients.filter((c) => {
    if (!c.birthDate) return false;
    const birthDate = new Date(c.birthDate + 'T12:00:00');
    return birthDate.getMonth() === currentMonth;
  });
  
  const birthdaysToday = clients.filter((c) => {
    if (!c.birthDate) return false;
    const birthDate = new Date(c.birthDate + 'T12:00:00');
    return (
      birthDate.getMonth() === currentMonth &&
      birthDate.getDate() === today.getDate()
    );
  });
  
  const clientsWithBirthdate = clients.filter((c) => c.birthDate);
  
  return {
    totalWithBirthdate: clientsWithBirthdate.length,
    birthdaysThisMonth: birthdaysThisMonth.length,
    birthdaysToday: birthdaysToday.length,
    percentageWithBirthdate: clients.length > 0
      ? Math.round((clientsWithBirthdate.length / clients.length) * 100)
      : 0,
  };
};
