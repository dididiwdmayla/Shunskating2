// Ordem, busca e filtro das manobras.
import type { Categoria, Manobra } from '../conteudo/tipos';

export type Familia = 'flat' | 'slides' | 'grinds' | 'manuais';
export const FAMILIAS: { id: Familia; nome: string }[] = [
  { id: 'flat', nome: 'Flat' },
  { id: 'slides', nome: 'Slides' },
  { id: 'grinds', nome: 'Grinds' },
  { id: 'manuais', nome: 'Manuais' },
];
const DE: Record<Categoria, Familia> = { flatground: 'flat', slides: 'slides', grinds: 'grinds', manuals: 'manuais', connected: 'manuais' };
export const familiaDe = (m: Manobra) => DE[m.category];

/** Flat, slides, grinds e manuais. Dentro da família, da mais fácil para a mais difícil. */
export const emOrdem = (manobras: Manobra[]) => {
  const lugar = (m: Manobra) => FAMILIAS.findIndex((f) => f.id === familiaDe(m)) * 10 + m.difficulty;
  return [...manobras].sort((a, b) => lugar(a) - lugar(b));
};

export const semAcento = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function filtra(manobras: Manobra[], familia: Familia | null, busca: string) {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  return manobras.filter((m) => {
    const texto = semAcento([m.name, m.id, ...m.tags].join(' '));
    return (!familia || familiaDe(m) === familia) && palavras.every((p) => texto.includes(p));
  });
}

/** Anterior e próxima da mesma família, dando a volta no fim. */
export function vizinhas(manobras: Manobra[], id: string) {
  const eu = manobras.find((m) => m.id === id);
  const irmas = eu ? emOrdem(manobras).filter((m) => familiaDe(m) === familiaDe(eu)) : [];
  const i = irmas.findIndex((m) => m.id === id);
  return { anterior: irmas.at(i - 1), proxima: irmas[(i + 1) % irmas.length] };
}
