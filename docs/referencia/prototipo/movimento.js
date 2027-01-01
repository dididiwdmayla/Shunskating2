// O movimento das manobras, sem tela. Medidas em centímetros, no regular.
// x = para onde anda · y = para cima · z = lado dos dedos.
// giro e corpo: + é o sentido do BS (horário visto de cima). flip: + é kickflip (a borda do calcanhar desce).
// Goofy é o espelho: quem desenha troca o sinal de z, do giro, do corpo e do flip.
export const MEIO = 40.5, LARG = 10.2, TRUCK = 18, ALT = 11, BORDA = 30, CANO = 30, CAIXA = 20, ANDA = 560;
export const bico = u => { const a = Math.abs(u) - 20; return a > 0 ? 6 * Math.pow(a / 20.5, 1.6) : 0 };
const rad = g => g * Math.PI / 180;
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) };
// quadros: [tempo, v1, v2...]; devolve os valores no tempo t, passando macio de um para o outro
export function quadros(q, t) {
  if (t <= q[0][0]) return q[0].slice(1);
  for (let i = 1; i < q.length; i++) if (t <= q[i][0]) {
    const a = q[i - 1], b = q[i], k = suave((t - a[0]) / (b[0] - a[0]));
    return b.slice(1).map((v, j) => a[j + 1] + (v - a[j + 1]) * k);
  }
  return q[q.length - 1].slice(1);
}
const um = (q, t) => quadros(q, t)[0];

// Pé: [t, u (ao longo do shape, + é nose), v (+ é dedos), ângulo (+ aponta pro nose), altura, solto (0 no shape, 1 no ar)]
const FIM_F = [[.64, 17, 0, 18, 0, 0], [1, 16, 0, 18, 0, 0]], FIM_T = [[.65, -22, 0, 0, 0, 0], [1, -22, 0, 0, 0, 0]];
const F = {
  ollie: [[0, 15, 0, 18, 0, 0], [.12, 8, 0, 20, 0, 0], [.2, 9, 0, 20, 0, 0], [.33, 25, 0, 12, 0, 0], [.48, 25, 0, 12, 0, 0], ...FIM_F],
  chute: [[0, 15, 0, 18, 0, 0], [.12, 7, -4, 42, 0, 0], [.2, 8, -4, 42, 0, 0], [.28, 26, -8, 38, 0, 0], [.34, 31, -19, 30, 9, 1], [.44, 22, -9, 22, 21, 1], [.57, 17, 0, 18, 15, 1], ...FIM_F],
  calcanhar: [[0, 15, 0, 18, 0, 0], [.12, 9, 4, 8, 0, 0], [.2, 10, 4, 8, 0, 0], [.28, 25, 7, 0, 0, 0], [.34, 28, 20, -8, 9, 1], [.44, 21, 9, 8, 21, 1], [.57, 17, 0, 18, 15, 1], ...FIM_F],
  solta: [[0, 15, 0, 18, 0, 0], [.12, 11, 0, 16, 0, 0], [.2, 11, 0, 16, 0, 0], [.28, 15, 0, 16, 15, 1], [.42, 17, 0, 16, 20, 1], [.57, 17, 0, 18, 15, 1], ...FIM_F],
  late: [[0, 16, 0, 18, 0, 0], [.12, 33, 0, 8, 0, 0], [.2, 33, 0, 8, 0, 0], [.27, 30, 0, 8, 7, .8], [.38, 22, -7, 20, 4, .4], [.46, 19, -9, 28, 0, 0], [.52, 19, -19, 28, 13, 1], [.6, 18, -6, 22, 21, 1], [.69, 17, 0, 18, 15, 1], [.75, 17, 0, 18, 0, 0], [1, 16, 0, 18, 0, 0]],
  nose: [[0, 15, 0, 18, 0, 0], [.1, 9, 0, 20, 0, 0], [.16, 10, 0, 20, 0, 0], [.26, 28, 0, 10, 0, 0], [.34, 30, 0, 6, 0, 0], [.7, 30, 0, 6, 0, 0], [.84, 17, 0, 18, 0, 0], [1, 16, 0, 18, 0, 0]],
  meio: [[0, 15, 0, 18, 0, 0], [.1, 9, 0, 20, 0, 0], [.16, 10, 0, 20, 0, 0], [.26, 22, 0, 12, 0, 0], [.34, 17, 0, 10, 0, 0], [1, 16, 0, 18, 0, 0]],
};
const T = {
  ollie: [[0, -22, 0, 0, 0, 0], [.12, -34, 0, 0, 0, 0], [.2, -34, 0, 0, 0, 0], [.27, -31, 0, 0, 8, .8], [.38, -26, 0, 0, 0, 0], ...FIM_T],
  solta: [[0, -22, 0, 0, 0, 0], [.12, -34, 0, 0, 0, 0], [.2, -34, 0, 0, 0, 0], [.27, -30, 0, 0, 13, 1], [.42, -21, 0, 0, 21, 1], [.58, -21, 0, 0, 15, 1], ...FIM_T],
  puxa: [[0, -22, 0, 0, 0, 0], [.12, -34, 3, 0, 0, 0], [.2, -34, 3, 0, 0, 0], [.27, -28, -13, -8, 9, 1], [.42, -20, -3, 0, 20, 1], [.58, -21, 0, 0, 15, 1], ...FIM_T],
  empurra: [[0, -22, 0, 0, 0, 0], [.12, -34, -2, 0, 0, 0], [.2, -34, -2, 0, 0, 0], [.27, -29, 13, 8, 9, 1], [.42, -20, 3, 0, 20, 1], [.58, -21, 0, 0, 15, 1], ...FIM_T],
  late: [[0, -18, 0, 0, 0, 0], [.12, -8, 0, 0, 0, 0], [.2, -9, 0, 0, 0, 0], [.33, -26, 0, 0, 0, 0], [.46, -25, 0, 0, 2, .3], [.53, -21, 0, 0, 17, 1], [.69, -21, 0, 0, 15, 1], [.76, -22, 0, 0, 0, 0], [1, -22, 0, 0, 0, 0]],
  borda: [[0, -22, 0, 0, 0, 0], [.1, -34, 0, 0, 0, 0], [.16, -34, 0, 0, 0, 0], [.22, -31, 0, 0, 7, .8], [.32, -25, 0, 0, 0, 0], [.7, -25, 0, 0, 0, 0], [1, -22, 0, 0, 0, 0]],
  tail: [[0, -22, 0, 0, 0, 0], [.1, -34, 0, 0, 0, 0], [.16, -34, 0, 0, 0, 0], [.22, -32, 0, 0, 7, .8], [.32, -31, 0, 0, 0, 0], [.7, -31, 0, 0, 0, 0], [.84, -24, 0, 0, 0, 0], [1, -22, 0, 0, 0, 0]],
};

