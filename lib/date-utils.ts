// Utilitários de formatação de data no padrão DD/MM/AAAA

/**
 * Formata uma data ISO string para DD/MM/AAAA
 */
export function formatDateBR(dateString: string | null | undefined): string {
  if (!dateString) return '--/--/----';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '--/--/----';
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formata uma data ISO string para DD/MM/AAAA HH:mm
 */
export function formatDateTimeBR(dateString: string): string {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Formata uma data ISO string para "dia da semana, DD/MM/AAAA"
 */
export function formatDateWithDayBR(dateString: string): string {
  const date = new Date(dateString);
  const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${days[date.getDay()]}, ${day}/${month}/${year}`;
}

/**
 * Formata uma data Date object para DD/MM/AAAA
 */
export function formatDateObjectBR(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formata uma data Date object para "dia da semana, DD/MM/AAAA"
 */
export function formatDateObjectWithDayBR(date: Date): string {
  const days = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${days[date.getDay()]}, ${day}/${month}/${year}`;
}

/**
 * Retorna a data atual formatada como DD/MM/AAAA
 */
export function getTodayBR(): string {
  return formatDateObjectBR(new Date());
}

/**
 * Retorna a data atual formatada como "dia da semana, DD/MM/AAAA"
 */
export function getTodayWithDayBR(): string {
  return formatDateObjectWithDayBR(new Date());
}
