// O movimento das manobras, sem tela. Medidas em centímetros e graus, no regular.
// x = para onde anda · y = para cima · z = lado dos dedos.
// giro: + é o sentido do BS (horário visto de cima). flip: + é kickflip (a borda do calcanhar desce).
// Goofy é o espelho: quem desenha troca o sinal de z e dos giros.
import textos from '../conteudo/movimento.json';

/** Um quadro-chave: [tempo, valor, valor...]. */
type Quadro = number[];
export type Lado = 1 | -1;
export type Instante = [tempo: number, nome: string];
export type IdForma = keyof typeof textos.formas;
export interface Forma {
  id: IdForma;
  nome: string;
  erro?: true;
}

interface Movimento {
  nome: string;
  f: keyof typeof F;
  t: keyof typeof T;
  flip?: number;
  giro?: number;
  corpo?: number;
  alto?: number;
  empina?: number;
  pico?: number;
  nollie?: 1;
  de?: number;
  ate?: number;
  cai?: number;
  borda?: 'quina' | 'cano' | 'caixa';
  vira?: -1 | 0 | 1;
  blunt?: 1;
  pontal?: number;
  quadril?: number;
  chao?: 1;
}

export interface Obstaculo {
  tipo: 'quina' | 'cano' | 'caixa';
  z: number;
  lado: number;
  de: number;
  ate: number;
}

/** Onde está cada coisa num instante. Centímetros e graus. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  p: number;
  flip: number;
  giro: number;
  corpo: number;
  rola: number;
  truck: number;
  mundo: number;
  obst: Obstaculo | null;
  erro: boolean;
  quadrilX: number;
  quadrilY: number;
  quadrilZ: number;
  quadrilGiro: number;
  ombro: number;
  cabeca: number;
  olhar: number;
  recuo: number;
  curva: number;
  inclina: number;
  /** 0 com os pés no skate, 1 com a pessoa no chão */
  solo: number;
  /** [u, v, ângulo, altura, solto, rola, ponta, altura no ar] */
  frente: number[];
  tras: number[];
  maos: number[];
  instante: string;
}

export const MEIO = 40.5,
  LARG = 10.2,
  TRUCK = 18,
  ALT = 11,
  BORDA = 30,
  CANO = 30,
  CAIXA = 20,
  ANDA = 560;
