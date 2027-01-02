import type { Ideia } from '../conteudo/tipos';

/** Três ideias de assuntos diferentes, sem repetir as que já apareceram. `acaso` devolve de 0 a 1. */
export function sorteiaIdeias(todas: Ideia[], vistas: ReadonlySet<string>, acaso: () => number = Math.random): Ideia[] {
  const mistura = <T>(l: T[]) => l.map((x) => [acaso(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const novas = mistura(todas.filter((i) => !vistas.has(i.text))), resto = mistura(todas.filter((i) => vistas.has(i.text)));
  const saida: Ideia[] = [];
  for (const lista of [novas, resto])
    for (const exige of [true, false])
      for (const i of lista) if (saida.length < 3 && !saida.includes(i) && !(exige && saida.some((s) => s.category === i.category))) saida.push(i);
  return saida;
}
