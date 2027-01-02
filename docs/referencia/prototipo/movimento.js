// O movimento das manobras, sem tela. Medidas em centímetros e graus, no regular.
// x = para onde anda · y = para cima · z = lado dos dedos.
// giro: + é o sentido do BS (horário visto de cima). flip: + é kickflip (a borda do calcanhar desce).
// Goofy é o espelho: quem desenha troca o sinal de z e dos giros.
export const MEIO = 40.5, LARG = 10.2, TRUCK = 18, ALT = 11, BORDA = 30, CANO = 30, CAIXA = 20, ANDA = 560;
export const bico = u => { const a = Math.abs(u) - 20; return a > 0 ? 6 * Math.pow(a / 20.5, 1.6) : 0 };
const rad = g => g * Math.PI / 180, prende = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = x => { x = prende(x, 0, 1); return x * x * (3 - 2 * x) };
// Velocidade ao passar por um quadro-chave. Só é zero onde o valor vira ou segura: nos outros, passa direto, sem frear.
const passo = (q, i, j) => (q[i + 1][j] - q[i][j]) / (q[i + 1][0] - q[i][0]);
const ritmo = (q, i, j) => {
  if (i == 0 || i == q.length - 1) return 0;
  const a = passo(q, i - 1, j), b = passo(q, i, j); if (a * b <= 0) return 0;
  const ha = q[i][0] - q[i - 1][0], hb = q[i + 1][0] - q[i][0];
  return 3 * (ha + hb) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
};
// quadros: [tempo, v1, v2...]; devolve os valores no tempo t, numa curva contínua que nunca passa do valor pedido
export function quadros(q, t) {
  if (t <= q[0][0]) return q[0].slice(1);
  for (let i = 1; i < q.length; i++) if (t <= q[i][0]) {
    const a = q[i - 1], b = q[i], h = b[0] - a[0], k = (t - a[0]) / h, k2 = k * k, k3 = k2 * k;
    return b.slice(1).map((v, n) => {
      const j = n + 1;
      return a[j] * (2 * k3 - 3 * k2 + 1) + v * (3 * k2 - 2 * k3) + h * (ritmo(q, i - 1, j) * (k3 - 2 * k2 + k) + ritmo(q, i, j) * (k3 - k2));
    });
  }
  return q[q.length - 1].slice(1);
}
const um = (q, t) => quadros(q, t)[0];
// Altura que o pé precisa, acima do centro do skate, para o shape e as rodas girarem embaixo sem encostar.
const folga = (u, ponta, p, flip) => {
  const s = Math.abs(Math.sin(rad(flip))), c = Math.cos(rad(flip)), i = Math.tan(rad(prende(p, -42, 42)));
  return u * i + 4 * Math.abs(i) + Math.max(0, LARG * s, 10 * s - ALT * c) + 2 + (ponta > 0 ? 8 : 9) * Math.sin(rad(Math.abs(ponta)));
};
const passaDe = (a, b) => (a + b + Math.hypot(a - b, 3)) / 2;