export const MANOBRAS = {
  'ollie': { nome: 'Ollie', f: 'ollie', t: 'ollie' },
  'kickflip': { nome: 'Kickflip', flip: 360, f: 'chute', t: 'solta' },
  'heelflip': { nome: 'Heelflip', flip: -360, f: 'calcanhar', t: 'solta' },
  'nollie-late-flip': { nome: 'Nollie late flip', flip: 360, f: 'late', t: 'late', nollie: 1, de: .47, ate: .7, cai: .8 },
  'varial': { nome: 'Varial', giro: 180, f: 'solta', t: 'puxa' },
  'shove-it': { nome: 'Shove-it', giro: -180, f: 'solta', t: 'empurra' },
  'bs-180': { nome: 'BS 180', giro: 180, corpo: 180, f: 'ollie', t: 'ollie' },
  'fs-180': { nome: 'FS 180', giro: -180, corpo: -180, f: 'ollie', t: 'ollie' },
  'bs-flip': { nome: 'BS flip', giro: 180, corpo: 180, flip: 360, f: 'chute', t: 'solta' },
  'bs-heelflip': { nome: 'BS heelflip', giro: 180, corpo: 180, flip: -360, f: 'calcanhar', t: 'solta' },
  'varial-kickflip': { nome: 'Varial flip', giro: 180, flip: 360, f: 'chute', t: 'puxa' },
  'varial-heelflip': { nome: 'Varial heelflip', giro: -180, flip: -360, f: 'calcanhar', t: 'empurra' },
  'tre-flip': { nome: '360 flip', giro: 360, flip: 360, f: 'chute', t: 'puxa', alto: 6 },
  'hardflip': { nome: 'Hardflip', giro: -180, flip: 360, empina: 46, f: 'chute', t: 'empurra', alto: 6 },
  'bigspin': { nome: 'BS bigspin', giro: 360, corpo: 180, f: 'solta', t: 'puxa', alto: 4 },
  'double-kickflip': { nome: 'Double kickflip', flip: 720, f: 'chute', t: 'solta', alto: 10 },
  'double-heelflip': { nome: 'Double heelflip', flip: -720, f: 'calcanhar', t: 'solta', alto: 10 },
  // borda: vira = sinal do quarto de volta quando a borda está do lado dos dedos (FS). No BS, o contrário.
  'noseslide': { nome: 'Noseslide', borda: 'quina', vira: 1, f: 'nose', t: 'borda', quadril: 9 },
  'tailslide': { nome: 'Tailslide', borda: 'quina', vira: -1, f: 'meio', t: 'tail', quadril: -9 },
  'boardslide': { nome: 'Boardslide', borda: 'cano', vira: 1, f: 'meio', t: 'borda', quadril: 0 },
  'noseblunt': { nome: 'Noseblunt', borda: 'quina', vira: -1, blunt: 1, f: 'nose', t: 'borda', quadril: 7 },
  '50-50': { nome: '50-50', borda: 'quina', vira: 0, f: 'meio', t: 'borda', quadril: 0 },
  'nosegrind': { nome: 'Nosegrind', borda: 'quina', vira: 0, pontal: -12, f: 'nose', t: 'tail', quadril: 9 },
  'manual': { nome: 'Manual', pontal: 9, f: 'meio', t: 'borda', quadril: -9, chao: 1 },
  'ollie-manual': { nome: 'Ollie manual', borda: 'caixa', pontal: 9, f: 'meio', t: 'borda', quadril: -9 },
  'ollie-nose-manual': { nome: 'Ollie nose manual', borda: 'caixa', pontal: -9, f: 'nose', t: 'borda', quadril: 8 },
};
export const temLado = id => ['quina', 'cano'].includes(MANOBRAS[id].borda);

