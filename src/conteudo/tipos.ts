// O formato dos JSON desta pasta.
export type Categoria = 'flatground' | 'slides' | 'grinds' | 'manuals' | 'connected';
export interface Manobra {
  id: string;
  name: string;
  /** nome para os lugares apertados */
  curto?: string;
  category: Categoria;
  difficulty: number;
  hasSides?: boolean;
  noStanceVariations?: boolean;
  prerequisites: string[];
  tags: string[];
  tutorialUrl?: string;
  tutorialUrlAlt?: string;
  /** tem texto longo em leitura.json */
  leitura?: boolean;
}
export interface Cola {
  frase: string;
  erro: string;
  conserto: string;
  treino: string;
  sintomas?: [string, string][];
  passos?: string[];
}
export interface Ideia {
  category: string;
  text: string;
}
export interface Secao {
  id: string;
  title: string;
  summary: string;
  content: string;
  resumo: string[];
}
export type LadoId = 'fs' | 'bs';
export type Base = 'regular' | 'goofy';
export type Postura = 'regular' | 'switch' | 'fakie' | 'nollie';
