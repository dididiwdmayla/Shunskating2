// node movimento.teste.mjs
import { MANOBRAS, pose, temLado, instantes, BORDA } from './movimento.js';
import assert from 'node:assert/strict';
const fim = (id, l) => pose(id, .5, l);
for (const id in MANOBRAS) for (const l of temLado(id) ? [1, -1] : [1]) {
  for (let t = 0; t <= 1.0001; t += .005) { const p = pose(id, t, l); for (const k of ['y', 'p', 'z', 'giro', 'flip', 'corpo', 'quadrilY']) assert(Number.isFinite(p[k]), id + k); assert(p.y > 9, id + ' abaixo do chão em ' + t); }
  const p = pose(id, 1, l), m = MANOBRAS[id]; assert.equal(p.flip, m.flip || 0); assert.equal(p.giro, m.borda ? 0 : m.giro || 0); assert(Math.abs(p.y - 11) < .01 && Math.abs(p.p) < .01, id + ' termina rodando');
  assert(instantes(id).every((x, i, a) => !i || x[0] > a[i - 1][0]));
}
// de frente para o caminho (giro do FS, negativo): BS noseslide, BS boardslide, FS tailslide, FS noseblunt
for (const [id, l] of [['noseslide', -1], ['boardslide', -1], ['tailslide', 1], ['noseblunt', 1]]) { assert.equal(fim(id, l).giro, -90, id); assert.equal(fim(id, -l).giro, 90, id) }
for (const id of ['50-50', 'nosegrind']) assert.equal(Math.abs(fim(id, 1).giro), 0);
// a borda fica do lado dos dedos no FS (z positivo) e do calcanhar no BS
for (const id in MANOBRAS) if (temLado(id)) { assert(fim(id, 1).obst.z > 0); assert(fim(id, -1).obst.z < 0) }
// o nose aponta para a borda no noseslide; o tail, no tailslide. Nose no mundo: z = sen(giro)
for (const l of [1, -1]) { assert(Math.sin(fim('noseslide', l).giro * Math.PI / 180) * l > 0); assert(Math.sin(fim('tailslide', l).giro * Math.PI / 180) * l < 0) }
console.log('tudo certo:', Object.keys(MANOBRAS).length, 'manobras');