// Pé: [t, u (+ é nose), v (+ é dedos), ângulo (+ aponta pro nose), altura, solto (0 no shape, 1 no ar),
//      rola (+ apoia no lado de fora do tênis), ponta (+ calcanhar sobe, - ponta sobe)]
const pe = q => q.map(a => [...a, 0, 0, 0, 0, 0, 0, 0].slice(0, 8));
const F = {
  ollie: pe([[0, 15, 0, 20], [.1, 8, 0, 25, 0, 0, 4], [.17, 8, 0, 28, 0, 0, 18, -4], [.25, 18, 0, 26, 0, 0, 34, 2], [.33, 27, 0, 14, 0, 0, 18, 8], [.42, 27, 0, 10, 0, 0, 4, 6], [.62, 18, 0, 16], [1, 15, 0, 20]]),
  chute: pe([[0, 15, 0, 20], [.1, 6, -4, 45], [.17, 6, -4, 46, 0, 0, 14, -4], [.24, 18, -6, 42, 0, 0, 36], [.28, 27, -10, 36, 0, .03, 44, 10], [.31, 32, -16, 27, 4, .5, 30, 28], [.345, 33, -21, 19, 14, 1, 12, 38], [.4, 28, -18, 18, 19, 1, 4, 34], [.47, 21, -8, 18, 19, 1, 2, 26], [.55, 17, -1, 20, 11, 1, 0, 16], [.615, 17, 0, 20, 0, 0, 0, 6], [.68, 17, 0, 20], [1, 15, 0, 20]]),
  calcanhar: pe([[0, 15, 0, 20], [.1, 8, 4, 12], [.17, 8, 4, 12, 0, 0, 8, -4], [.24, 19, 5, 6, 0, 0, 14, -8], [.28, 26, 7, 0, 0, .03, 8, -16], [.31, 30, 14, -6, 4, .5, 3, -24], [.345, 31, 20, -10, 14, 1, 0, -20], [.4, 27, 17, -4, 19, 1, 0, -4], [.47, 20, 7, 12, 19, 1, 0, 14], [.55, 17, 1, 20, 11, 1, 0, 14], [.615, 17, 0, 20, 0, 0, 0, 6], [.68, 17, 0, 20], [1, 15, 0, 20]]),
  solta: pe([[0, 15, 0, 20], [.1, 11, 0, 18], [.17, 11, 0, 18, 0, 0, 6, -4], [.2, 12, 0, 18, 5, .1, 8, 4], [.235, 15, 0, 18, 16, .7, 8, 14], [.275, 16, 0, 18, 18, 1, 6, 24], [.42, 17, 0, 18, 17, 1, 2, 26], [.54, 17, 0, 18, 11, 1, 0, 16], [.62, 17, 0, 18, 0, 0, 0, 6], [.68, 17, 0, 18], [1, 15, 0, 20]]),
  late: pe([[0, 16, 0, 18], [.1, 33, 0, 8, 0, 0, 0, 8], [.17, 34, 0, 8, 0, 0, 0, 24], [.21, 34, 0, 8, 0, 0, 0, 34], [.28, 32, 0, 8, -8, .8, 0, 38], [.37, 23, -6, 22, 6, .6, 0, 20], [.445, 19, -9.5, 30, 2, 0, 8, 14], [.475, 19, -10.5, 30, 0, 0, 12, 32], [.51, 19, -21, 28, 12, 1, 4, 34], [.6, 18, -8, 22, 20, 1, 0, 26], [.68, 17, 0, 18, 10, 1, 0, 14], [.745, 17, 0, 18, 0, 0, 0, 5], [.8, 17, 0, 18], [1, 16, 0, 18]]),
  pisada: pe([[0, 16, 0, 18], [.1, 33, 0, 8, 0, 0, 0, 8], [.17, 34, 0, 8, 0, 0, 0, 24], [.21, 34, 0, 8, 0, 0, 0, 32], [.28, 31, 0, 8, 8, .8, 0, 14], [.38, 21, -4, 22, 12, .6], [.445, 18, -7, 24, 4], [.475, 18, -8, 24], [.53, 18, -17, 24, 4, 1, 6, 10], [.6, 18, -12, 22, 15, 1, 0, 6], [.7, 17, 0, 18, 13, 1, 0, 4], [.75, 17, 0, 18], [1, 16, 0, 18]]),
  meio: pe([[0, 15, 0, 20], [.08, 9, 0, 22], [.14, 9, 0, 24, 0, 0, 12, -4], [.21, 17, 0, 20, 0, 0, 24, 2], [.28, 21, 0, 12, 0, 0, 8, 6], [.34, 17, 0, 10], [1, 15, 0, 20]]),
  nose: pe([[0, 15, 0, 20], [.08, 8, 0, 24, 0, 0, 4], [.14, 8, 0, 26, 0, 0, 16, -4], [.21, 20, 0, 22, 0, 0, 32, 2], [.28, 30, 0, 10, 0, 0, 14, 8], [.34, 31, 0, 6, 0, 0, 0, 4], [.68, 31, 0, 6, 0, 0, 0, 4], [.82, 18, 0, 16], [1, 15, 0, 20]]),
  lado: pe([[0, 15, 0, 20], [.1, 6, -4, 45], [.17, 6, -4, 46, 0, 0, 14, -4], [.24, 18, -6, 42, 0, 0, 36], [.28, 26, -11, 36, 0, .03, 44, 10], [.31, 28, -19, 30, 4, .5, 30, 26], [.345, 27, -28, 22, 14, 1, 14, 34], [.4, 25, -28, 20, 20, 1, 6, 32], [.47, 21, -14, 18, 20, 1, 2, 26], [.55, 17, -2, 20, 11, 1, 0, 16], [.615, 17, 0, 20, 0, 0, 0, 6], [.68, 17, 0, 20], [1, 15, 0, 20]]),
  apoio: pe([[0, 15, 0, 20], [.15, 16, 0, 16, 0, 0, 0, 5], [.32, 17, 0, 10], [.7, 17, 0, 10], [.85, 16, 0, 14], [1, 15, 0, 20]]),
};
const T = {
  ollie: pe([[0, -22, 0, 2], [.1, -34, 0, 2, 0, 0, 0, 10], [.17, -35, 0, 2, 0, 0, 0, 24], [.21, -35, 0, 2, 0, 0, 0, 36], [.26, -33, 0, 2, -14, .7, 0, 44], [.33, -29, 0, 2, -3, .6, 0, 30], [.41, -25, 0, 2, 0, 0, 0, 14], [.5, -23, 0, 2, 0, 0, 0, 4], [.62, -22, 0, 2], [1, -22, 0, 2]]),
  solta: pe([[0, -22, 0, 2], [.1, -34, 0, 2, 0, 0, 0, 10], [.17, -35, 0, 2, 0, 0, 0, 24], [.21, -35, 0, 2, 0, 0, 0, 36], [.26, -33, 0, 2, -14, .8, 0, 46], [.33, -28, -1, 0, 2, 1, 0, 48], [.42, -23, -1, 0, 15, 1, 0, 40], [.5, -21, 0, 2, 17, 1, 0, 30], [.58, -21, 0, 2, 9, 1, 0, 18], [.65, -22, 0, 2, 0, 0, 0, 8], [.71, -22, 0, 2], [1, -22, 0, 2]]),
  puxa: pe([[0, -22, 0, 2], [.1, -34, 4, 0, 0, 0, 0, 12], [.17, -35, 4, 0, 0, 0, 0, 28], [.21, -34, -2, -4, 0, 0, 6, 40], [.26, -31, -15, -10, -10, .8, 6, 54], [.33, -27, -14, -8, 4, 1, 4, 60], [.42, -22, -5, -2, 15, 1, 0, 50], [.5, -21, -1, 2, 17, 1, 0, 38], [.58, -21, 0, 2, 9, 1, 0, 22], [.65, -22, 0, 2, 0, 0, 0, 9], [.71, -22, 0, 2], [1, -22, 0, 2]]),
  empurra: pe([[0, -22, 0, 2], [.1, -34, -2, 4, 0, 0, 0, 12], [.17, -35, -2, 4, 0, 0, 0, 28], [.21, -34, 4, 8, 0, 0, 0, 38], [.26, -31, 14, 10, -10, .8, 0, 44], [.33, -27, 13, 8, 4, 1, 0, 50], [.42, -22, 4, 4, 15, 1, 0, 46], [.5, -21, 1, 2, 17, 1, 0, 36], [.58, -21, 0, 2, 9, 1, 0, 22], [.65, -22, 0, 2, 0, 0, 0, 9], [.71, -22, 0, 2], [1, -22, 0, 2]]),
  late: pe([[0, -18, 0, 2], [.1, -8, 0, 4], [.17, -8, 0, 4, 0, 0, 14, -4], [.25, -18, 0, 2, 0, 0, 32], [.33, -28, 0, 2, 0, 0, 14, 8], [.455, -26, 0, 2, 1, .1, 0, 10], [.52, -22, 0, 2, 12, 1, 0, 30], [.61, -21, 0, 2, 17, 1, 0, 34], [.7, -21, 0, 2, 9, 1, 0, 20], [.775, -22, 0, 2, 0, 0, 0, 8], [.83, -22, 0, 2], [1, -22, 0, 2]]),
  borda: pe([[0, -22, 0, 2], [.08, -34, 0, 2, 0, 0, 0, 10], [.14, -35, 0, 2, 0, 0, 0, 24], [.175, -35, 0, 2, 0, 0, 0, 36], [.215, -33, 0, 2, -14, .7, 0, 44], [.275, -29, 0, 2, -3, .6, 0, 30], [.34, -26, 0, 2, 0, 0, 0, 12], [.42, -26, 0, 2, 0, 0, 0, 4], [.68, -26, 0, 2, 0, 0, 0, 4], [.76, -25, 0, 2, 1, .1, 0, 14], [.85, -22, 0, 2], [1, -22, 0, 2]]),
  tail: pe([[0, -22, 0, 2], [.08, -34, 0, 2, 0, 0, 0, 10], [.14, -35, 0, 2, 0, 0, 0, 24], [.175, -35, 0, 2, 0, 0, 0, 36], [.215, -34, 0, 2, -14, .7, 0, 42], [.27, -33, 0, 2, -4, .5, 0, 24], [.33, -32, 0, 2, 0, 0, 0, 4], [.68, -32, 0, 2], [.76, -28, 0, 2, 1, .1, 0, 12], [.85, -23, 0, 2], [1, -22, 0, 2]]),
  apoio: pe([[0, -22, 0, 2], [.12, -27, 0, 2, 0, 0, 0, 10], [.22, -31, 0, 2, 0, 0, 0, 5], [.34, -32, 0, 2], [.7, -32, 0, 2], [.8, -27, 0, 2, 0, 0, 0, 8], [.88, -22, 0, 2], [1, -22, 0, 2]]),
};
// Mãos, a partir do próprio ombro: [t, frente: para fora, altura, para a frente; trás: para fora, altura, para a frente]
const MAOS = {
  chao: [[0, 13, -45, 9, 13, -45, 6], [.11, 13, -42, 20, 17, -40, -14], [.18, 22, -36, 24, 24, -34, -6], [.27, 36, -15, 18, 39, -12, 2], [.46, 41, -16, 8, 42, -14, 4], [.68, 38, -24, 12, 40, -22, 6], [.84, 33, -33, 20, 35, -32, 8], [1, 13, -45, 9, 13, -45, 6]],
  borda: [[0, 15, -44, 10, 16, -43, 4], [.09, 14, -41, 20, 18, -39, -14], [.15, 22, -35, 24, 24, -34, -4], [.23, 36, -15, 20, 38, -12, 2], [.36, 40, -24, 14, 42, -19, 2], [.5, 42, -20, 10, 43, -17, 4], [.67, 40, -23, 12, 42, -20, 4], [.8, 34, -30, 18, 36, -30, 8], [1, 15, -44, 10, 16, -43, 4]],
};

