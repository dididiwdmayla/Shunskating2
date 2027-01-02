// O skate e os dois tênis.
import * as THREE from 'three';
import { bico, LARG, MEIO, TRUCK } from '../../nucleo/movimento';
import { CURVA, DOBRA, lixa, meiaLarg, sola, TENIS } from './esqueleto';
import { chapada, grade, tinta, type Bancada } from './malhas';

const US = (i: number) => -MEIO * Math.cos(Math.PI * i);

export function criaSkate({ cena, peca }: Bancada) {
  const board = new THREE.Group(), balanco = new THREE.Group(), prancha = new THREE.Group(), trucks = [new THREE.Group(), new THREE.Group()];
  cena.add(board);
  board.add(balanco, ...trucks);
  balanco.position.y = -7;
  balanco.add(prancha);
  prancha.position.y = 7;
  trucks.forEach((g, i) => (g.position.x = i ? -TRUCK : TRUCK));

  // a estampa fica num canvas: 240 x 930, em dobro
  const papel = document.createElement('canvas');
  papel.width = 480;
  papel.height = 1860;
  const mapa = new THREE.CanvasTexture(papel);
  mapa.colorSpace = THREE.NoColorSpace;
  mapa.anisotropy = 8;

  const topo = (i: number, j: number) => {
    const u = US(i), v = meiaLarg(u) * (2 * j - 1);
    return [u, lixa(u, v), v];
  };
  const fundo = (i: number, j: number) => {
    const p = topo(i, 1 - j);
    return [p[0], p[1] - 1.3, p[2]];
  };
  const noPapel = (i: number, j: number) => {
    const u = US(i), v = meiaLarg(u) * (1 - 2 * j);
    return [(1 - v / LARG) / 2, (u + MEIO) / (2 * MEIO)];
  };
  peca(prancha, grade(48, 8, topo), tinta('lixa', 'preto'), null);
  peca(prancha, grade(48, 8, fundo, noPapel), tinta('branco', 'branco', mapa), null);
  for (const s of [1, -1]) {
    const aro = grade(48, 1, (i, j) => {
      const u = US(i), w = meiaLarg(u);
      return [u, lixa(u, w) - 1.3 * (s > 0 ? j : 1 - j), s * w];
    });
    peca(prancha, aro, tinta('madeira-luz', 'madeira-sombra'), null);
  }
  // linha preta em volta do shape
  const halo = grade(48, 1, (i, j) => {
    const u = US(i), n = Math.abs(u) > 30 ? (Math.abs(u) - 30) / 10.5 : 0;
    return [u + Math.sign(u) * n * 0.7, bico(u) + 0.2 - 1.7 * j, meiaLarg(u) + 0.7 * (1 - n)];
  });
  prancha.add(new THREE.Mesh(halo, chapada('preto', THREE.BackSide)), new THREE.Mesh(halo.clone().scale(1, 1, -1), chapada('preto')));

  const roda = new THREE.CylinderGeometry(2.6, 2.6, 3.4, 20).rotateX(Math.PI / 2), miolo = new THREE.CylinderGeometry(1.1, 1.1, 3.6, 14).rotateX(Math.PI / 2);
  const eixo = new THREE.CylinderGeometry(0.9, 0.9, 15, 10).rotateX(Math.PI / 2), base = new THREE.BoxGeometry(8, 1.2, 5.4), corpo = new THREE.BoxGeometry(3.6, 5, 5);
  const ferro = tinta('cimento-2', 'ferro'), claro = tinta('risco', 'ferro'), uretano = tinta('branco', 'branco-sombra'), preto = chapada('preto');
  trucks.forEach((g, i) => {
    peca(prancha, base, ferro).position.set(i ? -TRUCK : TRUCK, -1.9, 0);
    peca(g, corpo, ferro).position.set(0, -4.8, 0);
    peca(g, eixo, claro).position.set(0, -8.4, 0);
    for (const z of [1, -1]) {
      peca(g, roda, uretano).position.set(0, -8.4, z * 8.4);
      const c = new THREE.Mesh(miolo, preto);
      c.position.set(0, -8.4, z * 8.4);
      g.add(c);
    }
  });
  return { board, balanco, trucks, papel, mapa };
}

/** Os tênis. Origem no meio da sola, +z é a ponta. O primeiro é o da frente, vermelho. */
export function criaTenis({ cena, peca }: Bancada) {
  const altura = (s: number) => {
    const k = s / 14.5;
    return k < -0.05 ? 9.6 : k < 0.45 ? 9.6 - 5 * ((k + 0.05) / 0.5) ** 0.8 : 4.6 - 1.7 * ((k - 0.45) / 0.55) ** 1.6;
  };
  const SZ = (i: number) => -14.5 * Math.cos(Math.PI * i);
  const gSola = grade(26, 12, (i, j) => {
    if (i === 0 || i === 1) return [0, 1.35, SZ(i) * 1.03];
    const s = SZ(i), w = sola(s) + 0.35, a = -Math.PI / 2 + 2 * Math.PI * j, c = Math.cos(a), n = Math.sin(a);
    return [w * Math.sign(c) * Math.abs(c) ** 0.35, 1.35 + 1.35 * Math.sign(n) * Math.abs(n) ** 0.35, s * 1.02];
  });
  const gCabedal = grade(26, 14, (i, j) => {
    if (i === 0 || i === 1) return [0, 2.4, SZ(i) * 0.98];
    const s = SZ(i), w = sola(s) * 0.98, h = altura(s), a = Math.PI * j;
    return [w * Math.cos(a) * (1 - 0.25 * Math.sin(a) ** 3), 2.2 + (h - 2.2) * Math.sin(a) ** 0.62, s * 0.97];
  });
  const retos = [gSola, gCabedal].map((g) => [g.attributes.position.array.slice(), g.attributes.normal.array.slice()]);
  return [
    ['vermelho', 'vermelho-sombra'],
    ['amarelo', 'amarelo-sombra'],
  ].map(([luz, sombra]) => {
    const pe = new THREE.Group(), partes = [gSola, gCabedal].map((g) => g.clone());
    pe.scale.setScalar(TENIS);
    cena.add(pe);
    peca(pe, partes[0], tinta('branco', 'branco-sombra'));
    peca(pe, partes[1], tinta(luz, sombra));
    let agora = 0;
    /** Quando o calcanhar sobe, o tênis dobra na bola do pé e a ponta continua deitada na lixa. */
    const dobra = (b: number) => {
      if (Math.abs(b - agora) < 0.002) return;
      agora = b;
      partes.forEach((geo, k) => {
        const [P, N] = retos[k], p = geo.attributes.position.array, n = geo.attributes.normal.array;
        for (let i = 0; i < P.length; i += 3) {
          const y = P[i + 1], z = P[i + 2], m = Math.min(Math.max((z - DOBRA) / CURVA, 0), 1);
          if (!m || !b) {
            p[i + 1] = y;
            p[i + 2] = z;
            n[i + 1] = N[i + 1];
            n[i + 2] = N[i + 2];
            continue;
          }
          const s = Math.sin(b * m), c = Math.cos(b * m), r = CURVA / b, resto = Math.max(0, z - DOBRA - CURVA);
          p[i + 1] = r * (1 - c) + resto * s + y * c;
          p[i + 2] = DOBRA + r * s + resto * c - y * s;
          n[i + 1] = N[i + 1] * c + N[i + 2] * s;
          n[i + 2] = N[i + 2] * c - N[i + 1] * s;
        }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      });
    };
    return { pe, dobra, sola: partes[0] };
  });
}
