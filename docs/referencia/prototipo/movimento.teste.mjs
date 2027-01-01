// node movimento.teste.mjs
import { MANOBRAS, pose, temLado, instantes, formas, dica } from './movimento.js';
import assert from 'node:assert/strict';
let n = 0;
for (const id in MANOBRAS) for (const l of temLado(id) ? [1, -1] : [1]) for (const { id: f, erro } of formas(id)) {
  n++; const m = MANOBRAS[id], nome = [id, l, f].join(' '), angulos = ['giro', 'corpo', 'ombro', 'quadrilGiro', 'cabeca'], medidas = ['y', 'z', 'x', 'p', 'quadrilY', 'quadrilX', 'quadrilZ', 'recuo', 'curva'];
  let a = pose(id, 0, l, f);
  for (let t = .002; t <= 1.0001; t += .002) {
    const p = pose(id, t, l, f);
    for (const k of [...angulos, ...medidas]) assert(Number.isFinite(p[k]), nome + ' ' + k);
    for (const k of angulos) assert(Math.abs(p[k] - a[k]) < 7, `${nome}: ${k} salta em ${t.toFixed(3)}`);
    for (const k of medidas) assert(Math.abs(p[k] - a[k]) < 3.4, `${nome}: ${k} salta em ${t.toFixed(3)}`);
    assert(p.y > 6.5, nome + ' abaixo do chão'); assert(Math.abs(p.cabeca - p.ombro) <= 80.01, nome + ' pescoço'); assert(Math.abs(p.truck) <= 15, nome + ' truck'); a = p;
  }
  for (const [q, i] of instantes(id, f)) assert(dica(id, i, l, f), `${nome}: falta dica para ${i}`);
  assert(instantes(id, f).every((x, i, v) => !i || x[0] > v[i - 1][0]));
  if (!erro) { const p = pose(id, 1, l, f); assert.equal(p.flip, m.flip || 0); assert(Math.abs(p.giro - (m.borda ? 0 : m.giro || 0)) < .01, nome + ' giro final'); assert(Math.abs(p.y - 11) < .01 && Math.abs(p.p) < .01, nome + ' termina rodando') }
}
const meio = (id, l, f) => pose(id, .5, l, f);
// de frente para o caminho (giro do FS, negativo): BS noseslide, BS boardslide, FS tailslide, FS noseblunt
for (const [id, l] of [['noseslide', -1], ['boardslide', -1], ['tailslide', 1], ['noseblunt', 1]]) for (const f of ['paralelo', 'angulado']) { assert.equal(meio(id, l, f).giro, -90, id); assert.equal(meio(id, -l, f).giro, 90, id) }
// a borda fica do lado dos dedos no FS e do calcanhar no BS, e a pessoa chega vindo de longe dela
for (const id in MANOBRAS) if (temLado(id)) for (const l of [1, -1]) {
  assert(meio(id, l).obst.z * l > 0); const d = f => (pose(id, 0, l, f).obst.z - pose(id, 0, l, f).z) * l;
  assert(d('paralelo') > 20, id); assert(d('angulado') > d('paralelo') + 20, id + ': angulado vem de mais longe');
  // na batida, o skate já aponta para a borda por causa da curva feita no chão
  for (const f of ['paralelo', 'angulado']) assert(pose(id, .139, l, f).giro * l > 5, id + ' ' + f);
}
// o ombro gira antes do skate nos 180, e arma para o lado contrário
for (const id of ['fs-180', 'bs-180', 'bs-flip', 'bs-heelflip']) { const s = Math.sign(MANOBRAS[id].corpo); assert(pose(id, .11, 1).ombro * s < -25, id + ' arma'); for (const t of [.2, .26, .32]) assert((pose(id, t, 1).ombro - pose(id, t, 1).corpo) * s > 0, id + ' ombro na frente') }
// no erro do noseslide, o quadril fica do lado do chão; no certo, puxa para o nose
for (const l of [1, -1]) { assert(pose('noseslide', .4, l, 'paralelo').quadrilX > 8); assert(pose('noseslide', .4, l, 'quadril').quadrilX < -12) }
console.log('tudo certo:', Object.keys(MANOBRAS).length, 'manobras,', n, 'versões');