export const MANOBRAS = {
  'ollie': { nome: 'Ollie', f: 'ollie', t: 'ollie' },
  'kickflip': { nome: 'Kickflip', flip: 360, f: 'chute', t: 'solta' },
  'heelflip': { nome: 'Heelflip', flip: -360, f: 'calcanhar', t: 'solta' },
  'nollie-late-flip': { nome: 'Nollie late flip', flip: 360, f: 'late', t: 'late', nollie: 1, de: .475, ate: .7, cai: .8 },
  'varial': { nome: 'Varial', giro: 180, f: 'solta', t: 'puxa' },
  'shove-it': { nome: 'Shove-it', giro: -180, f: 'solta', t: 'empurra' },
  'bs-180': { nome: 'BS 180', giro: 180, corpo: 180, f: 'ollie', t: 'ollie' },
  'fs-180': { nome: 'FS 180', giro: -180, corpo: -180, f: 'ollie', t: 'ollie' },
  'bs-flip': { nome: 'BS flip', giro: 180, corpo: 180, flip: 360, f: 'chute', t: 'solta' },
  'bs-heelflip': { nome: 'BS heelflip', giro: 180, corpo: 180, flip: -360, f: 'calcanhar', t: 'solta' },
  'varial-kickflip': { nome: 'Varial flip', giro: 180, flip: 360, f: 'chute', t: 'puxa' },
  'varial-heelflip': { nome: 'Varial heelflip', giro: -180, flip: -360, f: 'calcanhar', t: 'empurra' },
  'tre-flip': { nome: '360 flip', giro: 360, flip: 360, pico: 58, f: 'chute', t: 'puxa', alto: 6 },
  'hardflip': { nome: 'Hardflip', giro: -180, flip: 360, empina: 50, f: 'lado', t: 'empurra', alto: 6 },
  'bigspin': { nome: 'BS bigspin', giro: 360, corpo: 180, f: 'solta', t: 'puxa', alto: 4 },
  'double-kickflip': { nome: 'Double kickflip', flip: 720, f: 'chute', t: 'solta', alto: 10 },
  'double-heelflip': { nome: 'Double heelflip', flip: -720, f: 'calcanhar', t: 'solta', alto: 10 },
  // borda: vira = sinal do quarto de volta quando a borda está do lado dos dedos (FS). No BS, o contrário.
  'noseslide': { nome: 'Noseslide', borda: 'quina', vira: 1, f: 'nose', t: 'borda', quadril: 11 },
  'tailslide': { nome: 'Tailslide', borda: 'quina', vira: -1, f: 'meio', t: 'tail', quadril: -11 },
  'boardslide': { nome: 'Boardslide', borda: 'cano', vira: 1, f: 'meio', t: 'borda', quadril: 0 },
  'noseblunt': { nome: 'Noseblunt', borda: 'quina', vira: -1, blunt: 1, f: 'nose', t: 'borda', quadril: 9 },
  '50-50': { nome: '50-50', borda: 'quina', vira: 0, f: 'meio', t: 'borda', quadril: 0 },
  'nosegrind': { nome: 'Nosegrind', borda: 'quina', vira: 0, pontal: -12, f: 'nose', t: 'tail', quadril: 11 },
  'manual': { nome: 'Manual', pontal: 9, f: 'apoio', t: 'apoio', quadril: -11, chao: 1 },
  'ollie-manual': { nome: 'Ollie manual', borda: 'caixa', pontal: 9, f: 'meio', t: 'borda', quadril: -11 },
  'ollie-nose-manual': { nome: 'Ollie nose manual', borda: 'caixa', pontal: -9, f: 'nose', t: 'borda', quadril: 9 },
};
export const temLado = id => ['quina', 'cano'].includes(MANOBRAS[id].borda);

