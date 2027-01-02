import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import bots from '../src/conteudo/bots.json';
import catalogo from '../src/conteudo/catalogo.json';
import colaJson from '../src/conteudo/cola.json';
import dicas from '../src/conteudo/dicas.json';
import game from '../src/conteudo/game-tricks.json';
import leitura from '../src/conteudo/leitura.json';
import tintas from '../src/conteudo/tintas.json';
import type { Cola, Manobra } from '../src/conteudo/tipos';
import { MANOBRAS as MOVIMENTO, temLado } from '../src/nucleo/movimento';

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ha = (p: string) => existsSync(new URL(`../${p}`, import.meta.url));
const arquivos = (pasta: string, fim: RegExp) => readdirSync(new URL(`../${pasta}`, import.meta.url), { recursive: true }).map(String).filter((f) => fim.test(f)).map((f) => `${pasta}/${f}`);

const manobras = catalogo.manobras as Manobra[], colas = colaJson.colas as unknown as Record<string, Cola>;
const porId = new Map(manobras.map((m) => [m.id, m]));

it('toda manobra tem movimento, com lado onde o catálogo diz', () => {
  expect(Object.keys(MOVIMENTO).sort()).toEqual(manobras.map((m) => m.id).sort());
  for (const m of manobras) expect(temLado(m.id), m.id).toBe(Boolean(m.hasSides));
});

it('toda manobra tem Cola inteira em cada lado, e toda Cola tem manobra', () => {
  const chaves = manobras.flatMap((m) => (m.hasSides ? [`${m.id}|fs`, `${m.id}|bs`] : [m.id]));
  expect(Object.keys(colas).sort()).toEqual(chaves.sort());
  for (const [k, c] of Object.entries(colas)) for (const campo of ['frase', 'erro', 'conserto', 'treino'] as const) expect(c[campo], `${k}: ${campo}`).toBeTruthy();
});

it('frase da Cola tem até 60 caracteres', () => {
  for (const [k, c] of Object.entries(colas)) expect([...c.frase].length, k).toBeLessThanOrEqual(60);
});

it('todo shape tem as quatro tintas, com a cor e o fundo da ficha', () => {
  const ficha = JSON.parse(ler('public/arte/shapes/shapes.json')).shapes as Record<string, { cor: string; fundo: string }>;
  const tokens = ler('src/tema/tokens.css'), cor = (nome: string) => tokens.match(new RegExp(`--${nome}: (#[0-9a-f]{6})`))?.[1];
  for (const m of manobras) {
    for (const t of ['preto', 'vermelho', 'cor', 'branco']) expect(ha(`public/arte/shapes/${m.id}/${t}.svg`), `${m.id}/${t}`).toBe(true);
    const nossa = (tintas as Record<string, { cor: string; fundo: string }>)[m.id], dela = ficha[m.id];
    expect([cor(nossa.cor), cor(nossa.fundo)], m.id).toEqual([dela.cor.toLowerCase(), dela.fundo.toLowerCase()]);
  }
});

it('toda manobra tem a imagem parada do 3D', () => {
  for (const m of manobras) for (const f of m.hasSides ? ['-fs', '-bs'] : ['']) expect(ha(`public/arte/paradas/${m.id}${f}.webp`), m.id + f).toBe(true);
});

it('pré-requisitos existem, sem id repetido entre catálogo e game', () => {
  for (const m of manobras) for (const p of m.prerequisites) expect(porId.has(p), `${m.id}: ${p}`).toBe(true);
  const ids = [...manobras, ...game.tricks].map((t) => t.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it('toda manobra de bot existe', () => {
  const todas = new Set([...manobras, ...game.tricks].map((t) => t.id));
  for (const b of bots.bots as { id: string; pool?: string[]; preferredTricks?: string[]; alwaysFirstTrick?: unknown }[])
    for (const id of [...(b.pool ?? []), ...(b.preferredTricks ?? []), b.alwaysFirstTrick]) if (typeof id === 'string') expect(todas.has(id), `${b.id}: ${id}`).toBe(true);
});

it('o catálogo sabe quem tem texto longo', () => {
  expect(manobras.filter((m) => m.leitura).map((m) => m.id).sort()).toEqual(Object.keys(leitura).sort());
});

it('toda seção de Dicas tem três linhas de resumo e a sua figura', () => {
  for (const s of dicas.sections) {
    expect(s.resumo, s.id).toHaveLength(3);
    expect(ha(`public/arte/dicas/${s.id}.webp`), s.id).toBe(true);
  }
});

it('nenhuma frase atribuída a skatista, nenhum emoji', () => {
  const conteudo = ['catalogo', 'cola', 'dicas', 'ideias', 'leitura', 'movimento', 'posturas'].map((n) => ler(`src/conteudo/${n}.json`)).join('');
  expect(conteudo).not.toMatch(/Chris Cole|Nyjah|Rodney Mullen|Luan Oliveira|Silas Baxter/);
  for (const f of arquivos('src', /\.(tsx?|css|json)$/)) expect(ler(f).match(/\p{Extended_Pictographic}/u)?.[0], f).toBeUndefined();
});

it('cor escrita à mão só em tokens.css', () => {
  for (const f of arquivos('src', /\.(tsx?|css)$/)) {
    if (f.endsWith('tema/tokens.css')) continue;
    expect(ler(f).match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\(|hsla?\(/i)?.[0], f).toBeUndefined();
  }
});

it('tela e componente não falam direto com a memória do aparelho', () => {
  for (const f of arquivos('src', /\.tsx?$/)) if (!f.startsWith('src/guardar/')) expect(ler(f), f).not.toMatch(/localStorage|indexedDB/);
});

it('o app antigo tem as mesmas manobras do novo', () => {
  const antigo = JSON.parse(ler('public/antigo/data/tricks.json')).tricks as { id: string }[];
  expect(antigo.map((t) => t.id).sort()).toEqual(manobras.map((m) => m.id).sort());
});
