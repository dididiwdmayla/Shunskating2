import { describe, expect, it } from 'vitest';
import { esqueleto } from '../src/componentes/cena/esqueleto';
import { dica, formas, instantes, MANOBRAS, pose, principal, temLado, type Lado, type Pose } from '../src/nucleo/movimento';
import movimento from '../src/conteudo/movimento.json';

const lados = (id: string): Lado[] => (temLado(id) ? [1, -1] : [1]);
const versoes = Object.keys(MANOBRAS).flatMap((id) => lados(id).flatMap((l) => formas(id).map((f) => ({ id, l, f: f.id as string, erro: f.erro }))));
const ANGULOS = ['giro', 'corpo', 'ombro', 'quadrilGiro', 'cabeca'] as const;
const MEDIDAS = ['y', 'z', 'x', 'p', 'quadrilY', 'quadrilX', 'quadrilZ', 'recuo', 'curva'] as const;

it('são 26 manobras e 50 versões', () => {
  expect(Object.keys(MANOBRAS)).toHaveLength(26);
  expect(versoes).toHaveLength(50);
});

describe.each(versoes)('$id, lado $l, $f', ({ id, l, f, erro }) => {
  const m = MANOBRAS[id];

  it('anda sem salto, sem afundar no chão e sem passar do limite do corpo', () => {
    const falhas: string[] = [];
    let a = pose(id, 0, l, f);
    for (let t = 0.002; t <= 1.0001; t += 0.002) {
      const p = pose(id, t, l, f), onde = t.toFixed(3);
      for (const k of [...ANGULOS, ...MEDIDAS]) if (!Number.isFinite(p[k])) falhas.push(`${k} sem número em ${onde}`);
      for (const k of ANGULOS) if (Math.abs(p[k] - a[k]) >= 7) falhas.push(`${k} salta em ${onde}`);
      for (const k of MEDIDAS) if (Math.abs(p[k] - a[k]) >= 3.4) falhas.push(`${k} salta em ${onde}`);
      if (p.y <= 6.5) falhas.push(`abaixo do chão em ${onde}`);
      if (Math.abs(p.cabeca - p.ombro) > 80.01) falhas.push(`pescoço em ${onde}`);
      if (Math.abs(p.truck) > 15) falhas.push(`truck em ${onde}`);
      a = p;
    }
    expect(falhas).toEqual([]);
  });

  it('todo instante tem dica e vem na ordem', () => {
    const lista = instantes(id, f);
    for (const [, nome] of lista) expect(dica(id, nome, l, f), nome).not.toBe('');
    expect(lista.map((x) => x[0])).toEqual(lista.map((x) => x[0]).sort((a, b) => a - b));
    expect(principal(id, f)).toBeGreaterThan(0);
  });

  it.runIf(!erro)('completa as voltas e termina rodando', () => {
    const p = pose(id, 1, l, f);
    expect(p.flip).toBe(m.flip ?? 0);
    expect(p.giro).toBeCloseTo(m.borda ? 0 : (m.giro ?? 0), 1);
    expect(p.y).toBeCloseTo(11, 1);
    expect(p.p).toBeCloseTo(0, 1);
  });

  it('goofy é o espelho do regular', () => {
    for (const t of [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]) {
      const p = pose(id, t, l, f), r = esqueleto(p, false), g = esqueleto(p, true);
      const pares = [[r.skate.pos, g.skate.pos], [r.quadril.pos, g.quadril.pos], ...r.pes.map((pe, i) => [pe.pos, g.pes[i].pos])];
      for (const [a, b] of pares) {
        expect(b.x).toBeCloseTo(a.x, 3);
        expect(b.y).toBeCloseTo(a.y, 3);
        expect(b.z).toBeCloseTo(-a.z, 3);
      }
      for (const e of [r, g]) for (const pe of e.pes) expect(pe.pos.y).toBeGreaterThanOrEqual(0.099);
    }
  });
});