// As formas de mandar a mesma manobra. A primeira é a que abre.
export function formas(id) {
  const erro = (k, nome) => ({ id: k, nome, erro: true });
  if (temLado(id)) return [{ id: 'paralelo', nome: 'Entrada paralela' }, { id: 'angulado', nome: 'Entrada angulada' }, ...(id == 'noseslide' ? [erro('quadril', 'Erro: quadril pro lado do chão')] : [])];
  if (id == 'nollie-late-flip') return [{ id: 'ponta', nome: 'Ponta do pé na borda' }, { id: 'pisada', nome: 'Chute pra baixo' }, erro('centro', 'Erro: toque no meio')];
  if (id == 'kickflip') return [{ id: 'certo', nome: 'Certo' }, erro('peito', 'Erro: peito dobrado')];
  if (id == 'fs-180') return [{ id: 'certo', nome: 'Certo' }, erro('trava', 'Erro: ombro para no meio')];
  return [{ id: 'certo', nome: 'Certo' }];
}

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
export function instantes(id, forma) {
  const m = MANOBRAS[id], b = m.nollie ? 'Bate o nose' : 'Batida';
  if (m.chao) return [[0, 'Anda'], [.22, 'Levanta'], [.34, 'Equilibra'], [.72, 'Desce'], [.84, 'Sai andando']];
  if (m.borda == 'caixa') return [[0, 'Chega'], [.1, b], [.17, 'Sobe'], [.33, 'Equilibra'], [.72, 'Desce'], [.86, 'Sai andando']];
  if (forma == 'quadril') return [[0, 'Chega'], [.1, b], [.17, 'Sobe e vira'], [.32, 'Encaixa'], [.4, 'O pé foge'], [.58, 'Cai pra fora']];
  if (m.borda) return [[0, 'Chega'], [.1, b], [.17, m.vira ? 'Sobe e vira' : 'Sobe'], [.32, 'Encaixa'], [.4, 'Desliza'], [.68, m.vira ? 'Volta' : 'Sai'], [.86, 'Sai andando']];
  if (m.nollie) return [[0, 'Anda'], [.13, b], [.21, 'Sobe e nivela'], [.43, forma == 'pisada' ? 'Pisa' : 'Toca'], [.49, forma == 'centro' ? 'Meia volta' : 'Giro'], ...(forma == 'centro' ? [[.66, 'Cai fora']] : [[.68, 'Pega no ar'], [.79, 'Cai'], [.9, 'Sai andando']])];
  if (forma == 'peito') return [[0, 'Anda'], [.12, b], [.21, 'Sobe'], [.27, 'Chute'], [.34, 'O skate foge'], [.7, 'Cai atrás dele']];
  if (forma == 'trava') return [[0, 'Arma'], [.12, b], [.21, 'Sobe'], [.34, 'O ombro para'], [.7, 'Cai de lado'], [.86, 'O skate trava']];
  const meio = m.flip ? [[.27, 'Chute'], [.34, 'Giro'], [.57, 'Pega no ar']] : m.corpo || m.giro ? [[.27, 'Giro'], [.57, 'Pega no ar']] : [[.3, 'Nivela']];
  return [[0, m.corpo ? 'Arma' : 'Anda'], [.12, b], [.21, 'Sobe'], ...meio, [.7, 'Cai'], [.86, 'Sai andando']];
}

// Distância que o skate anda de lado até encaixar, somando a curva feita no chão e a viagem no ar
const TL = .33;
const desvio = (rumo, tp, t) => { let d = 0; const n = 66; for (let i = 0; i < n; i++) { const s = (i + .5) * TL / n; if (s > t) break; d += Math.tan(rad(um(rumo, Math.min(s, tp)))) * ANDA * TL / n * (s < tp ? 1 : 1 - .55 * (s - tp) / (TL - tp)) } return d };

