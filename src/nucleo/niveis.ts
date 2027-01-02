// Os seis níveis e as tintas de cada um.
export const NIVEIS = ['não tentei', 'tentei', 'caí mas landei', 'landei limpo', 'consistente', 'dominado'] as const;
export const TINTAS = ['madeira crua', 'preto', 'vermelho', 'a cor da família', 'branco', 'fundo e verniz'] as const;
export type Nivel = 0 | 1 | 2 | 3 | 4 | 5;
export type Progresso = Record<string, Record<string, number>>;

/** Qualquer número guardado vira um nível válido. */
export const comoNivel = (v: unknown): Nivel => (typeof v === 'number' && v > 0 ? Math.min(5, Math.round(v)) : 0) as Nivel;

/** A chave de uma variação: `regular`, `switch|bs`... */
export const chaveDaVariacao = (postura: string, lado?: string) => (lado ? `${postura}|${lado}` : postura);

const valores = (progresso: Progresso, id: string) => Object.values(progresso[id] ?? {}).filter((v) => typeof v === 'number');

/** O nível que o shape mostra na parede: o maior entre todas as variações. */
export const nivelMostrado = (progresso: Progresso, id: string): Nivel => comoNivel(Math.max(0, ...valores(progresso, id)));

/** A média das variações. É ela que decide a sugestão do dia. */
export function nivelMedio(progresso: Progresso, id: string): number {
  const v = valores(progresso, id);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
}

/** Os arquivos de tinta de um nível, de baixo para cima. */
export const camadas = (nivel: number) => (['branco', 'cor', 'vermelho', 'preto'] as const).filter((_, i) => nivel >= 4 - i);

/** Quantos shapes há em cada nível. */
export function contaPorNivel(progresso: Progresso, ids: string[]): number[] {
  const conta = [0, 0, 0, 0, 0, 0];
  for (const id of ids) conta[nivelMostrado(progresso, id)]++;
  return conta;
}
