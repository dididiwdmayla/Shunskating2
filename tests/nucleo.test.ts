import { expect, it } from 'vitest';
import catalogo from '../src/conteudo/catalogo.json';
import ideias from '../src/conteudo/ideias.json';
import type { Manobra } from '../src/conteudo/tipos';
import { emOrdem, familiaDe, filtra, vizinhas } from '../src/nucleo/catalogo';
import { sorteiaIdeias } from '../src/nucleo/ideias';
import { camadas, chaveDaVariacao, comoNivel, contaPorNivel, nivelMedio, nivelMostrado } from '../src/nucleo/niveis';
import { lerRota } from '../src/nucleo/rotas';
import { diaDe, sugestaoDoDia } from '../src/nucleo/sugestao';

const manobras = catalogo.manobras as Manobra[];

it('o shape da parede mostra o maior nível entre as variações', () => {
  const p = { ollie: { regular: 2, switch: 4 }, noseslide: { 'regular|fs': 1, 'fakie|bs': 3 }, manual: { regular: 0 } };
  expect(['ollie', 'noseslide', 'manual', 'kickflip'].map((id) => nivelMostrado(p, id))).toEqual([4, 3, 0, 0]);
  expect(nivelMedio(p, 'ollie')).toBe(3);
  expect(contaPorNivel(p, ['ollie', 'noseslide', 'manual', 'kickflip'])).toEqual([2, 0, 0, 1, 1, 0]);
  expect([-1, 2.4, 9, '3', null].map(comoNivel)).toEqual([0, 2, 5, 0, 0]);
  expect([chaveDaVariacao('fakie'), chaveDaVariacao('switch', 'bs')]).toEqual(['fakie', 'switch|bs']);
});

it('cada nível soma uma tinta, na ordem da arte', () => {
  expect([0, 1, 2, 3, 4, 5].map((n) => camadas(n))).toEqual([
    [], ['preto'], ['vermelho', 'preto'], ['cor', 'vermelho', 'preto'], ['branco', 'cor', 'vermelho', 'preto'], ['branco', 'cor', 'vermelho', 'preto'],
  ]);
});

it('a sugestão do dia é a mesma o dia todo e respeita os pré-requisitos', () => {
  const dia = diaDe(new Date(2027, 0, 2));
  expect(dia).toBe('2027-01-02');
  const a = sugestaoDoDia(manobras, {}, null, dia);
  expect(sugestaoDoDia(manobras, {}, null, dia)).toEqual(a);
  for (let d = 1; d < 29; d++)
    for (const id of sugestaoDoDia(manobras, {}, null, `2027-02-${d}`).trickIds) expect(manobras.find((m) => m.id === id)!.prerequisites, id).toEqual([]);
  // a guardada de hoje vale, mesmo depois de subir de nível; a de ontem, não
  expect(sugestaoDoDia(manobras, { ollie: { regular: 5 } }, a, dia)).toBe(a);
  expect(sugestaoDoDia(manobras, {}, a, '2027-01-03').date).toBe('2027-01-03');
});

it('com tudo consistente, não sugere nada', () => {
  const p = Object.fromEntries(manobras.map((m) => [m.id, { regular: 4 }]));
  expect(sugestaoDoDia(manobras, p, null, '2027-01-02').trickIds).toEqual([]);
});

it('os endereços antigos continuam valendo', () => {
  for (const h of ['', '#/', '#/home', '#/tricks', '#/parede', '#/qualquer']) expect(lerRota(h)).toEqual({ tela: 'parede', params: {} });
  expect(lerRota('#/trickDetail?id=50-50')).toEqual({ tela: 'manobra', params: { id: '50-50' } });
  for (const t of ['game', 'metas', 'skatistas', 'music']) expect(lerRota(`#/${t}`)).toEqual({ antigo: `/antigo/#/${t}` });
});

it('a parede vai de flat a manuais, da mais fácil para a mais difícil', () => {
  const ordem = emOrdem(manobras), familias = [...new Set(ordem.map(familiaDe))];
  expect(familias).toEqual(['flat', 'slides', 'grinds', 'manuais']);
  ordem.forEach((m, i) => i && familiaDe(m) === familiaDe(ordem[i - 1]) && expect(m.difficulty).toBeGreaterThanOrEqual(ordem[i - 1].difficulty));
});

it('a busca ignora acento e o filtro separa a família', () => {
  expect(filtra(manobras, null, 'BÁSICO').map((m) => m.id)).toContain('ollie');
  expect(filtra(manobras, 'grinds', '').map((m) => m.id).sort()).toEqual(['50-50', 'nosegrind']);
  expect(filtra(manobras, null, 'nada disso')).toEqual([]);
});

it('anterior e próxima ficam na família e dão a volta', () => {
  const { anterior, proxima } = vizinhas(manobras, '50-50');
  expect([anterior!.id, proxima!.id]).toEqual(['nosegrind', 'nosegrind']);
  for (const m of manobras) expect(familiaDe(vizinhas(manobras, m.id).proxima!)).toBe(familiaDe(m));
});

it('as ideias vêm de três em três, sem repetir até acabarem', () => {
  const todas = ideias.porManobra.ollie, vistas = new Set<string>();
  const a = sorteiaIdeias(todas, vistas, () => 0.5);
  expect(new Set(a.map((i) => i.text)).size).toBe(3);
  a.forEach((i) => vistas.add(i.text));
  expect(sorteiaIdeias(todas, vistas).some((i) => vistas.has(i.text))).toBe(todas.length < 6);
});