// lado: +1 FS (borda nos dedos), -1 BS (borda no calcanhar)
export function pose(id, t, lado = 1, forma) {
  const m = MANOBRAS[id]; forma = forma || formas(id)[0].id;
  const r = { x: 0, z: 0, flip: 0, giro: 0, corpo: 0, rola: 0, truck: 0, mundo: ANDA * t, obst: null, erro: false };
  let pf = F[m.f], pt = T[m.t], qx = 0, avanco = 0, extra = 0, incl = 0, solo = 0, maos = MAOS.chao, cabeca, olhar;
  if (m.borda || m.chao) {
    const caixa = m.borda == 'caixa', reto = m.chao || caixa, erro = forma == 'quadril', tp = .14; maos = MAOS.borda;
    const e = reto ? { y: apoiado(m.pontal, caixa ? CAIXA : 0), d: 0, p: m.pontal } : encaixe(m);
    const quina = reto ? 0 : lado * (m.borda == 'cano' ? 26 : m.blunt ? 14 : m.vira ? e.d : 22);
    const zc = reto ? 0 : m.blunt ? quina - lado * e.d : m.vira && m.borda != 'cano' ? 0 : quina;
    const v = (m.vira || 0) * lado * 90, sv = Math.sign(v);
    if (m.chao) {
      r.p = um([[0, 0], [.2, 0], [.33, e.p + 2], [.44, e.p - 1.5], [.55, e.p + 1.5], [.7, e.p], [.8, 0]], t);
      r.y = apoiado(r.p, 0);
    } else {
      const bal = e.p && !m.blunt ? 1.5 : 0, chega = m.vira == 1 && m.borda == 'quina' ? 7 : 0;
      r.p = um([[0, 0], [.09, 0], [.14, 28], [.175, 33], [.215, 41], [.27, m.blunt ? 6 : 17], [.32, e.p + chega], [.37, e.p], [.46, e.p + bal], [.57, e.p - bal], [.68, e.p], [.76, e.p > 0 ? 6 : 2], [.85, 0]], t);
      const sobe = um([[0, ALT], [.15, ALT], [.26, e.y + 13], [.335, e.y + (chega ? 1.5 : 0)], [.37, e.y], [.68, e.y], [.73, e.y + 4], [.85, ALT]], t);
      r.y = t < .2 ? Math.max(apoiado(r.p, 0), sobe) : sobe;
    }
    // no chão, quem vira é o truck: o rumo muda, o shape inclina e só depois vem a batida
    const ang = forma == 'angulado', rumo = reto ? [[0, 0]] : ang ? [[0, 17], [.05, 17], [.14, m.vira ? 26 : 19]] : [[0, 0], [.045, -5], [.09, 2], [.14, m.vira ? 12 : 7]];
    const aponta = lado * um(rumo, tp);
    r.corpo = t < tp ? lado * um(rumo, t) : um([[tp, aponta], [.2, aponta + (v - aponta) * .34], [.27, aponta + (v - aponta) * .8], [.33, v], [.67, v], [.73, v * .5], [.79, v * .06], [.86, reto ? 0 : -lado * 6], [1, 0]], t);
    const curva = s => s < tp ? lado * (um(rumo, s + .008) - um(rumo, s - .008)) / .016 : s > .87 && !reto ? lado * 42 : 0;
    r.truck = prende(curva(t) * .075, -15, 15) * (t < tp - .02 ? 1 : t > .87 ? suave((1 - t) / .05) : suave((tp + .03 - t) / .05)); r.rola = r.truck * .62;
    r.giro = r.corpo;
    // quem para em cima da borda também pula pro lado: a chegada é sempre do lado de fora dela
    const total = desvio(rumo, tp, TL), pulo = reto ? 0 : Math.max(0, (ang ? 52 : 25) - ((quina - zc) * lado + total));
    r.z = t < TL ? zc - lado * (total - desvio(rumo, tp, t) + pulo * (1 - suave((t - tp) / (TL - tp)))) : reto ? 0 : um([[TL, zc], [.68, zc], [.85, quina - lado * 27], [1, quina - lado * 35]], t);
    qx = um([[0, 0], [.16, 0], [.34, m.quadril], [.67, m.quadril], [.82, 0]], t); incl = qx * .35;
    r.quadrilY = um(m.chao
      ? [[0, 90], [.18, 84], [.34, 84], [.7, 84], [.85, 78], [1, 90]]
      : [[0, 90], [.04, 84], [.09, 66], [.14, 84], [.18, 99], [.27, e.y + 67], [.335, e.y + 65], [.39, e.y + 54], [.5, e.y + 62], [.66, e.y + 59], [.72, e.y + 68], [.84, 82], [.91, 68], [1, 90]], t);
    // ombro puxa, quadril segue, skate por último. De costas pro caminho, o ombro fica quase na linha da borda.
    const fo = v < 0 ? .84 : .36;
    r.ombro = um([[0, -12], [.05, -sv * 20 - 6], [.11, sv * 8], [.18, v * .62], [.28, v * Math.min(1, fo * 1.12)], [.36, v * fo], [.62, v * fo], [.69, v * fo * .35], [.77, -sv * 8], [.88, -10], [1, -12]], t);
    r.quadrilGiro = um([[0, lado * um(rumo, 0)], [.1, lado * um(rumo, .1)], [.17, aponta + sv * 12], [.25, v * .66], [.33, v * .93], [.66, v * .93], [.73, v * .3], [.83, 0], [1, 0]], t);
    cabeca = um([[0, -72], [.12, -66], [.3, -82], [.6, -88], [.8, -80], [1, -72]], t);
    olhar = um([[0, 16], [.12, 32], [.34, 36], [.5, 22], [.7, 30], [.9, 16], [1, 10]], t);
    if (m.borda) r.obst = { tipo: m.borda, z: quina, lado: caixa ? 1 : lado, de: ANDA * .285, ate: ANDA * .715 };
    if (erro) {
      r.erro = true; const s = .42, para = x => x < s ? x : s + (1 - Math.exp(-(x - s) * 11)) / 11; r.mundo = ANDA * para(t);
      qx = um([[0, 0], [.16, 0], [.34, -15], [.45, -24], [.58, -36], [1, -37]], t); incl = um([[0, 0], [.16, 0], [.34, -8], [.48, -22], [.66, -6], [1, 0]], t);
      if (t > .33) {
        const b = { ombro: r.ombro, quadrilY: r.quadrilY, p: r.p, y: r.y, quadrilGiro: r.quadrilGiro, cabeca }, w = suave((t - .33) / .09);
        r.corpo = v; r.quadrilGiro = v * .9; r.truck = r.rola = 0; r.z = um([[.33, zc], [.48, zc], [.64, zc - lado * 10], [1, zc - lado * 12]], t); r.ombro = um([[.33, v * .8], [.5, v * .55], [1, v * .7]], t);
        r.giro = um([[.33, v], [.47, v], [.66, v * .72], [1, v * .66]], t); r.x = um([[.46, 0], [.58, 20], [.72, 42], [1, 54]], t);
        r.p = um([[.33, 7], [.38, 0], [.46, 5], [.54, 20], [.64, 0]], t); r.y = um([[.33, e.y + 1], [.47, e.y], [.55, 24], [.64, ALT]], t);
        r.quadrilY = um([[.33, e.y + 62], [.4, e.y + 52], [.5, 76], [.6, 68], [.72, 74], [1, 88]], t); 
        cabeca = um([[.33, -82], [.5, -60], [.7, -70]], t);
        for (const k of ['ombro', 'quadrilY', 'p', 'y', 'quadrilGiro']) r[k] = b[k] + (r[k] - b[k]) * w;
        cabeca = b.cabeca + (cabeca - b.cabeca) * w;
      }
      solo = suave((t - .42) / .15);
      pf = pe([...F.nose.filter(a => a[0] <= .34), [.47, 31, 0, 8], [.505, 29, lado * 5, 9, 12, .7, 0, 18], [.55, 23, lado * 16, 10, 16, 1, 0, 26], [.61, 2, lado * 17, 14, 9, 1, 0, 24], [.67, -18, lado * 11, 14, 3, 1, 0, 10], [.72, -20, lado * 9, 14, 0, 1], [1, -20, lado * 9, 14, 0, 1]]);
      pt = pe([...T.borda.filter(a => a[0] <= .33), [.4, -29, 0, 2], [.48, -45, -3, 0, 4, 1, 0, 14], [.555, -53, -5, 0, 0, 1], [1, -53, -5, 0, 0, 1]]);
      maos = [...MAOS.borda.filter(a => a[0] <= .36), [.48, 38, 14, 18, 44, 10, -12], [.66, 40, -12, 18, 42, -14, 4], [1, 20, -42, 12, 20, -42, 8]];
    }
  } else {
    const cai = m.cai || .76, s = m.nollie ? -1 : 1, alto = m.alto || 0, H = 46 + alto, c = m.corpo || 0, sc = Math.sign(c);
    const a = prende((t - .2) / (cai - .2), 0, 1);
    r.p = s * um([[0, 0], [.11, 0], [.17, 28], [.2, 33], [.26, m.pico || 44], [.34, m.empina || (m.pico ? 40 : 24)], [.46, m.empina ? 20 : m.pico ? 8 : 3], [.53, -3], [.62, 0]], t);
    const arco = H * 4 * a * (1 - a) + (t > .2 && t < .5 ? 7 * (1 - suave((t - .2) / .3)) : 0);
    r.y = Math.max(t < .24 || t > cai - .01 ? apoiado(r.p, 0) : 0, ALT + arco);
    const de = m.de || .285, ate = m.ate || .6;
    r.flip = (m.flip || 0) * suave((t - de) / (ate - de));
    r.corpo = c * suave((t - .17) / .47);
    r.giro = c && c == m.giro ? r.corpo : (m.giro || 0) * suave((t - .185) / .435);
    // no 180 uma curva curta dos trucks já começa o giro antes da batida
    if (c) { r.truck = sc * 9 * um([[0, 0], [.03, -.5], [.07, .2], [.12, 1], [.17, 0], [.85, 0], [.9, -.5], [1, 0]], t); r.rola = r.truck * .6 }
    r.quadrilY = um([[0, 90], [.05, 85], [.115, 65], [.17, 84], [.21, 100], [.34, 120 + alto], [.48, 126 + alto], [cai - .1, 110], [cai, 90], [cai + .07, 68], [.94, 82], [1, 90]], t);
    r.ombro = c ? um([[0, -10], [.06, -sc * 20], [.115, -sc * 34], [.18, sc * 24], [.32, c * .6], [.48, c * .9], [.64, c], [1, c + 10]], t)
      : um([[0, -12], [.11, -6], [.2, -4 - Math.sign(m.giro || 0) * 5], [.45, -2 - Math.sign(m.giro || 0) * 9], [.7, -6], [1, -12]], t);
    r.quadrilGiro = c ? um([[0, 0], [.13, -sc * 8], [.2, sc * 14], [.34, c * .48], [.5, c * .87], [.64, c], [1, c]], t) : 0;
    cabeca = c > 0 ? um([[0, -72], [.08, -40], [.17, 30], [.32, 118], [.55, 190], [.8, 236], [1, 252]], t)
      : c < 0 ? um([[0, -72], [.1, -58], [.18, -92], [.34, -126], [.6, -116], [1, -108]], t)
      : um([[0, -72], [.1, -58], [.2, -44], [.45, -34], [.72, -42], [.9, -62], [1, -72]], t);
    olhar = um([[0, 12], [.1, 36], [.3, 40], [.55, 46], [.76, 40], [.9, 22], [1, 12]], t);
    const fica = s0 => { const p = x => x < s0 ? x : s0 + (1 - Math.exp(-(x - s0) * 10)) / 10; r.mundo = ANDA * p(t) };
    if (forma == 'pisada') { pf = F.pisada; r.y -= 13 * um([[.47, 0], [.58, 1], [.7, .55], [.79, 0]], t); r.quadrilY -= 9 * um([[.44, 0], [.5, 1], [.66, .4], [.8, 0]], t) }
    if (forma == 'centro') {
      r.erro = true; r.flip = 180 * suave((t - .475) / .17); solo = suave((t - .56) / .19); fica(.76);
      if (t > .5) r.y = Math.max(6.8, ALT + arco - 16 * suave((t - .5) / .2));
      pf = pe([...F.late.filter(q => q[0] < .44), [.445, 18, -1, 22, 2], [.475, 18, -1.5, 22, 0, 0, 0, 10], [.53, 18, -14, 24, 10, 1, 0, 16], [.62, 21, -27, 26, 14, 1, 0, 24], [.7, 23, -31, 26, 4, 1, 0, 14], [.77, 23, -31, 26, 0, 1], [1, 23, -30, 26, 0, 1]]);
      pt = pe([...T.late.filter(q => q[0] < .5), [.54, -21, 8, 2, 13, 1, 0, 24], [.63, -21, 25, 2, 14, 1, 0, 28], [.71, -21, 31, 2, 4, 1, 0, 16], [.78, -21, 31, 2, 0, 1], [1, -21, 30, 2, 0, 1]]);
      maos = [...MAOS.chao.filter(q => q[0] < .5), [.66, 42, 2, 14, 43, 4, -2], [.82, 34, -30, 20, 36, -28, 6], [1, 18, -43, 12, 18, -43, 6]];
    }
    if (forma == 'peito') {
      r.erro = true; extra = 26 * um([[.05, 0], [.12, .7], [.3, 1], [.76, 1], [1, .1]], t); avanco = -13 * um([[.06, 0], [.16, .6], [.35, 1], [.8, 1], [1, 0]], t);
      r.z = um([[.27, 0], [.42, 19], [.55, 32], [.76, 40], [1, 44]], t); r.x = um([[.3, 0], [.76, 6], [1, 60]], t); solo = suave((t - .34) / .36); fica(.78);
      pf = pe([...F.chute.filter(q => q[0] < .45), [.47, 24, -18, 20, 20, 1, 0, 22], [.62, 19, -11, 18, 20, 1, 0, 24], [.73, 17, -8, 18, 4, 1, 0, 12], [.79, 17, -7, 18, 0, 1], [1, 17, -7, 18, 0, 1]]);
      pt = pe([...T.solta.filter(q => q[0] < .4), [.43, -22, -10, 0, 16, 1, 0, 38], [.6, -20, -13, 2, 20, 1, 0, 32], [.72, -20, -10, 2, 4, 1, 0, 18], [.8, -20, -9, 2, 0, 1], [1, -20, -9, 2, 0, 1]]);
    }
    if (forma == 'trava') {
      r.erro = true; const k = um([[.3, 0], [.5, 1]], t), alvo = -96; r.corpo = r.corpo * (1 - k) + Math.max(r.corpo, alvo) * k; if (t > .5) r.corpo = alvo; r.giro = r.corpo; r.truck = r.rola = 0;
      r.ombro = um([[0, -10], [.06, 12], [.115, 20], [.18, -18], [.32, -62], [.5, -66], [.8, -78], [1, -90]], t); r.quadrilGiro = um([[0, 0], [.13, 6], [.2, -12], [.34, -60], [.5, -86], [1, -92]], t);
      cabeca = um([[0, -72], [.18, -76], [.5, -80], [1, -88]], t); fica(.765); solo = suave((t - .82) / .12);
      avanco = um([[.74, 0], [.84, 12], [1, 34]], t); extra = um([[.74, 0], [.85, 16], [1, 6]], t); r.x = um([[.8, 0], [1, -6]], t);
      pf = pe([...F.ollie.filter(q => q[0] < .7), [.82, 16, 0, 18], [.9, 15, 24, 12, 9, 1, 0, 10], [.965, 14, 38, 10, 0, 1], [1, 14, 38, 10, 0, 1]]);
      pt = pe([...T.ollie.filter(q => q[0] < .7), [.86, -22, 0, 2, 0, 0, 0, 20], [.94, -21, 18, 4, 7, 1, 0, 20], [1, -20, 32, 4, 0, 1]]);
    }
  }
  const dist = prende(79 - (r.quadrilY - r.y * (1 - solo)), -6, 34);
  r.quadrilX = qx; r.recuo = 4 + Math.max(0, dist) * .36 - avanco; r.quadrilZ = r.erro ? r.z * (m.borda ? 1 : 0) : r.z;
  r.curva = 7 + Math.max(0, dist) * .95 + extra; r.inclina = incl;
  // o pescoço vira no máximo 80 graus em relação ao ombro
  r.cabeca = r.ombro + prende(cabeca - r.ombro, -80, 80); r.olhar = olhar;
  r.solo = solo; r.frente = quadros(pf, t); r.tras = quadros(pt, t);
  for (const q of [r.frente, r.tras]) q[7] = q[3] + (passaDe(q[3], folga(q[0], q[6], r.p, r.flip)) - q[3]) * (1 - solo); r.maos = quadros(maos, t);
  r.instante = instantes(id, forma).filter(x => x[0] <= t + 1e-6).pop()[1];
  return r;
}