// altura do meio do shape com as rodas de trás (bico pra cima) ou da frente (bico pra baixo) apoiadas em base
const apoiado = (p, base) => base + 2.6 + TRUCK * Math.sin(Math.abs(rad(p))) + 8.4 * Math.cos(rad(p));
function encaixe(m) { // altura do meio, distância do meio do shape até a quina, inclinação
  if (m.borda == 'cano') return { y: CANO + 1.2, d: 0, p: 0 };
  if (m.blunt) {
    const p = -42, c = Math.cos(rad(p)), s = Math.sin(rad(p)), y = BORDA - (TRUCK * s - ALT * c);
    let d = 34;
    for (let u = 20; u < MEIO; u += .25) { const k = bico(u) - 1.2; if (y + u * s + k * c <= BORDA) { d = u * c - k * s; break } }
    return { y, d: -d, p };
  }
  if (m.vira) return { y: BORDA + 1.2 - bico(31), d: 28, p: 0 };
  const p = m.pontal || 0;
  return { y: BORDA - (p < 0 ? TRUCK * Math.sin(rad(p)) : 0) + 6.4 * Math.cos(rad(p)), d: 0, p };
}
export function instantes(id) {
  const m = MANOBRAS[id], b = m.nollie ? 'Bate o nose' : 'Batida';
  if (m.chao) return [[0, 'Anda'], [.22, 'Levanta'], [.34, 'Equilibra'], [.72, 'Desce'], [.84, 'Sai andando']];
  if (m.borda == 'caixa') return [[0, 'Chega'], [.1, b], [.17, 'Sobe'], [.34, 'Equilibra'], [.72, 'Desce'], [.86, 'Sai andando']];
  if (m.borda) return [[0, 'Chega'], [.1, b], [.17, m.vira ? 'Sobe e vira' : 'Sobe'], [.33, 'Encaixa'], [.4, 'Desliza'], [.69, m.vira ? 'Volta' : 'Sai'], [.86, 'Sai andando']];
  if (m.nollie) return [[0, 'Anda'], [.13, b], [.21, 'Sobe e nivela'], [.44, 'Toca na borda'], [.49, 'Giro'], [.7, 'Pega no ar'], [.8, 'Cai'], [.9, 'Sai andando']];
  return [[0, 'Anda'], [.13, b], [.21, 'Sobe'], ...(m.flip || m.giro ? [[.28, 'Giro'], [.58, 'Pega no ar']] : [[.34, 'Nivela']]), [.7, 'Cai'], [.86, 'Sai andando']];
}
// lado: +1 FS (borda nos dedos), -1 BS (borda no calcanhar)
export function pose(id, t, lado = 1) {
  const m = MANOBRAS[id], r = { flip: 0, giro: 0, corpo: 0, x: 0, z: 0, mundo: ANDA * t, quadrilX: 0, obst: null };
  if (m.borda || m.chao) {
    const caixa = m.borda == 'caixa', reto = m.chao || caixa;
    const e = reto ? { y: apoiado(m.pontal, caixa ? CAIXA : 0), d: 0, p: m.pontal } : encaixe(m);
    const quina = reto ? 0 : lado * (m.borda == 'cano' ? 26 : m.blunt ? 14 : m.vira ? e.d : 22);
    const zc = reto ? 0 : m.blunt ? quina - lado * e.d : m.vira && m.borda != 'cano' ? 0 : quina;
    const v = (m.vira || 0) * lado * 90;
    if (m.chao) {
      r.p = um([[0, 0], [.22, 0], [.34, e.p], [.44, e.p - 1.5], [.55, e.p + 1.5], [.7, e.p], [.8, 0]], t);
      r.y = apoiado(r.p, 0);
    } else {
      const bal = e.p ? 1.5 : 0;
      r.p = um([[0, 0], [.1, 0], [.16, 28], [.21, 30], [.33, e.p], [.45, e.p + bal], [.56, e.p - bal], [.69, e.p], [.8, e.p > 0 ? 6 : 0], [.86, 0]], t);
      const sobe = um([[0, ALT], [.16, ALT], [.27, e.y + 15], [.34, e.y], [.69, e.y], [.74, e.y + 4], [.86, ALT]], t);
      r.y = t < .2 ? Math.max(apoiado(r.p, 0), sobe) : sobe;
    }
    r.z = um([[0, 0], [.16, 0], [.33, zc], [.69, zc], [.86, 0]], t);
    r.giro = r.corpo = um([[0, 0], [.15, 0], [.33, v], [.68, v], [.84, 0]], t);
    r.quadrilX = um([[0, 0], [.2, 0], [.34, m.quadril], [.69, m.quadril], [.84, 0]], t);
    r.quadrilY = um(m.chao
      ? [[0, 92], [.2, 88], [.34, 86], [.7, 86], [1, 92]]
      : [[0, 93], [.1, 71], [.17, 96], [.27, e.y + 66], [.35, e.y + 60], [.5, e.y + 64], [.68, e.y + 61], [.75, e.y + 68], [.86, 74], [.93, 80], [1, 93]], t);
    r.quadrilZ = r.z;
    if (m.borda) r.obst = { tipo: m.borda, z: quina, lado: caixa ? 1 : lado, de: ANDA * .285, ate: ANDA * .715 };
  } else {
    const cai = m.cai || .76, s = m.nollie ? -1 : 1, alto = m.alto || 0, H = 46 + alto;
    const a = Math.min(1, Math.max(0, (t - .2) / (cai - .2)));
    r.p = s * um([[0, 0], [.13, 0], [.2, 29], [.27, 36], [.34, m.empina || 20], [.5, m.empina ? 20 : 0], [.6, 0]], t);
    r.y = Math.max(t < .24 || t > cai - .01 ? apoiado(r.p, 0) : 0, ALT + H * 4 * a * (1 - a) + (t > .2 && t < .5 ? 7 * (1 - suave((t - .2) / .3)) : 0));
    const de = m.de || .25, ate = m.ate || .6;
    r.flip = (m.flip || 0) * suave((t - de) / (ate - de));
    r.giro = (m.giro || 0) * suave((t - .19) / .44);
    r.corpo = (m.corpo || 0) * suave((t - .15) / .5);
    if (m.corpo == m.giro) r.giro = r.corpo;
    r.quadrilY = um([[0, 93], [.13, 70], [.21, 97], [.34, 118 + alto], [.5, 124 + alto], [cai - .1, 108], [cai, 88], [cai + .08, 72], [1, 93]], t);
    r.quadrilZ = 0;
  }
  r.frente = quadros(F[m.f], t);
  r.tras = quadros(T[m.t], t);
  r.instante = instantes(id).filter(x => x[0] <= t + 1e-6).pop()[1];
  return r;
}
