// A única porta para o localStorage. As chaves shun_v2.* são do app antigo também: nome e formato não mudam.
type Tipo = 'object' | 'array' | 'boolean' | 'number' | 'string';

/** Nome no backup: [chave no aparelho, tipo esperado]. */
export const CHAVES = {
  progress: ['shun_v2.progress', 'object'],
  notes: ['shun_v2.notes', 'object'],
  favorites: ['shun_v2.favorites', 'array'],
  highlights: ['shun_v2.highlights', 'object'],
  settings: ['shun_v2.settings', 'object'],
  bombUseful: ['shun_v2.bombUseful', 'object'],
  links: ['shun_v2.links', 'object'],
  goals: ['shun_v2.goals', 'array'],
  bases: ['shun_v2.bases', 'array'],
  matches: ['shun_v2.matches', 'array'],
  medals: ['shun_v2.medals', 'array'],
  myIdentity: ['shun_v2.myIdentity', 'object'],
  crew: ['shun_v2.crew', 'array'],
  crews: ['shun_v2.crews', 'array'],
  userLines: ['shun_v2.userLines', 'array'],
  suggestedLine: ['shun_v2.suggestedLine', 'object'],
  dailySugg: ['shun_v2.dailySugg', 'object'],
  onboardingSkatistasDone: ['shun_v2.onboardingSkatistasDone', 'boolean'],
  swipeHintShown: ['shun_v2.swipeHintShown', 'boolean'],
  unlockedBots: ['shun_v2.unlockedBots', 'array'],
  dicasExpanded: ['shun_v2.dicasExpanded', 'object'],
  sfx: ['shun_v2.sfx', 'number'],
  eq: ['shun_v2.eq', 'object'],
  pessoa: ['shun_v3.pessoa', 'object'],
  tema: ['shun_v3.tema', 'string'],
} as const satisfies Record<string, readonly [string, Tipo]>;
export type Nome = keyof typeof CHAVES;
export const NOMES = Object.keys(CHAVES) as Nome[];

/** Fora do backup: os arquivos de vídeo ficam no IndexedDB. */
export const CHAVE_DOS_VIDEOS = 'shun_v2.videosMeta';

export const tipoDe = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);

/* ---------- avisos e mudanças ---------- */

type Ouvinte = () => void;
const ouvintes = new Set<Ouvinte>(), avisos = new Set<(texto: string) => void>(), jaAvisou = new Set<string>();
export const aoMudar = (f: Ouvinte) => (ouvintes.add(f), () => void ouvintes.delete(f));
export const aoAvisar = (f: (texto: string) => void) => (avisos.add(f), () => void avisos.delete(f));
export const avisa = (texto: string) => avisos.forEach((f) => f(texto));
export const mudou = () => ouvintes.forEach((f) => f());
function avisaUmaVez(motivo: string, texto: string) {
  if (jaAvisou.has(motivo)) return;
  jaAvisou.add(motivo);
  // espera a tela nascer, senão ninguém ouve
  setTimeout(() => avisa(texto), 0);
}

/* ---------- ler e gravar ---------- */

/** O texto cru guardado, ou null se não há nada ou o aparelho bloqueou. */
export function cru(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    avisaUmaVez('bloqueado', 'O navegador bloqueou a memória do app. O que você marcar agora não fica guardado.');
    return null;
  }
}

export function gravaCru(chave: string, texto: string | null): boolean {
  try {
    if (texto === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, texto);
    return true;
  } catch {
    return false;
  }
}

/** Lê uma chave. Texto estragado ou de outro tipo conta como vazio. */
export function leChave<T>(chave: string, tipo: Tipo, vazio: T): T {
  const texto = cru(chave);
  if (texto === null) return vazio;
  try {
    const valor: unknown = JSON.parse(texto);
    if (valor === null) return vazio;
    if (tipoDe(valor) === tipo) return valor as T;
  } catch {
    // cai no aviso abaixo
  }
  avisaUmaVez(chave, 'Uma parte dos seus dados não abriu. O resto continua funcionando.');
  return vazio;
}

/** Grava uma chave e avisa a tela. Devolve false se não coube. */
export function gravaChave(chave: string, valor: unknown): boolean {
  const ok = gravaCru(chave, JSON.stringify(valor));
  if (!ok) avisa('Não deu para guardar: a memória do app está cheia ou bloqueada.');
  mudou();
  return ok;
}

export const le = <T>(nome: Nome, vazio: T): T => leChave(CHAVES[nome][0], CHAVES[nome][1], vazio);
export const grava = (nome: Nome, valor: unknown) => gravaChave(CHAVES[nome][0], valor);