// O que observar em cada instante. Frase curta, uma ideia.
export function dica(id, instante, lado = 1, forma) {
  const m = MANOBRAS[id]; forma = forma || formas(id)[0].id;
  if (temLado(id) && m.vira) {
    const frente = m.vira * lado < 0, ang = forma == 'angulado', junto = m.vira == 1;
    const onde = { noseslide: 'O nose pisa a borda primeiro. O joelho da frente dobra e recebe o peso.', tailslide: 'O tail senta na borda. O joelho da frente fica alto.', boardslide: 'O meio do skate senta no cano, um truck de cada lado.', noseblunt: 'As rodas da frente passam por cima e descem na borda.' }[id];
    return {
      'Chega': ang ? 'Vem de longe, já apontado pra borda. O truck fecha a curva no fim.' : 'Anda do lado da borda, reto. No fim, uma curva curta do truck aponta pra ela.',
      'Batida': ang ? junto ? 'Uma parte do giro já foi feita no chão. Falta pouco no ar.' : 'O ângulo ajuda a chegar, mas aumenta o giro que falta.' : 'O ombro arma pro lado contrário e solta na batida.',
      'Sobe e vira': 'Nesta ordem: ombro, quadril, skate.',
      'Encaixa': onde,
      'Desliza': frente ? 'Peito aberto pro caminho, quadril em cima da borda.' : 'De costas: ombro quase na linha da borda, olho por cima dele.',
      'O pé foge': 'O quadril ficou do lado do chão. Sem peso no nose, o pé de trás escorrega.',
      'Cai pra fora': 'Pra corrigir, leve o queixo e o quadril pro pé da frente já na subida.',
      'Volta': 'O ombro volta primeiro e puxa o skate.', 'Sai andando': 'Quatro rodas juntas, joelhos dobrados.'
    }[instante] || '';
  }
  if (m.borda == 'quina') return { 'Chega': forma == 'angulado' ? 'Vem apontado pra borda. No ar, o skate precisa alinhar com ela.' : 'Quase paralelo, com uma curva curta do truck no fim.', 'Batida': 'Ombros na linha do skate.', 'Sobe': 'O skate sobe mais alto que a borda e vai pro lado junto com o corpo.', 'Encaixa': id == '50-50' ? 'Os dois trucks descem juntos.' : 'O truck da frente desce. O tail fica no alto.', 'Desliza': 'Quadril em cima da borda.', 'Sai': 'Um toque no tail no fim da borda.', 'Sai andando': 'Quatro rodas juntas, joelhos dobrados.' }[instante] || '';
  if (id == 'nollie-late-flip') return {
    'Anda': 'Pé da frente no meio do nose. O de trás perto dos parafusos da frente.', 'Bate o nose': 'O calcanhar da frente sobe. Quem empurra é a ponta do pé.', 'Sobe e nivela': 'O pé de trás arrasta até o tail e deixa o skate reto.',
    'Toca': forma == 'centro' ? 'O pé desceu no meio. Não tem alavanca pra virar.' : 'Só a ponta, na borda do calcanhar, com o calcanhar alto.', 'Pisa': 'A sola inteira empurra a borda pra baixo.',
    'Giro': forma == 'pisada' ? 'Gira, mas o skate desce junto. Pede nollie mais alto.' : 'O pé sai pra fora e sobe na hora. O skate gira sem cair.', 'Meia volta': 'Para de cabeça pra baixo.', 'Cai fora': 'Pra corrigir, mire a borda e tire o pé na hora.', 'Pega no ar': 'Joelhos altos até ver a lixa.', 'Cai': 'Pés nos parafusos.', 'Sai andando': 'Joelhos dobrados.'
  }[instante] || '';
  if (m.f == 'chute' || m.f == 'lado') return {
    'Anda': 'Pé da frente atrás dos parafusos, calcanhar um pouco pra fora.', 'Arma': 'O ombro torce pro lado contrário antes da batida.', 'Batida': forma == 'peito' ? 'O peito dobra e o quadril fica pra trás.' : 'O calcanhar de trás sobe: a batida é com a ponta do pé.', 'Sobe': 'O pé da frente tomba e arrasta a lateral do tênis na lixa.',
    'Chute': forma == 'peito' ? 'Com o corpo atrás, o pé empurra o skate pra frente.' : 'No canto do nose, o tornozelo estala pra fora.', 'O skate foge': 'Ele gira certo, mas longe de você.', 'Cai atrás dele': 'Pra corrigir, quadril em cima dos parafusos e peito alto.', 'Giro': 'O joelho sobe e sai do caminho.', 'Pega no ar': 'O pé da frente encontra a lixa primeiro.', 'Cai': 'Os dois pés nos parafusos.', 'Sai andando': 'Mãos baixas, peito alto.'
  }[instante] || '';
  if (m.f == 'calcanhar') return { 'Anda': 'Ponta do pé da frente pra fora da lixa.', 'Arma': 'O ombro torce pro lado contrário antes da batida.', 'Batida': 'O calcanhar de trás sobe: a batida é com a ponta do pé.', 'Sobe': 'O pé da frente sobe quase reto.', 'Chute': 'A ponta levanta e o calcanhar é o último a soltar.', 'Giro': 'O joelho sobe e sai do caminho.', 'Pega no ar': 'O pé da frente encontra a lixa primeiro.', 'Cai': 'Os dois pés nos parafusos.', 'Sai andando': 'Joelhos dobrados.' }[instante] || '';
  if (m.corpo) return { 'Arma': 'Cabeça e ombro torcem pro lado contrário. O truck já começa a curva.', 'Batida': forma == 'trava' ? 'Até aqui está certo.' : 'O ombro solta antes do tail bater.', 'Sobe': 'Ollie primeiro. O quadril vem atrás do ombro.', 'Giro': id == 'bs-180' ? 'Queixo no ombro de trás. Esta metade é às cegas.' : 'O peito abre e você já vê a queda.', 'O ombro para': 'A cabeça travou, e o resto do corpo para com ela.', 'Cai de lado': 'O skate chega atravessado.', 'O skate trava': 'Pra corrigir, continue virando a cabeça até o fim.', 'Pega no ar': 'O skate termina o giro junto com o pé.', 'Cai': 'Peito em cima do skate.', 'Sai andando': 'Sai de switch, joelhos dobrados.' }[instante] || '';
  if (m.giro) return { 'Anda': 'Ombros na linha do skate.', 'Batida': m.giro > 0 ? 'O pé de trás raspa o tail pra trás do corpo.' : 'O pé de trás empurra o tail pra frente do corpo.', 'Sobe': 'Os dois pés saem do caminho.', 'Giro': 'O skate gira embaixo. O ombro fica quase parado.', 'Pega no ar': 'Espere os parafusos chegarem embaixo do pé.', 'Cai': 'Quatro rodas juntas.', 'Sai andando': 'Joelhos dobrados.' }[instante] || '';
  return { 'Anda': 'Em pé e solto.', 'Batida': 'O calcanhar de trás sobe: a batida é com a ponta do pé.', 'Sobe': 'O pé da frente tomba e a lateral do tênis arrasta na lixa.', 'Nivela': 'O pé da frente empurra o nose e o joelho de trás sobe.', 'Cai': 'Joelhos recebem a queda.', 'Chega': 'Risque no chão o ponto da batida.', 'Levanta': 'O quadril senta pra trás. O pé não puxa.', 'Equilibra': 'Corrija com quadril e joelhos, não com os braços.', 'Desce': 'Solte o peso no meio do skate.', 'Sai andando': 'Mãos baixas, peito alto.' }[instante] || '';
}
