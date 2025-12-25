import { InstagramAnalysis } from '@/types';

// Função para extrair username do Instagram de diferentes formatos
export function extractInstagramUsername(input: string): string | null {
  if (!input) return null;
  
  // Remove espaços
  input = input.trim();
  
  // Se já é um username simples (com ou sem @)
  if (input.startsWith('@')) {
    return input.substring(1).toLowerCase();
  }
  
  // Se é uma URL do Instagram
  const urlMatch = input.match(/instagram\.com\/([a-zA-Z0-9_.]+)/);
  if (urlMatch) {
    return urlMatch[1].toLowerCase();
  }
  
  // Se é apenas o username
  if (/^[a-zA-Z0-9_.]+$/.test(input)) {
    return input.toLowerCase();
  }
  
  return null;
}

// Função para gerar URL do perfil do Instagram
export function getInstagramProfileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}

// Função para gerar URL da foto de perfil (placeholder - Instagram não permite acesso direto)
export function getInstagramAvatarUrl(username: string): string {
  // Como o Instagram não permite acesso direto às fotos de perfil sem API,
  // usamos um serviço de avatar genérico baseado no username
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=E1306C&color=fff&size=200`;
}

// Tipos de estilo que a IA pode identificar
export const STYLE_TYPES = [
  'Clássico',
  'Moderno',
  'Despojado',
  'Elegante',
  'Esportivo',
  'Urbano',
  'Minimalista',
  'Ousado',
  'Tradicional',
  'Contemporâneo',
] as const;

// Tipos de corte sugeridos
export const HAIRCUT_SUGGESTIONS = [
  'Degradê',
  'Undercut',
  'Pompadour',
  'Fade',
  'Crew Cut',
  'Buzz Cut',
  'Slick Back',
  'Textured Crop',
  'Man Bun',
  'Side Part',
  'Mullet Moderno',
  'Corte Clássico',
] as const;

// Análise mock para demonstração (sem acesso real à API do Instagram)
export function generateMockAnalysis(username: string): InstagramAnalysis {
  // Gerar análise baseada no hash do username para consistência
  const hash = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const styleIndex = hash % STYLE_TYPES.length;
  const secondStyleIndex = (hash + 3) % STYLE_TYPES.length;
  
  const styles = [
    STYLE_TYPES[styleIndex],
    STYLE_TYPES[secondStyleIndex],
  ];
  
  const suggestionsCount = 2 + (hash % 3);
  const suggestions: string[] = [];
  for (let i = 0; i < suggestionsCount; i++) {
    const idx = (hash + i * 7) % HAIRCUT_SUGGESTIONS.length;
    if (!suggestions.includes(HAIRCUT_SUGGESTIONS[idx])) {
      suggestions.push(HAIRCUT_SUGGESTIONS[idx]);
    }
  }
  
  const notes = [
    `Baseado no perfil @${username}, identificamos um estilo ${styles[0].toLowerCase()} com toques de ${styles[1].toLowerCase()}.`,
    `O cliente parece valorizar uma aparência bem cuidada e atual.`,
    `Recomendamos discutir as opções de corte sugeridas durante o atendimento.`,
  ];
  
  return {
    styles,
    suggestedHaircuts: suggestions,
    notes: notes.join(' '),
    analyzedAt: new Date().toISOString(),
    confidence: 0.7 + (hash % 30) / 100, // 0.70 - 0.99
  };
}

// Função para formatar a análise para exibição
export function formatAnalysisForDisplay(analysis: InstagramAnalysis): string {
  const lines = [
    `**Estilos identificados:** ${analysis.styles.join(', ')}`,
    `**Cortes sugeridos:** ${analysis.suggestedHaircuts.join(', ')}`,
    `**Observações:** ${analysis.notes}`,
    `**Confiança:** ${Math.round(analysis.confidence * 100)}%`,
  ];
  
  return lines.join('\n\n');
}

// Função para verificar se a análise está desatualizada (mais de 30 dias)
export function isAnalysisOutdated(analysis: InstagramAnalysis): boolean {
  const analyzedDate = new Date(analysis.analyzedAt);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  return analyzedDate < thirtyDaysAgo;
}
