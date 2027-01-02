// Ler e mudar os dados da pessoa, sem a tela saber onde eles ficam.
import type { Base, LadoId, Postura } from '../conteudo/tipos';
import { chaveDaVariacao, comoNivel, type Nivel, type Progresso } from '../nucleo/niveis';
import { diaDe, sugestaoDoDia, type Sugestao } from '../nucleo/sugestao';
import { CHAVE_DOS_VIDEOS, grava, le, leChave, tipoDe } from './chaves';

/** Uma variação da manobra: cada uma tem nível, nota, links e vídeos próprios. */
export interface Variacao {
  id: string;
  postura: Postura;
  lado?: LadoId;
}
const chaveInteira = (v: Variacao) => `${v.id}|${chaveDaVariacao(v.postura, v.lado)}`;

/* ---------- progresso ---------- */

export function progresso(): Progresso {
  const tudo = le<Progresso>('progress', {});
  // uma manobra estragada no meio não leva as outras junto
  return Object.fromEntries(Object.entries(tudo).filter(([, v]) => tipoDe(v) === 'object'));
}
export const nivelDe = (v: Variacao): Nivel => comoNivel(progresso()[v.id]?.[chaveDaVariacao(v.postura, v.lado)]);
export function mudaNivel(v: Variacao, nivel: Nivel) {
  const tudo = progresso();
  tudo[v.id] = { ...tudo[v.id], [chaveDaVariacao(v.postura, v.lado)]: nivel };
  return grava('progress', tudo);
}

/* ---------- notas, favoritas, links e ideias ---------- */

type Textos = Record<string, Record<string, string>>;
export const nota = (v: Variacao) => le<Textos>('notes', {})[v.id]?.[chaveDaVariacao(v.postura, v.lado)] ?? '';
export function mudaNota(v: Variacao, texto: string) {
  const tudo = le<Textos>('notes', {}), daManobra = { ...tudo[v.id] }, chave = chaveDaVariacao(v.postura, v.lado);
  if (texto) daManobra[chave] = texto;
  else delete daManobra[chave];
  if (Object.keys(daManobra).length) tudo[v.id] = daManobra;
  else delete tudo[v.id];
  return grava('notes', tudo);
}

export const favoritas = () => le<string[]>('favorites', []);
export function alternaFavorita(id: string) {
  const f = favoritas();
  return grava('favorites', f.includes(id) ? f.filter((x) => x !== id) : [...f, id]);
}

export interface Link {
  id?: string;
  url: string;
  title: string;
  addedAt: string;
}
type Links = Record<string, Link[]>;
const novoId = (tipo: string) => `${tipo}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
export const links = (v: Variacao) => le<Links>('links', {})[chaveInteira(v)] ?? [];
export function poeLink(v: Variacao, url: string, titulo: string) {
  const link: Link = { id: novoId('lnk'), url, title: titulo || url, addedAt: new Date().toISOString() };
  return grava('links', { ...le<Links>('links', {}), [chaveInteira(v)]: [...links(v), link] });
}
export function tiraLink(v: Variacao, link: Link) {
  const tudo = le<Links>('links', {}), chave = chaveInteira(v);
  // link salvo por uma versão antiga pode não ter id
  tudo[chave] = (tudo[chave] ?? []).filter((l) => (link.id ? l.id !== link.id : l.url !== link.url || l.addedAt !== link.addedAt));
  if (!tudo[chave].length) delete tudo[chave];
  return grava('links', tudo);
}

export const ideiasUteis = (id: string) => le<Record<string, string[]>>('bombUseful', {})[id] ?? [];
export function alternaIdeia(id: string, texto: string) {
  const tudo = le<Record<string, string[]>>('bombUseful', {}), lista = ideiasUteis(id);
  tudo[id] = lista.includes(texto) ? lista.filter((t) => t !== texto) : [...lista, texto];
  if (!tudo[id].length) delete tudo[id];
  return grava('bombUseful', tudo);
}

/* ---------- vídeos: só a lista. O arquivo está em videos.ts ---------- */

export interface Video {
  id: string;
  trickId: string;
  stance: string;
  side: string | null;
  sizeBytes: number;
  mimeType: string;
  durationSec: number | null;
  addedAt: string;
}
export type ListaDeVideos = Record<string, Video[]>;
export const todosOsVideos = () => leChave<ListaDeVideos>(CHAVE_DOS_VIDEOS, 'object', {});
export const videos = (v: Variacao) => todosOsVideos()[chaveInteira(v)] ?? [];
export { chaveInteira, novoId };

/* ---------- sugestão do dia ---------- */

/** A sugestão de hoje: a guardada, se for de hoje, ou uma nova. */
export const hoje = (manobras: { id: string; prerequisites: string[] }[], agora = new Date()): Sugestao =>
  sugestaoDoDia(manobras, progresso(), le<Sugestao | null>('dailySugg', null), diaDe(agora));
/** Guarda a sugestão, para ela não mudar até amanhã. */
export function fixaSugestao(s: Sugestao) {
  const guardada = le<Sugestao | null>('dailySugg', null);
  if (s.trickIds.length && guardada?.trickIds?.join() + String(guardada?.date) !== s.trickIds.join() + s.date) grava('dailySugg', s);
}

/* ---------- a pessoa e as escolhas dela ---------- */

export interface Pessoa {
  base?: Base;
  viuAbertura?: boolean;
}
export const pessoa = () => le<Pessoa>('pessoa', {});
export const mudaPessoa = (p: Pessoa) => grava('pessoa', { ...pessoa(), ...p });
export const ehGoofy = () => pessoa().base === 'goofy';

const DA_PESSOA = [
  'progress', 'notes', 'favorites', 'highlights', 'bombUseful', 'links', 'goals', 'bases', 'matches', 'medals',
  'myIdentity', 'crew', 'crews', 'userLines', 'onboardingSkatistasDone', 'unlockedBots',
] as const;
/** Já tem alguma coisa da pessoa aqui? O que o app grava sozinho, como a sugestão do dia, não conta. */
export function temDados() {
  const cheio = (v: unknown) => (v && typeof v === 'object' ? Object.keys(v).length > 0 : Boolean(v));
  return DA_PESSOA.some((n) => cheio(le<unknown>(n, null))) || cheio(todosOsVideos());
}

export type Tema = 'aparelho' | 'dia' | 'noite';
export const tema = () => le<Tema>('tema', 'aparelho');
export const mudaTema = (t: Tema) => grava('tema', t);

interface Ajustes {
  audioEnabled: boolean;
  reducedMotion: boolean;
}
const ajustes = () => le<Ajustes>('settings', { audioEnabled: true, reducedMotion: false });
export const movimentoReduzido = () => Boolean(ajustes().reducedMotion);
export const mudaMovimentoReduzido = (v: boolean) => grava('settings', { ...ajustes(), reducedMotion: v });
export const comSom = () => le<number>('sfx', 1) === 1;
export const mudaSom = (v: boolean) => grava('sfx', v ? 1 : 0);