export const bico = (u: number) => {
  const a = Math.abs(u) - 20;
  return a > 0 ? 6 * Math.pow(a / 20.5, 1.6) : 0;
};
const rad = (g: number) => (g * Math.PI) / 180,
  prende = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (x: number) => {
  x = prende(x, 0, 1);
  return x * x * (3 - 2 * x);
};
// Velocidade ao passar por um quadro-chave. Só é zero onde o valor vira ou segura: nos outros, passa direto, sem frear.
const passo = (q: Quadro[], i: number, j: number) => (q[i + 1][j] - q[i][j]) / (q[i + 1][0] - q[i][0]);
const ritmo = (q: Quadro[], i: number, j: number) => {
  if (i === 0 || i === q.length - 1) return 0;
  const a = passo(q, i - 1, j),
    b = passo(q, i, j);
  if (a * b <= 0) return 0;
  const ha = q[i][0] - q[i - 1][0],
    hb = q[i + 1][0] - q[i][0];
  return (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
};
// quadros: [tempo, v1, v2...]; devolve os valores no tempo t, numa curva contínua que nunca passa do valor pedido
export function quadros(q: Quadro[], t: number): number[] {
  if (t <= q[0][0]) return q[0].slice(1);
  for (let i = 1; i < q.length; i++)
    if (t <= q[i][0]) {
      const a = q[i - 1],
        b = q[i],
        h = b[0] - a[0],
        k = (t - a[0]) / h,
        k2 = k * k,
        k3 = k2 * k;
      return b.slice(1).map((v, n) => {
        const j = n + 1;
        return (
          a[j] * (2 * k3 - 3 * k2 + 1) +
          v * (3 * k2 - 2 * k3) +
          h * (ritmo(q, i - 1, j) * (k3 - 2 * k2 + k) + ritmo(q, i, j) * (k3 - k2))
        );
      });
    }
  return q[q.length - 1].slice(1);
}
const um = (q: Quadro[], t: number) => quadros(q, t)[0];
// Altura que o pé precisa, acima do centro do skate, para o shape e as rodas girarem embaixo sem encostar.
const folga = (u: number, ponta: number, p: number, flip: number) => {
  const s = Math.abs(Math.sin(rad(flip))),
    c = Math.cos(rad(flip)),
    i = Math.tan(rad(prende(p, -42, 42)));
  return (
    u * i + 4 * Math.abs(i) + Math.max(0, LARG * s, 10 * s - ALT * c) + 2 + (ponta > 0 ? 8 : 9) * Math.sin(rad(Math.abs(ponta)))
  );
};
const passaDe = (a: number, b: number) => (a + b + Math.hypot(a - b, 3)) / 2;

// Pé: [t, u (+ é nose), v (+ é dedos), ângulo (+ aponta pro nose), altura, solto (0 no shape, 1 no ar),
//      rola (+ apoia no lado de fora do tênis), ponta (+ calcanhar sobe, - ponta sobe)]
const pe = (q: Quadro[]): Quadro[] => q.map((a) => [...a, 0, 0, 0, 0, 0, 0, 0].slice(0, 8));
const F = {
  ollie: pe([
    [0, 15, 0, 20],
    [0.1, 8, 0, 25, 0, 0, 4],
    [0.17, 8, 0, 28, 0, 0, 18, -4],
    [0.25, 18, 0, 26, 0, 0, 34, 2],
    [0.33, 27, 0, 14, 0, 0, 18, 8],
    [0.42, 27, 0, 10, 0, 0, 4, 6],
    [0.62, 18, 0, 16],
    [1, 15, 0, 20],
  ]),
  chute: pe([
    [0, 15, 0, 20],
    [0.1, 6, -4, 45],
    [0.17, 6, -4, 46, 0, 0, 14, -4],
    [0.24, 18, -6, 42, 0, 0, 36],
    [0.28, 27, -10, 36, 0, 0.03, 44, 10],
    [0.31, 32, -16, 27, 4, 0.5, 30, 28],
    [0.345, 33, -21, 19, 14, 1, 12, 38],
    [0.4, 28, -18, 18, 19, 1, 4, 34],
    [0.47, 21, -8, 18, 19, 1, 2, 26],
    [0.55, 17, -1, 20, 11, 1, 0, 16],
    [0.615, 17, 0, 20, 0, 0, 0, 6],
    [0.68, 17, 0, 20],
    [1, 15, 0, 20],
  ]),
  calcanhar: pe([
    [0, 15, 0, 20],
    [0.1, 8, 4, 12],
    [0.17, 8, 4, 12, 0, 0, 8, -4],
    [0.24, 19, 5, 6, 0, 0, 14, -8],
    [0.28, 26, 7, 0, 0, 0.03, 8, -16],
    [0.31, 30, 14, -6, 4, 0.5, 3, -24],
    [0.345, 31, 20, -10, 14, 1, 0, -20],
    [0.4, 27, 17, -4, 19, 1, 0, -4],
    [0.47, 20, 7, 12, 19, 1, 0, 14],
    [0.55, 17, 1, 20, 11, 1, 0, 14],
    [0.615, 17, 0, 20, 0, 0, 0, 6],
    [0.68, 17, 0, 20],
    [1, 15, 0, 20],
  ]),
  solta: pe([
    [0, 15, 0, 20],
    [0.1, 11, 0, 18],
    [0.17, 11, 0, 18, 0, 0, 6, -4],
    [0.2, 12, 0, 18, 5, 0.1, 8, 4],
    [0.235, 15, 0, 18, 16, 0.7, 8, 14],
    [0.275, 16, 0, 18, 18, 1, 6, 24],
    [0.42, 17, 0, 18, 17, 1, 2, 26],
    [0.54, 17, 0, 18, 11, 1, 0, 16],
    [0.62, 17, 0, 18, 0, 0, 0, 6],
    [0.68, 17, 0, 18],
    [1, 15, 0, 20],
  ]),
  late: pe([
    [0, 16, 0, 18],
    [0.1, 33, 0, 8, 0, 0, 0, 8],
    [0.17, 34, 0, 8, 0, 0, 0, 24],
    [0.21, 34, 0, 8, 0, 0, 0, 34],
    [0.28, 32, 0, 8, -8, 0.8, 0, 38],
    [0.37, 23, -6, 22, 6, 0.6, 0, 20],
    [0.445, 19, -9.5, 30, 2, 0, 8, 14],
    [0.475, 19, -10.5, 30, 0, 0, 12, 32],
    [0.51, 19, -21, 28, 12, 1, 4, 34],
    [0.6, 18, -8, 22, 20, 1, 0, 26],
    [0.68, 17, 0, 18, 10, 1, 0, 14],
    [0.745, 17, 0, 18, 0, 0, 0, 5],
    [0.8, 17, 0, 18],
    [1, 16, 0, 18],
  ]),
  pisada: pe([
    [0, 16, 0, 18],
    [0.1, 33, 0, 8, 0, 0, 0, 8],
    [0.17, 34, 0, 8, 0, 0, 0, 24],
    [0.21, 34, 0, 8, 0, 0, 0, 32],
    [0.28, 31, 0, 8, 8, 0.8, 0, 14],
    [0.38, 21, -4, 22, 12, 0.6],
    [0.445, 18, -7, 24, 4],
    [0.475, 18, -8, 24],
    [0.53, 18, -17, 24, 4, 1, 6, 10],
    [0.6, 18, -12, 22, 15, 1, 0, 6],
    [0.7, 17, 0, 18, 13, 1, 0, 4],
    [0.75, 17, 0, 18],
    [1, 16, 0, 18],
  ]),
  meio: pe([
    [0, 15, 0, 20],
    [0.08, 9, 0, 22],
    [0.14, 9, 0, 24, 0, 0, 12, -4],
    [0.21, 17, 0, 20, 0, 0, 24, 2],
    [0.28, 21, 0, 12, 0, 0, 8, 6],
    [0.34, 17, 0, 10],
    [1, 15, 0, 20],
  ]),
  nose: pe([
    [0, 15, 0, 20],
    [0.08, 8, 0, 24, 0, 0, 4],
    [0.14, 8, 0, 26, 0, 0, 16, -4],
    [0.21, 20, 0, 22, 0, 0, 32, 2],
    [0.28, 30, 0, 10, 0, 0, 14, 8],
    [0.34, 31, 0, 6, 0, 0, 0, 4],
    [0.68, 31, 0, 6, 0, 0, 0, 4],
    [0.82, 18, 0, 16],
    [1, 15, 0, 20],
  ]),
  lado: pe([
    [0, 15, 0, 20],
    [0.1, 6, -4, 45],
    [0.17, 6, -4, 46, 0, 0, 14, -4],
    [0.24, 18, -6, 42, 0, 0, 36],
    [0.28, 26, -11, 36, 0, 0.03, 44, 10],
    [0.31, 28, -19, 30, 4, 0.5, 30, 26],
    [0.345, 27, -28, 22, 14, 1, 14, 34],
    [0.4, 25, -28, 20, 20, 1, 6, 32],
    [0.47, 21, -14, 18, 20, 1, 2, 26],
    [0.55, 17, -2, 20, 11, 1, 0, 16],
    [0.615, 17, 0, 20, 0, 0, 0, 6],
    [0.68, 17, 0, 20],
    [1, 15, 0, 20],
  ]),
  apoio: pe([
    [0, 15, 0, 20],
    [0.15, 16, 0, 16, 0, 0, 0, 5],
    [0.32, 17, 0, 10],
    [0.7, 17, 0, 10],
    [0.85, 16, 0, 14],
    [1, 15, 0, 20],
  ]),
};
const T = {
  ollie: pe([
    [0, -22, 0, 2],
    [0.1, -34, 0, 2, 0, 0, 0, 10],
    [0.17, -35, 0, 2, 0, 0, 0, 24],
    [0.21, -35, 0, 2, 0, 0, 0, 36],
    [0.26, -33, 0, 2, -14, 0.7, 0, 44],
    [0.33, -29, 0, 2, -3, 0.6, 0, 30],
    [0.41, -25, 0, 2, 0, 0, 0, 14],
    [0.5, -23, 0, 2, 0, 0, 0, 4],
    [0.62, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  solta: pe([
    [0, -22, 0, 2],
    [0.1, -34, 0, 2, 0, 0, 0, 10],
    [0.17, -35, 0, 2, 0, 0, 0, 24],
    [0.21, -35, 0, 2, 0, 0, 0, 36],
    [0.26, -33, 0, 2, -14, 0.8, 0, 46],
    [0.33, -28, -1, 0, 2, 1, 0, 48],
    [0.42, -23, -1, 0, 15, 1, 0, 40],
    [0.5, -21, 0, 2, 17, 1, 0, 30],
    [0.58, -21, 0, 2, 9, 1, 0, 18],
    [0.65, -22, 0, 2, 0, 0, 0, 8],
    [0.71, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  puxa: pe([
    [0, -22, 0, 2],
    [0.1, -34, 4, 0, 0, 0, 0, 12],
    [0.17, -35, 4, 0, 0, 0, 0, 28],
    [0.21, -34, -2, -4, 0, 0, 6, 40],
    [0.26, -31, -15, -10, -10, 0.8, 6, 54],
    [0.33, -27, -14, -8, 4, 1, 4, 60],
    [0.42, -22, -5, -2, 15, 1, 0, 50],
    [0.5, -21, -1, 2, 17, 1, 0, 38],
    [0.58, -21, 0, 2, 9, 1, 0, 22],
    [0.65, -22, 0, 2, 0, 0, 0, 9],
    [0.71, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  empurra: pe([
    [0, -22, 0, 2],
    [0.1, -34, -2, 4, 0, 0, 0, 12],
    [0.17, -35, -2, 4, 0, 0, 0, 28],
    [0.21, -34, 4, 8, 0, 0, 0, 38],
    [0.26, -31, 14, 10, -10, 0.8, 0, 44],
    [0.33, -27, 13, 8, 4, 1, 0, 50],
    [0.42, -22, 4, 4, 15, 1, 0, 46],
    [0.5, -21, 1, 2, 17, 1, 0, 36],
    [0.58, -21, 0, 2, 9, 1, 0, 22],
    [0.65, -22, 0, 2, 0, 0, 0, 9],
    [0.71, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  late: pe([
    [0, -18, 0, 2],
    [0.1, -8, 0, 4],
    [0.17, -8, 0, 4, 0, 0, 14, -4],
    [0.25, -18, 0, 2, 0, 0, 32],
    [0.33, -28, 0, 2, 0, 0, 14, 8],
    [0.455, -26, 0, 2, 1, 0.1, 0, 10],
    [0.52, -22, 0, 2, 12, 1, 0, 30],
    [0.61, -21, 0, 2, 17, 1, 0, 34],
    [0.7, -21, 0, 2, 9, 1, 0, 20],
    [0.775, -22, 0, 2, 0, 0, 0, 8],
    [0.83, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  borda: pe([
    [0, -22, 0, 2],
    [0.08, -34, 0, 2, 0, 0, 0, 10],
    [0.14, -35, 0, 2, 0, 0, 0, 24],
    [0.175, -35, 0, 2, 0, 0, 0, 36],
    [0.215, -33, 0, 2, -14, 0.7, 0, 44],
    [0.275, -29, 0, 2, -3, 0.6, 0, 30],
    [0.34, -26, 0, 2, 0, 0, 0, 12],
    [0.42, -26, 0, 2, 0, 0, 0, 4],
    [0.68, -26, 0, 2, 0, 0, 0, 4],
    [0.76, -25, 0, 2, 1, 0.1, 0, 14],
    [0.85, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
  tail: pe([
    [0, -22, 0, 2],
    [0.08, -34, 0, 2, 0, 0, 0, 10],
    [0.14, -35, 0, 2, 0, 0, 0, 24],
    [0.175, -35, 0, 2, 0, 0, 0, 36],
    [0.215, -34, 0, 2, -14, 0.7, 0, 42],
    [0.27, -33, 0, 2, -4, 0.5, 0, 24],
    [0.33, -32, 0, 2, 0, 0, 0, 4],
    [0.68, -32, 0, 2],
    [0.76, -28, 0, 2, 1, 0.1, 0, 12],
    [0.85, -23, 0, 2],
    [1, -22, 0, 2],
  ]),
  apoio: pe([
    [0, -22, 0, 2],
    [0.12, -27, 0, 2, 0, 0, 0, 10],
    [0.22, -31, 0, 2, 0, 0, 0, 5],
    [0.34, -32, 0, 2],
    [0.7, -32, 0, 2],
    [0.8, -27, 0, 2, 0, 0, 0, 8],
    [0.88, -22, 0, 2],
    [1, -22, 0, 2],
  ]),
};
// Mãos, a partir do próprio ombro: [t, frente: para fora, altura, para a frente; trás: para fora, altura, para a frente]
const MAOS = {
  chao: [
    [0, 13, -45, 9, 13, -45, 6],
    [0.11, 13, -42, 20, 17, -40, -14],
    [0.18, 22, -36, 24, 24, -34, -6],
    [0.27, 36, -15, 18, 39, -12, 2],
    [0.46, 41, -16, 8, 42, -14, 4],
    [0.68, 38, -24, 12, 40, -22, 6],
    [0.84, 33, -33, 20, 35, -32, 8],
    [1, 13, -45, 9, 13, -45, 6],
  ],
  borda: [
    [0, 15, -44, 10, 16, -43, 4],
    [0.09, 14, -41, 20, 18, -39, -14],
    [0.15, 22, -35, 24, 24, -34, -4],
    [0.23, 36, -15, 20, 38, -12, 2],
    [0.36, 40, -24, 14, 42, -19, 2],
    [0.5, 42, -20, 10, 43, -17, 4],
    [0.67, 40, -23, 12, 42, -20, 4],
    [0.8, 34, -30, 18, 36, -30, 8],
    [1, 15, -44, 10, 16, -43, 4],
  ],
};

export const MANOBRAS: Record<string, Movimento> = {
  ollie: { nome: 'Ollie', f: 'ollie', t: 'ollie' },
  kickflip: { nome: 'Kickflip', flip: 360, f: 'chute', t: 'solta' },
  heelflip: { nome: 'Heelflip', flip: -360, f: 'calcanhar', t: 'solta' },
  'nollie-late-flip': { nome: 'Nollie late flip', flip: 360, f: 'late', t: 'late', nollie: 1, de: 0.475, ate: 0.7, cai: 0.8 },
  varial: { nome: 'Varial', giro: 180, f: 'solta', t: 'puxa' },
  'shove-it': { nome: 'Shove-it', giro: -180, f: 'solta', t: 'empurra' },
  'bs-180': { nome: 'BS 180', giro: 180, corpo: 180, f: 'ollie', t: 'ollie' },
  'fs-180': { nome: 'FS 180', giro: -180, corpo: -180, f: 'ollie', t: 'ollie' },
  'bs-flip': { nome: 'BS flip', giro: 180, corpo: 180, flip: 360, f: 'chute', t: 'solta' },
  'bs-heelflip': { nome: 'BS heelflip', giro: 180, corpo: 180, flip: -360, f: 'calcanhar', t: 'solta' },
  'varial-kickflip': { nome: 'Varial flip', giro: 180, flip: 360, f: 'chute', t: 'puxa' },
  'varial-heelflip': { nome: 'Varial heelflip', giro: -180, flip: -360, f: 'calcanhar', t: 'empurra' },
  'tre-flip': { nome: '360 flip', giro: 360, flip: 360, pico: 58, f: 'chute', t: 'puxa', alto: 6 },
  hardflip: { nome: 'Hardflip', giro: -180, flip: 360, empina: 50, f: 'lado', t: 'empurra', alto: 6 },
  bigspin: { nome: 'BS bigspin', giro: 360, corpo: 180, f: 'solta', t: 'puxa', alto: 4 },
  'double-kickflip': { nome: 'Double kickflip', flip: 720, f: 'chute', t: 'solta', alto: 10 },
  'double-heelflip': { nome: 'Double heelflip', flip: -720, f: 'calcanhar', t: 'solta', alto: 10 },
  // borda: vira = sinal do quarto de volta quando a borda está do lado dos dedos (FS). No BS, o contrário.
  noseslide: { nome: 'Noseslide', borda: 'quina', vira: 1, f: 'nose', t: 'borda', quadril: 11 },
  tailslide: { nome: 'Tailslide', borda: 'quina', vira: -1, f: 'meio', t: 'tail', quadril: -11 },
  boardslide: { nome: 'Boardslide', borda: 'cano', vira: 1, f: 'meio', t: 'borda', quadril: 0 },
  noseblunt: { nome: 'Noseblunt', borda: 'quina', vira: -1, blunt: 1, f: 'nose', t: 'borda', quadril: 9 },
  '50-50': { nome: '50-50', borda: 'quina', vira: 0, f: 'meio', t: 'borda', quadril: 0 },
  nosegrind: { nome: 'Nosegrind', borda: 'quina', vira: 0, pontal: -12, f: 'nose', t: 'tail', quadril: 11 },
  manual: { nome: 'Manual', pontal: 9, f: 'apoio', t: 'apoio', quadril: -11, chao: 1 },
  'ollie-manual': { nome: 'Ollie manual', borda: 'caixa', pontal: 9, f: 'meio', t: 'borda', quadril: -11 },
  'ollie-nose-manual': { nome: 'Ollie nose manual', borda: 'caixa', pontal: -9, f: 'nose', t: 'borda', quadril: 9 },
};
export const temLado = (id: string) => MANOBRAS[id].borda === 'quina' || MANOBRAS[id].borda === 'cano';

// As formas de mandar a mesma manobra. A primeira é a que abre.
export function formas(id: string): Forma[] {
  const ids: IdForma[] = temLado(id) ? ['paralelo', 'angulado'] : id === 'nollie-late-flip' ? ['ponta', 'pisada'] : ['certo'];
  const erro = (
    { noseslide: 'quadril', 'nollie-late-flip': 'centro', kickflip: 'peito', 'fs-180': 'trava' } as Record<string, IdForma>
  )[id];
  return [
    ...ids.map((f) => ({ id: f, nome: textos.formas[f] })),
    ...(erro ? [{ id: erro, nome: textos.formas[erro], erro: true as const }] : []),
  ];
}

// altura do meio do shape com as rodas de trás (bico pra cima) ou da frente (bico pra baixo) apoiadas em base
const apoiado = (p: number, base: number) => base + 2.6 + TRUCK * Math.sin(Math.abs(rad(p))) + 8.4 * Math.cos(rad(p));
function encaixe(m: Movimento) {
  // altura do meio, distância do meio do shape até a quina, inclinação
  if (m.borda === 'cano') return { y: CANO + 1.2, d: 0, p: 0 };
  if (m.blunt) {
    const p = -42,
      c = Math.cos(rad(p)),
      s = Math.sin(rad(p)),
      y = BORDA - (TRUCK * s - ALT * c);
    let d = 34;
    for (let u = 20; u < MEIO; u += 0.25) {
      const k = bico(u) - 1.2;
      if (y + u * s + k * c <= BORDA) {
        d = u * c - k * s;
        break;
      }
    }
    return { y, d: -d, p };
  }
  if (m.vira) return { y: BORDA + 1.2 - bico(31), d: 28, p: 0 };
  const p = m.pontal || 0;
  return { y: BORDA - (p < 0 ? TRUCK * Math.sin(rad(p)) : 0) + 6.4 * Math.cos(rad(p)), d: 0, p };
}
export function instantes(id: string, forma?: string): Instante[] {
  const m = MANOBRAS[id],
    b = m.nollie ? 'Bate o nose' : 'Batida';
  if (m.chao)
    return [
      [0, 'Anda'],
      [0.22, 'Levanta'],
      [0.34, 'Equilibra'],
      [0.72, 'Desce'],
      [0.84, 'Sai andando'],
    ];
  if (m.borda === 'caixa')
    return [
      [0, 'Chega'],
      [0.1, b],
      [0.17, 'Sobe'],
      [0.33, 'Equilibra'],
      [0.72, 'Desce'],
      [0.86, 'Sai andando'],
    ];
  if (forma === 'quadril')
    return [
      [0, 'Chega'],
      [0.1, b],
      [0.17, 'Sobe e vira'],
      [0.32, 'Encaixa'],
      [0.4, 'O pé foge'],
      [0.58, 'Cai pra fora'],
    ];
  if (m.borda)
    return [
      [0, 'Chega'],
      [0.1, b],
      [0.17, m.vira ? 'Sobe e vira' : 'Sobe'],
      [0.32, 'Encaixa'],
      [0.4, 'Desliza'],
      [0.68, m.vira ? 'Volta' : 'Sai'],
      [0.86, 'Sai andando'],
    ];
  if (m.nollie)
    return [
      [0, 'Anda'],
      [0.13, b],
      [0.21, 'Sobe e nivela'],
      [0.43, forma === 'pisada' ? 'Pisa' : 'Toca'],
      [0.49, forma === 'centro' ? 'Meia volta' : 'Giro'],
      ...(forma === 'centro'
        ? ([[0.66, 'Cai fora']] as Instante[])
        : ([
            [0.68, 'Pega no ar'],
            [0.79, 'Cai'],
            [0.9, 'Sai andando'],
          ] as Instante[])),
    ];
  if (forma === 'peito')
    return [
      [0, 'Anda'],
      [0.12, b],
      [0.21, 'Sobe'],
      [0.27, 'Chute'],
      [0.34, 'O skate foge'],
      [0.7, 'Cai atrás dele'],
    ];
  if (forma === 'trava')
    return [
      [0, 'Arma'],
      [0.12, b],
      [0.21, 'Sobe'],
      [0.34, 'O ombro para'],
      [0.7, 'Cai de lado'],
      [0.86, 'O skate trava'],
    ];
  const meio: Instante[] = m.flip
    ? [
        [0.27, 'Chute'],
        [0.34, 'Giro'],
        [0.57, 'Pega no ar'],
      ]
    : m.corpo || m.giro
      ? [
          [0.27, 'Giro'],
          [0.57, 'Pega no ar'],
        ]
      : [[0.3, 'Nivela']];
  return [[0, m.corpo ? 'Arma' : 'Anda'], [0.12, b], [0.21, 'Sobe'], ...meio, [0.7, 'Cai'], [0.86, 'Sai andando']];
}

/** O instante que resume a manobra: onde a cena abre parada. */
export function principal(id: string, forma?: string): number {
  const todos = instantes(id, forma);
  for (const nome of ['Desliza', 'O pé foge', 'O skate foge', 'O ombro para', 'Equilibra', 'Toca', 'Pisa', 'Chute', 'Giro', 'Nivela']) {
    const achado = todos.find((i) => i[1] === nome);
    if (achado) return achado[0] + 0.03;
  }
  return 0;
}

// Distância que o skate anda de lado até encaixar, somando a curva feita no chão e a viagem no ar
const TL = 0.33;
const desvio = (rumo: Quadro[], tp: number, t: number) => {
  let d = 0;
  const n = 66;
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) * TL) / n;
    if (s > t) break;
    d += ((Math.tan(rad(um(rumo, Math.min(s, tp)))) * ANDA * TL) / n) * (s < tp ? 1 : 1 - (0.55 * (s - tp)) / (TL - tp));
  }
  return d;
};

// lado: +1 FS (borda nos dedos), -1 BS (borda no calcanhar)
export function pose(id: string, t: number, lado: Lado = 1, forma?: string): Pose {
  const m = MANOBRAS[id];
  forma = forma || formas(id)[0].id;
  const r = {
    x: 0,
    y: 0,
    p: 0,
    z: 0,
    flip: 0,
    giro: 0,
    corpo: 0,
    rola: 0,
    truck: 0,
    mundo: ANDA * t,
    obst: null,
    erro: false,
  } as Pose;
  let pf = F[m.f],
    pt = T[m.t],
    qx = 0,
    avanco = 0,
    extra = 0,
    incl = 0,
    solo = 0,
    maos = MAOS.chao,
    cabeca: number,
    olhar: number;
  if (m.borda || m.chao) {
    const caixa = m.borda === 'caixa',
      reto = m.chao || caixa,
      erro = forma === 'quadril',
      tp = 0.14;
    maos = MAOS.borda;
    const e = reto ? { y: apoiado(m.pontal!, caixa ? CAIXA : 0), d: 0, p: m.pontal! } : encaixe(m);
    const quina = reto ? 0 : lado * (m.borda === 'cano' ? 26 : m.blunt ? 14 : m.vira ? e.d : 22);
    const zc = reto ? 0 : m.blunt ? quina - lado * e.d : m.vira && m.borda !== 'cano' ? 0 : quina;
    const v = (m.vira || 0) * lado * 90,
      sv = Math.sign(v);
    if (m.chao) {
      r.p = um(
        [
          [0, 0],
          [0.2, 0],
          [0.33, e.p + 2],
          [0.44, e.p - 1.5],
          [0.55, e.p + 1.5],
          [0.7, e.p],
          [0.8, 0],
        ],
        t,
      );
      r.y = apoiado(r.p, 0);
    } else {
      const bal = e.p && !m.blunt ? 1.5 : 0,
        chega = m.vira === 1 && m.borda === 'quina' ? 7 : 0;
      r.p = um(
        [
          [0, 0],
          [0.09, 0],
          [0.14, 28],
          [0.175, 33],
          [0.215, 41],
          [0.27, m.blunt ? 6 : 17],
          [0.32, e.p + chega],
          [0.37, e.p],
          [0.46, e.p + bal],
          [0.57, e.p - bal],
          [0.68, e.p],
          [0.76, e.p > 0 ? 6 : 2],
          [0.85, 0],
        ],
        t,
      );
      const sobe = um(
        [
          [0, ALT],
          [0.15, ALT],
          [0.26, e.y + 13],
          [0.335, e.y + (chega ? 1.5 : 0)],
          [0.37, e.y],
          [0.68, e.y],
          [0.73, e.y + 4],
          [0.85, ALT],
        ],
        t,
      );
      r.y = t < 0.2 ? Math.max(apoiado(r.p, 0), sobe) : sobe;
    }
    // no chão, quem vira é o truck: o rumo muda, o shape inclina e só depois vem a batida
    const ang = forma === 'angulado',
      rumo = reto
        ? [[0, 0]]
        : ang
          ? [
              [0, 17],
              [0.05, 17],
              [0.14, m.vira ? 26 : 19],
            ]
          : [
              [0, 0],
              [0.045, -5],
              [0.09, 2],
              [0.14, m.vira ? 12 : 7],
            ];
    const aponta = lado * um(rumo, tp);
    r.corpo =
      t < tp
        ? lado * um(rumo, t)
        : um(
            [
              [tp, aponta],
              [0.2, aponta + (v - aponta) * 0.34],
              [0.27, aponta + (v - aponta) * 0.8],
              [0.33, v],
              [0.67, v],
              [0.73, v * 0.5],
              [0.79, v * 0.06],
              [0.86, reto ? 0 : -lado * 6],
              [1, 0],
            ],
            t,
          );
    const curva = (s: number) =>
      s < tp ? (lado * (um(rumo, s + 0.008) - um(rumo, s - 0.008))) / 0.016 : s > 0.87 && !reto ? lado * 42 : 0;
    r.truck =
      prende(curva(t) * 0.075, -15, 15) * (t < tp - 0.02 ? 1 : t > 0.87 ? suave((1 - t) / 0.05) : suave((tp + 0.03 - t) / 0.05));
    r.rola = r.truck * 0.62;
    r.giro = r.corpo;
    // quem para em cima da borda também pula pro lado: a chegada é sempre do lado de fora dela
    const total = desvio(rumo, tp, TL),
      pulo = reto ? 0 : Math.max(0, (ang ? 52 : 25) - ((quina - zc) * lado + total));
    r.z =
      t < TL
        ? zc - lado * (total - desvio(rumo, tp, t) + pulo * (1 - suave((t - tp) / (TL - tp))))
        : reto
          ? 0
          : um(
              [
                [TL, zc],
                [0.68, zc],
                [0.85, quina - lado * 27],
                [1, quina - lado * 35],
              ],
              t,
            );
    qx = um(
      [
        [0, 0],
        [0.16, 0],
        [0.34, m.quadril!],
        [0.67, m.quadril!],
        [0.82, 0],
      ],
      t,
    );
    incl = qx * 0.35;
    r.quadrilY = um(
      m.chao
        ? [
            [0, 90],
            [0.18, 84],
            [0.34, 84],
            [0.7, 84],
            [0.85, 78],
            [1, 90],
          ]
        : [
            [0, 90],
            [0.04, 84],
            [0.09, 66],
            [0.14, 84],
            [0.18, 99],
            [0.27, e.y + 67],
            [0.335, e.y + 65],
            [0.39, e.y + 54],
            [0.5, e.y + 62],
            [0.66, e.y + 59],
            [0.72, e.y + 68],
            [0.84, 82],
            [0.91, 68],
            [1, 90],
          ],
      t,
    );
    // ombro puxa, quadril segue, skate por último. De costas pro caminho, o ombro fica quase na linha da borda.
    const fo = v < 0 ? 0.84 : 0.36;
    r.ombro = um(
      [
        [0, -12],
        [0.05, -sv * 20 - 6],
        [0.11, sv * 8],
        [0.18, v * 0.62],
        [0.28, v * Math.min(1, fo * 1.12)],
        [0.36, v * fo],
        [0.62, v * fo],
        [0.69, v * fo * 0.35],
        [0.77, -sv * 8],
        [0.88, -10],
        [1, -12],
      ],
      t,
    );
    r.quadrilGiro = um(
      [
        [0, lado * um(rumo, 0)],
        [0.1, lado * um(rumo, 0.1)],
        [0.17, aponta + sv * 12],
        [0.25, v * 0.66],
        [0.33, v * 0.93],
        [0.66, v * 0.93],
        [0.73, v * 0.3],
        [0.83, 0],
        [1, 0],
      ],
      t,
    );
    cabeca = um(
      [
        [0, -72],
        [0.12, -66],
        [0.3, -82],
        [0.6, -88],
        [0.8, -80],
        [1, -72],
      ],
      t,
    );
    olhar = um(
      [
        [0, 16],
        [0.12, 32],
        [0.34, 36],
        [0.5, 22],
        [0.7, 30],
        [0.9, 16],
        [1, 10],
      ],
      t,
    );
    if (m.borda) r.obst = { tipo: m.borda, z: quina, lado: caixa ? 1 : lado, de: ANDA * 0.285, ate: ANDA * 0.715 };
    if (erro) {
      r.erro = true;
      const s = 0.42,
        para = (x: number) => (x < s ? x : s + (1 - Math.exp(-(x - s) * 11)) / 11);
      r.mundo = ANDA * para(t);
      qx = um(
        [
          [0, 0],
          [0.16, 0],
          [0.34, -15],
          [0.45, -24],
          [0.58, -36],
          [1, -37],
        ],
        t,
      );
      incl = um(
        [
          [0, 0],
          [0.16, 0],
          [0.34, -8],
          [0.48, -22],
          [0.66, -6],
          [1, 0],
        ],
        t,
      );
      if (t > 0.33) {
        const b: Record<string, number> = {
            ombro: r.ombro,
            quadrilY: r.quadrilY,
            p: r.p,
            y: r.y,
            quadrilGiro: r.quadrilGiro,
            cabeca,
          },
          w = suave((t - 0.33) / 0.09);
        r.corpo = v;
        r.quadrilGiro = v * 0.9;
        r.truck = r.rola = 0;
        r.z = um(
          [
            [0.33, zc],
            [0.48, zc],
            [0.64, zc - lado * 10],
            [1, zc - lado * 12],
          ],
          t,
        );
        r.ombro = um(
          [
            [0.33, v * 0.8],
            [0.5, v * 0.55],
            [1, v * 0.7],
          ],
          t,
        );
        r.giro = um(
          [
            [0.33, v],
            [0.47, v],
            [0.66, v * 0.72],
            [1, v * 0.66],
          ],
          t,
        );
        r.x = um(
          [
            [0.46, 0],
            [0.58, 20],
            [0.72, 42],
            [1, 54],
          ],
          t,
        );
        r.p = um(
          [
            [0.33, 7],
            [0.38, 0],
            [0.46, 5],
            [0.54, 20],
            [0.64, 0],
          ],
          t,
        );
        r.y = um(
          [
            [0.33, e.y + 1],
            [0.47, e.y],
            [0.55, 24],
            [0.64, ALT],
          ],
          t,
        );
        r.quadrilY = um(
          [
            [0.33, e.y + 62],
            [0.4, e.y + 52],
            [0.5, 76],
            [0.6, 68],
            [0.72, 74],
            [1, 88],
          ],
          t,
        );
        cabeca = um(
          [
            [0.33, -82],
            [0.5, -60],
            [0.7, -70],
          ],
          t,
        );
        for (const k of ['ombro', 'quadrilY', 'p', 'y', 'quadrilGiro'] as const) r[k] = b[k] + (r[k] - b[k]) * w;
        cabeca = b.cabeca + (cabeca - b.cabeca) * w;
      }
      solo = suave((t - 0.42) / 0.15);
      pf = pe([
        ...F.nose.filter((a) => a[0] <= 0.34),
        [0.47, 31, 0, 8],
        [0.505, 29, lado * 5, 9, 12, 0.7, 0, 18],
        [0.55, 23, lado * 16, 10, 16, 1, 0, 26],
        [0.61, 2, lado * 17, 14, 9, 1, 0, 24],
        [0.67, -18, lado * 11, 14, 3, 1, 0, 10],
        [0.72, -20, lado * 9, 14, 0, 1],
        [1, -20, lado * 9, 14, 0, 1],
      ]);
      pt = pe([
        ...T.borda.filter((a) => a[0] <= 0.33),
        [0.4, -29, 0, 2],
        [0.48, -45, -3, 0, 4, 1, 0, 14],
        [0.555, -53, -5, 0, 0, 1],
        [1, -53, -5, 0, 0, 1],
      ]);
      maos = [
        ...MAOS.borda.filter((a) => a[0] <= 0.36),
        [0.48, 38, 14, 18, 44, 10, -12],
        [0.66, 40, -12, 18, 42, -14, 4],
        [1, 20, -42, 12, 20, -42, 8],
      ];
    }
  } else {
    const cai = m.cai || 0.76,
      s = m.nollie ? -1 : 1,
      alto = m.alto || 0,
      H = 46 + alto,
      c = m.corpo || 0,
      sc = Math.sign(c);
    const a = prende((t - 0.2) / (cai - 0.2), 0, 1);
    r.p =
      s *
      um(
        [
          [0, 0],
          [0.11, 0],
          [0.17, 28],
          [0.2, 33],
          [0.26, m.pico || 44],
          [0.34, m.empina || (m.pico ? 40 : 24)],
          [0.46, m.empina ? 20 : m.pico ? 8 : 3],
          [0.53, -3],
          [0.62, 0],
        ],
        t,
      );
    const arco = H * 4 * a * (1 - a) + (t > 0.2 && t < 0.5 ? 7 * (1 - suave((t - 0.2) / 0.3)) : 0);
    r.y = Math.max(t < 0.24 || t > cai - 0.01 ? apoiado(r.p, 0) : 0, ALT + arco);
    const de = m.de || 0.285,
      ate = m.ate || 0.6;
    r.flip = (m.flip || 0) * suave((t - de) / (ate - de));
    r.corpo = c * suave((t - 0.17) / 0.47);
    r.giro = c && c === m.giro ? r.corpo : (m.giro || 0) * suave((t - 0.185) / 0.435);
    // no 180 uma curva curta dos trucks já começa o giro antes da batida
    if (c) {
      r.truck =
        sc *
        9 *
        um(
          [
            [0, 0],
            [0.03, -0.5],
            [0.07, 0.2],
            [0.12, 1],
            [0.17, 0],
            [0.85, 0],
            [0.9, -0.5],
            [1, 0],
          ],
          t,
        );
      r.rola = r.truck * 0.6;
    }
    r.quadrilY = um(
      [
        [0, 90],
        [0.05, 85],
        [0.115, 65],
        [0.17, 84],
        [0.21, 100],
        [0.34, 120 + alto],
        [0.48, 126 + alto],
        [cai - 0.1, 110],
        [cai, 90],
        [cai + 0.07, 68],
        [0.94, 82],
        [1, 90],
      ],
      t,
    );
    r.ombro = c
      ? um(
          [
            [0, -10],
            [0.06, -sc * 20],
            [0.115, -sc * 34],
            [0.18, sc * 24],
            [0.32, c * 0.6],
            [0.48, c * 0.9],
            [0.64, c],
            [1, c + 10],
          ],
          t,
        )
      : um(
          [
            [0, -12],
            [0.11, -6],
            [0.2, -4 - Math.sign(m.giro || 0) * 5],
            [0.45, -2 - Math.sign(m.giro || 0) * 9],
            [0.7, -6],
            [1, -12],
          ],
          t,
        );
    r.quadrilGiro = c
      ? um(
          [
            [0, 0],
            [0.13, -sc * 8],
            [0.2, sc * 14],
            [0.34, c * 0.48],
            [0.5, c * 0.87],
            [0.64, c],
            [1, c],
          ],
          t,
        )
      : 0;
    cabeca =
      c > 0
        ? um(
            [
              [0, -72],
              [0.08, -40],
              [0.17, 30],
              [0.32, 118],
              [0.55, 190],
              [0.8, 236],
              [1, 252],
            ],
            t,
          )
        : c < 0
          ? um(
              [
                [0, -72],
                [0.1, -58],
                [0.18, -92],
                [0.34, -126],
                [0.6, -116],
                [1, -108],
              ],
              t,
            )
          : um(
              [
                [0, -72],
                [0.1, -58],
                [0.2, -44],
                [0.45, -34],
                [0.72, -42],
                [0.9, -62],
                [1, -72],
              ],
              t,
            );
    olhar = um(
      [
        [0, 12],
        [0.1, 36],
        [0.3, 40],
        [0.55, 46],
        [0.76, 40],
        [0.9, 22],
        [1, 12],
      ],
      t,
    );
    const fica = (s0: number) => {
      const p = (x: number) => (x < s0 ? x : s0 + (1 - Math.exp(-(x - s0) * 10)) / 10);
      r.mundo = ANDA * p(t);
    };
    if (forma === 'pisada') {
      pf = F.pisada;
      r.y -=
        13 *
        um(
          [
            [0.47, 0],
            [0.58, 1],
            [0.7, 0.55],
            [0.79, 0],
          ],
          t,
        );
      r.quadrilY -=
        9 *
        um(
          [
            [0.44, 0],
            [0.5, 1],
            [0.66, 0.4],
            [0.8, 0],
          ],
          t,
        );
    }
    if (forma === 'centro') {
      r.erro = true;
      r.flip = 180 * suave((t - 0.475) / 0.17);
      solo = suave((t - 0.56) / 0.19);
      fica(0.76);
      if (t > 0.5) r.y = Math.max(6.8, ALT + arco - 16 * suave((t - 0.5) / 0.2));
      pf = pe([
        ...F.late.filter((q) => q[0] < 0.44),
        [0.445, 18, -1, 22, 2],
        [0.475, 18, -1.5, 22, 0, 0, 0, 10],
        [0.53, 18, -14, 24, 10, 1, 0, 16],
        [0.62, 21, -27, 26, 14, 1, 0, 24],
        [0.7, 23, -31, 26, 4, 1, 0, 14],
        [0.77, 23, -31, 26, 0, 1],
        [1, 23, -30, 26, 0, 1],
      ]);
      pt = pe([
        ...T.late.filter((q) => q[0] < 0.5),
        [0.54, -21, 8, 2, 13, 1, 0, 24],
        [0.63, -21, 25, 2, 14, 1, 0, 28],
        [0.71, -21, 31, 2, 4, 1, 0, 16],
        [0.78, -21, 31, 2, 0, 1],
        [1, -21, 30, 2, 0, 1],
      ]);
      maos = [
        ...MAOS.chao.filter((q) => q[0] < 0.5),
        [0.66, 42, 2, 14, 43, 4, -2],
        [0.82, 34, -30, 20, 36, -28, 6],
        [1, 18, -43, 12, 18, -43, 6],
      ];
    }
    if (forma === 'peito') {
      r.erro = true;
      extra =
        26 *
        um(
          [
            [0.05, 0],
            [0.12, 0.7],
            [0.3, 1],
            [0.76, 1],
            [1, 0.1],
          ],
          t,
        );
      avanco =
        -13 *
        um(
          [
            [0.06, 0],
            [0.16, 0.6],
            [0.35, 1],
            [0.8, 1],
            [1, 0],
          ],
          t,
        );
      r.z = um(
        [
          [0.27, 0],
          [0.42, 19],
          [0.55, 32],
          [0.76, 40],
          [1, 44],
        ],
        t,
      );
      r.x = um(
        [
          [0.3, 0],
          [0.76, 6],
          [1, 60],
        ],
        t,
      );
      solo = suave((t - 0.34) / 0.36);
      fica(0.78);
      pf = pe([
        ...F.chute.filter((q) => q[0] < 0.45),
        [0.47, 24, -18, 20, 20, 1, 0, 22],
        [0.62, 19, -11, 18, 20, 1, 0, 24],
        [0.73, 17, -8, 18, 4, 1, 0, 12],
        [0.79, 17, -7, 18, 0, 1],
        [1, 17, -7, 18, 0, 1],
      ]);
      pt = pe([
        ...T.solta.filter((q) => q[0] < 0.4),
        [0.43, -22, -10, 0, 16, 1, 0, 38],
        [0.6, -20, -13, 2, 20, 1, 0, 32],
        [0.72, -20, -10, 2, 4, 1, 0, 18],
        [0.8, -20, -9, 2, 0, 1],
        [1, -20, -9, 2, 0, 1],
      ]);
    }
    if (forma === 'trava') {
      r.erro = true;
      const k = um(
          [
            [0.3, 0],
            [0.5, 1],
          ],
          t,
        ),
        alvo = -96;
      r.corpo = r.corpo * (1 - k) + Math.max(r.corpo, alvo) * k;
      if (t > 0.5) r.corpo = alvo;
      r.giro = r.corpo;
      r.truck = r.rola = 0;
      r.ombro = um(
        [
          [0, -10],
          [0.06, 12],
          [0.115, 20],
          [0.18, -18],
          [0.32, -62],
          [0.5, -66],
          [0.8, -78],
          [1, -90],
        ],
        t,
      );
      r.quadrilGiro = um(
        [
          [0, 0],
          [0.13, 6],
          [0.2, -12],
          [0.34, -60],
          [0.5, -86],
          [1, -92],
        ],
        t,
      );
      cabeca = um(
        [
          [0, -72],
          [0.18, -76],
          [0.5, -80],
          [1, -88],
        ],
        t,
      );
      fica(0.765);
      solo = suave((t - 0.82) / 0.12);
      avanco = um(
        [
          [0.74, 0],
          [0.84, 12],
          [1, 34],
        ],
        t,
      );
      extra = um(
        [
          [0.74, 0],
          [0.85, 16],
          [1, 6],
        ],
        t,
      );
      r.x = um(
        [
          [0.8, 0],
          [1, -6],
        ],
        t,
      );
      pf = pe([
        ...F.ollie.filter((q) => q[0] < 0.7),
        [0.82, 16, 0, 18],
        [0.9, 15, 24, 12, 9, 1, 0, 10],
        [0.965, 14, 38, 10, 0, 1],
        [1, 14, 38, 10, 0, 1],
      ]);
      pt = pe([
        ...T.ollie.filter((q) => q[0] < 0.7),
        [0.86, -22, 0, 2, 0, 0, 0, 20],
        [0.94, -21, 18, 4, 7, 1, 0, 20],
        [1, -20, 32, 4, 0, 1],
      ]);
    }
  }
  const dist = prende(79 - (r.quadrilY - r.y * (1 - solo)), -6, 34);
  r.quadrilX = qx;
  r.recuo = 4 + Math.max(0, dist) * 0.36 - avanco;
  r.quadrilZ = r.erro ? r.z * (m.borda ? 1 : 0) : r.z;
  r.curva = 7 + Math.max(0, dist) * 0.95 + extra;
  r.inclina = incl;
  // o pescoço vira no máximo 80 graus em relação ao ombro
  r.cabeca = r.ombro + prende(cabeca - r.ombro, -80, 80);
  r.olhar = olhar;
  r.solo = solo;
  r.frente = quadros(pf, t);
  r.tras = quadros(pt, t);
  // no ar, o pé fica acima do que o skate precisa para girar embaixo
  for (const q of [r.frente, r.tras]) q[7] = q[3] + (passaDe(q[3], folga(q[0], q[6], r.p, r.flip)) - q[3]) * (1 - solo);
  r.maos = quadros(maos, t);
  r.instante = instantes(id, forma)
    .filter((x) => x[0] <= t + 1e-6)
    .pop()![1];
  return r;
}

type Textos = Record<string, string | Record<string, string>>;

// de qual grupo de dicas a manobra faz parte
function grupo(id: string): keyof typeof textos.dicas {
  const m = MANOBRAS[id];
  if (temLado(id) && m.vira) return 'virada';
  if (m.borda === 'quina') return 'reta';
  if (m.nollie) return 'nollie';
  if (m.f === 'chute' || m.f === 'lado') return 'chute';
  if (m.f === 'calcanhar') return 'calcanhar';
  return m.corpo ? 'corpo' : m.giro ? 'giro' : 'base';
}

/** O que observar em cada instante. O texto mora em src/conteudo/movimento.json. */
export function dica(id: string, instante: string, lado: Lado = 1, forma: string = formas(id)[0].id): string {
  const m = MANOBRAS[id],
    texto = (textos.dicas[grupo(id)] as Textos)[instante];
  if (!texto || typeof texto === 'string') return texto || '';
  // da mais específica para a geral
  const casos = [
    m.vira === 1 ? `${forma}+junto` : '',
    forma,
    id,
    (m.vira || 0) * lado < 0 ? 'de-frente' : '',
    (m.giro || 0) > 0 ? 'giro-bs' : '',
    '*',
  ];
  return texto[casos.find((c) => c in texto) ?? '*'] ?? '';
}
