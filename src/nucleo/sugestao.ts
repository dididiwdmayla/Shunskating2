// A manobra de hoje. Mesma regra do app antigo: o sorteio depende só da data, então os dois mostram a mesma.
import { nivelMedio, type Progresso } from './niveis';

export interface Sugestao {
  date: string;
  trickIds: string[];
  attempts: Record<string, string>;
  recentIds?: string[];
}
interface Candidata {
  id: string;
  prerequisites?: string[];
}

export const diaDe = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

function semente(texto: string) {
  let h = 0;
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) >>> 0;
  return h;
}

/** Sorteio que dá sempre o mesmo resultado para a mesma semente (Mulberry32). */
function sorteio(s: number) {
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PESO = [1, 3, 5, 4];

/** Devolve a sugestão guardada, se for de hoje, ou sorteia outra. */
export function sugestaoDoDia(manobras: Candidata[], progresso: Progresso, guardada: Sugestao | null, hoje: string): Sugestao {
  if (guardada?.date === hoje && guardada.trickIds?.length) return guardada;
  const nivel = (id: string) => nivelMedio(progresso, id), recentes = guardada?.recentIds ?? [], attempts = guardada?.attempts ?? {};
  // fica de fora o que já está consistente e o que ainda não tem nenhum pré-requisito andando
  const pode = manobras.filter((m) => nivel(m.id) < 4 && (!m.prerequisites?.length || m.prerequisites.some((p) => nivel(p) >= 2)));
  if (!pode.length) return { date: hoje, trickIds: [], attempts };

  let restam = pode.map((m) => ({ id: m.id, peso: Math.max(0.1, PESO[nivel(m.id)] - (recentes.includes(m.id) ? 2 : 0)) }));
  const rand = sorteio(semente(hoje)), trickIds: string[] = [];
  while (trickIds.length < 2 && restam.length) {
    let r = rand() * restam.reduce((s, x) => s + x.peso, 0);
    const sorteada = restam.find((x) => (r -= x.peso) <= 0) ?? restam[0];
    trickIds.push(sorteada.id);
    restam = restam.filter((x) => x !== sorteada);
  }
  return { date: hoje, trickIds, attempts, recentIds: [...recentes, ...trickIds].slice(-6) };
}