const meio = (id: string, l: Lado, f?: string) => pose(id, 0.5, l, f);
const AS_DUAS = ['paralelo', 'angulado'];

it('FS e BS viram para o lado do glossário', () => {
  // de frente para o caminho: BS noseslide, BS boardslide, FS tailslide, FS noseblunt
  const deFrente: [string, Lado][] = [['noseslide', -1], ['boardslide', -1], ['tailslide', 1], ['noseblunt', 1]];
  for (const [id, l] of deFrente)
    for (const f of AS_DUAS) {
      expect(meio(id, l, f).giro, id).toBe(-90);
      expect(meio(id, -l as Lado, f).giro, id).toBe(90);
    }
});

it('kickflip desce a borda do calcanhar e heelflip, a dos dedos', () => {
  for (const [id, sinal] of [['kickflip', 1], ['double-kickflip', 1], ['tre-flip', 1], ['hardflip', 1], ['heelflip', -1], ['varial-heelflip', -1]] as const)
    expect(Math.sign(MANOBRAS[id].flip!), id).toBe(sinal);
  for (const [id, sinal] of [['shove-it', -1], ['varial', 1], ['fs-180', -1], ['bs-180', 1], ['bigspin', 1], ['tre-flip', 1], ['hardflip', -1]] as const)
    expect(Math.sign(MANOBRAS[id].giro!), id).toBe(sinal);
});

it('a borda fica nos dedos no FS e no calcanhar no BS, e a angulada vem de mais longe', () => {
  for (const id of Object.keys(MANOBRAS).filter(temLado))
    for (const l of [1, -1] as const) {
      expect(meio(id, l).obst!.z * l, id).toBeGreaterThan(0);
      const longe = (f: string) => (pose(id, 0, l, f).obst!.z - pose(id, 0, l, f).z) * l;
      expect(longe('paralelo'), id).toBeGreaterThan(20);
      expect(longe('angulado'), id).toBeGreaterThan(longe('paralelo') + 20);
      // na batida, o skate já aponta para a borda por causa da curva feita no chão
      for (const f of AS_DUAS) expect(pose(id, 0.139, l, f).giro * l, `${id} ${f}`).toBeGreaterThan(5);
    }
});

it('nos 180, o ombro arma para o lado contrário e gira antes do skate', () => {
  for (const id of ['fs-180', 'bs-180', 'bs-flip', 'bs-heelflip']) {
    const s = Math.sign(MANOBRAS[id].corpo!);
    expect(pose(id, 0.11).ombro * s, id).toBeLessThan(-25);
    for (const t of [0.2, 0.26, 0.32]) expect((pose(id, t).ombro - pose(id, t).corpo) * s, id).toBeGreaterThan(0);
  }
});

it('no erro do noseslide, o quadril fica do lado do chão; no certo, puxa para o nose', () => {
  for (const l of [1, -1] as const) {
    expect(pose('noseslide', 0.4, l, 'paralelo').quadrilX).toBeGreaterThan(8);
    expect(pose('noseslide', 0.4, l, 'quadril').quadrilX).toBeLessThan(-12);
  }
});

it('no ar, o pé fica acima do que o skate precisa para girar', () => {
  const pe = (p: Pose) => [p.frente, p.tras];
  for (const { id, l, f, erro } of versoes) {
    if (erro) continue;
    for (let t = 0; t <= 1; t += 0.01) for (const q of pe(pose(id, t, l, f))) expect(q[7], `${id} ${t}`).toBeGreaterThanOrEqual(q[3] - 1e-9);
  }
});

it('a forma errada é sempre a última e se chama Erro', () => {
  for (const id in MANOBRAS) {
    const lista = formas(id), i = lista.findIndex((f) => f.erro);
    if (i >= 0) {
      expect(i, id).toBe(lista.length - 1);
      expect(movimento.formas[lista[i].id]).toMatch(/^Erro: /);
    }
  }
});
