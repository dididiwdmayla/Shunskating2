import { beforeEach, expect, it } from 'vitest';

// um aparelho de mentira, com limite de espaço
const disco = new Map<string, string>();
let limite = Infinity;
const ocupado = () => [...disco].reduce((s, [k, v]) => s + k.length + v.length, 0);
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => disco.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (ocupado() - (disco.get(k)?.length ?? -k.length) + v.length > limite) throw new Error('QuotaExceededError');
      disco.set(k, String(v));
    },
    removeItem: (k: string) => void disco.delete(k),
  },
});

const d = await import('../src/guardar/dados');
const { exportAll, importAll } = await import('../src/guardar/backup');
const { aoAvisar } = await import('../src/guardar/chaves');
// @ts-expect-error módulo do app antigo, sem tipos
const antigo = await import('../public/antigo/js/storage.js');

const foto = () => Object.fromEntries(disco);
beforeEach(() => {
  disco.clear();
  limite = Infinity;
});

const BS = { id: 'noseslide', postura: 'switch', lado: 'bs' } as const;

it('o que o app antigo gravou aparece no novo', () => {
  antigo.setProgress('noseslide', 'switch', 3, 'bs');
  antigo.setNote('noseslide', 'switch', 'joelho', 'bs');
  antigo.toggleFavorite('kickflip');
  antigo.addLink('noseslide', 'switch', 'https://exemplo.com/a', 'Aula', 'bs');
  expect(d.nivelDe(BS)).toBe(3);
  expect(d.nota(BS)).toBe('joelho');
  expect(d.favoritas()).toEqual(['kickflip']);
  expect(d.links(BS).map((l) => l.url)).toEqual(['https://exemplo.com/a']);
  expect(d.temDados()).toBe(true);
});

it('o que o novo grava aparece no antigo', () => {
  d.mudaNivel(BS, 4);
  d.mudaNivel({ id: 'ollie', postura: 'regular' }, 2);
  d.mudaNota(BS, 'ombro');
  d.alternaFavorita('ollie');
  d.poeLink(BS, 'https://exemplo.com/b', '');
  d.alternaIdeia('ollie', 'uma ideia');
  expect(antigo.getProgress('noseslide', 'switch', 'bs')).toBe(4);
  expect(antigo.getProgress('ollie', 'regular')).toBe(2);
  expect(antigo.getNote('noseslide', 'switch', 'bs')).toBe('ombro');
  expect(antigo.getFavorites()).toEqual(['ollie']);
  expect(antigo.getLinks('noseslide', 'switch', 'bs')[0].url).toBe('https://exemplo.com/b');
});

it('o backup de um abre no outro, com as chaves novas junto', () => {
  antigo.setHighlights('ollie', 'regular', [{ start: 0, end: 4, color: 'yellow', text: 'Bate' }]);
  d.mudaNivel(BS, 2);
  d.mudaPessoa({ base: 'goofy', viuAbertura: true });
  d.mudaTema('noite');
  const antes = foto(), novo = JSON.parse(JSON.stringify(exportAll()));
  disco.clear();
  expect(importAll(novo)).toBe(true);
  expect(foto()).toEqual(antes);

  disco.clear();
  expect(antigo.importAll(novo)).toBe(true);
  expect(d.nivelDe(BS)).toBe(2);
  const doAntigo = JSON.parse(JSON.stringify(antigo.exportAll()));
  disco.clear();
  expect(importAll(doAntigo)).toBe(true);
  expect(d.nivelDe(BS)).toBe(2);
});

it('arquivo que não é backup não muda nada', () => {
  d.alternaFavorita('ollie');
  const antes = foto();
  for (const ruim of [null, {}, { version: 'x', data: {} }, { version: 'shun_v2', data: {} }, { version: 'shun_v2', data: { favorites: 'ollie' } }]) expect(importAll(ruim)).toBe(false);
  expect(foto()).toEqual(antes);
});

it('se faltar espaço no meio do backup, volta tudo como estava', () => {
  d.mudaNivel({ id: 'ollie', postura: 'regular' }, 3);
  d.mudaNota({ id: 'ollie', postura: 'regular' }, 'curta');
  const antes = foto();
  limite = ocupado() + 40;
  expect(importAll({ version: 'shun_v2', data: { progress: { kickflip: { regular: 1 } }, notes: { ollie: { regular: 'x'.repeat(500) } } } })).toBe(false);
  expect(foto()).toEqual(antes);
});

it('memória cheia avisa e não perde o que já havia', () => {
  d.mudaNivel({ id: 'ollie', postura: 'regular' }, 1);
  limite = ocupado();
  const avisos: string[] = [], para = aoAvisar((t) => avisos.push(t));
  expect(d.mudaNota({ id: 'ollie', postura: 'regular' }, 'não cabe')).toBe(false);
  para();
  expect(avisos).toHaveLength(1);
  expect(d.nivelDe({ id: 'ollie', postura: 'regular' })).toBe(1);
});

it('texto estragado ou de outro tipo não derruba nem some', () => {
  disco.set('shun_v2.progress', '{"ollie":');
  disco.set('shun_v2.favorites', '{"a":1}');
  disco.set('shun_v2.notes', JSON.stringify({ ollie: { regular: 'fica' } }));
  const antes = foto();
  expect(d.progresso()).toEqual({});
  expect(d.favoritas()).toEqual([]);
  expect(d.nota({ id: 'ollie', postura: 'regular' })).toBe('fica');
  expect(foto()).toEqual(antes);
});

it('a sugestão do dia não conta como dado da pessoa', () => {
  d.fixaSugestao(d.hoje([{ id: 'ollie', prerequisites: [] }]));
  expect(disco.has('shun_v2.dailySugg')).toBe(true);
  expect(d.temDados()).toBe(false);
});
