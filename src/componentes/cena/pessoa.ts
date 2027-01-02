// O skatista. Pernas, braços e tronco feitos em código; quando o modelo chega, ele entra no lugar e só as meias continuam.
import * as THREE from 'three';
import type { Pose } from '../../nucleo/movimento';
import { criaCorpo } from './corpo3d';
import { Q, rad, V, X, Y, type Esqueleto, type PontoDoTubo } from './esqueleto';
import { chapada, grade, tinta, type Bancada } from './malhas';

const NR = 30, NS = 16;
type Caminho = (s: number) => PontoDoTubo;
type Largura = (s: number) => [number, number];

/** Interpola uma tabela de larguras. */
const tabela = (q: number[][]): Largura => (s) => {
  let k = 1;
  while (k < q.length - 1 && q[k][0] < s) k++;
  const a = q[k - 1], b = q[k], m = (s - a[0]) / (b[0] - a[0]), r = a[1] + (b[1] - a[1]) * m;
  return a.length > 2 ? [r, a[2] + (b[2] - a[2]) * m] : [r, r];
};
const rPerna = tabela([[0, 5], [0.05, 11.6], [0.2, 11.8], [0.5, 9.3], [0.72, 8.5], [0.9, 8.9], [1, 9.3]]);
const rBraco = tabela([[0, 4.4], [0.3, 4.5], [0.5, 3.9], [0.66, 4.1], [1, 2.5]]);
const rManga = tabela([[0, 5], [0.12, 7.4], [0.6, 7.3], [1, 8.2]]);
const rTronco = tabela([[0, 18.2, 13], [0.1, 17.8, 12.8], [0.4, 17, 11.8], [0.68, 19, 11.9], [0.82, 19.6, 11], [0.9, 16.4, 9.2], [0.96, 10, 7.8], [1, 7, 7]]);
const rPelve = tabela([[-13, 3, 3], [-11, 9, 7], [-7, 16, 11], [-2, 19.4, 12.6], [3, 19, 12.6], [8, 16.8, 11.4], [12, 15.6, 10.6]]);

/** Dois ossos: acha a junta do meio e devolve o caminho, com a dobra arredondada. */
function doisOssos(H: THREE.Vector3, A: THREE.Vector3, L1: number, L2: number, polo: THREE.Vector3, lado: THREE.Vector3, R: number) {
  const n = A.clone().sub(H), d = Math.min(n.length(), L1 + L2 - 0.5);
  n.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = polo.clone().addScaledVector(n, -polo.dot(n)).normalize(), K = H.clone().addScaledVector(n, a).addScaledVector(p, h);
  const d1 = K.clone().sub(H).normalize(), d2 = A.clone().sub(K).normalize(), p1 = K.clone().addScaledVector(d1, -R), p2 = K.clone().addScaledVector(d2, R);
  const ponto: Caminho = (s) => {
    if (s < 0.4) return { P: H.clone().lerp(p1, s / 0.4), tg: d1, lado };
    if (s >= 0.6) return { P: p2.clone().lerp(A, (s - 0.6) / 0.4), tg: d2, lado };
    const k = (s - 0.4) / 0.2;
    return { P: p1.clone().multiplyScalar((1 - k) ** 2).addScaledVector(K, 2 * k * (1 - k)).addScaledVector(p2, k * k), tg: d1.clone().lerp(d2, k).normalize(), lado };
  };
  return { K, d1, d2, p, ponto };
}

/** Escreve num tubo os pontos do caminho, com a largura de cada altura. */
function escreve(mesh: THREE.Mesh, ponto: Caminho, larg: Largura) {
  const nr = mesh.userData.nr as number, pos = mesh.geometry.attributes.position;
  for (let i = 0; i <= nr; i++) {
    const s = i / nr, { P, tg, lado } = ponto(s), e1 = lado.clone().addScaledVector(tg, -lado.dot(tg)).normalize(), e2 = V().crossVectors(tg, e1), [a, b] = larg(s);
    for (let j = 0; j <= NS; j++) {
      const t = (2 * Math.PI * j) / NS, c = Math.cos(t) * a, q = Math.sin(t) * b;
      pos.setXYZ(i * (NS + 1) + j, P.x + e1.x * c + e2.x * q, P.y + e1.y * c + e2.y * q, P.z + e1.z * c + e2.z * q);
    }
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  // a emenda do tubo leva a média das duas pontas, senão aparece um risco
  const nn = mesh.geometry.attributes.normal;
  for (let i = 0; i <= nr; i++) {
    const a = i * (NS + 1), b = a + NS, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1;
    for (const k of [a, b]) nn.setXYZ(k, x / l, y / l, z / l);
  }
}

/** Quanto dele aparece: 1 só o skate, 2 com as pernas, 3 o corpo todo. */
export type Etapa = 1 | 2 | 3;
/** A troca de etapa: de onde vem, para onde vai e quanto já andou, de 0 a 1. */
export interface Troca {
  antes: Etapa;
  etapa: Etapa;
  k: number;
}

export function criaPessoa({ cena, fino, grosso, peca }: Bancada) {
  const calca = tinta('branco', 'calca-sombra'), pele = tinta('pele', 'pele-sombra'), camisa = tinta('verde', 'verde-sombra'), la = tinta('meia', 'preto'), bone = tinta('vermelho', 'vermelho-sombra');
  const tubo = (mat: THREE.Material, nr = NR, linha = grosso) => {
    const m = peca(cena, grade(nr, NS, () => [0, 0, 0]), mat, linha);
    m.userData.nr = nr;
    return m;
  };
  const pernas = [tubo(calca), tubo(calca)], bracos = [tubo(pele, 22, fino), tubo(pele, 22, fino)], mangas = [tubo(camisa, 12), tubo(camisa, 12)];
  const tronco = tubo(camisa, 26), meias = [tubo(la, 4, fino), tubo(la, 4, fino)], pescoco = tubo(pele, 4, fino);

  const quadril = new THREE.Group();
  cena.add(quadril);
  const gPelve = grade(14, 24, (i, j) => {
    const y = -13 + 25 * i, [a, b] = rPelve(y), t = -2 * Math.PI * j;
    return [a * Math.cos(t), y, b * Math.sin(t)];
  });
  peca(quadril, gPelve, calca, grosso);

  // mãos: palma e dedos num volume só, mais o polegar. +z é a ponta dos dedos
  const gMao = grade(14, 12, (k, j) => {
    const a = 2 * Math.PI * j, w = k < 0.05 ? 1.6 : 2.2 + 2.1 * Math.sin((Math.min(1, k * 1.9) * Math.PI) / 2) - 2.4 * Math.max(0, (k - 0.62) / 0.38) ** 2, f = k > 0.98 ? 0.3 : 1;
    return [w * Math.cos(a) * f, (1.9 - k) * Math.sin(a) * f - 2.4 * k * k, 17 * k];
  });
  const gPolegar = grade(6, 8, (i, j) => {
    const a = 2 * Math.PI * j, r = 1.25 * (i > 0.9 ? 0.3 : 1);
    return [r * Math.cos(a), r * Math.sin(a), 6.5 * i];
  });
  const maos = [1, -1].map((s) => {
    const g = new THREE.Group();
    cena.add(g);
    peca(g, gMao, pele);
    const p = peca(g, gPolegar, pele);
    p.position.set(-s * 2.6, 0, 4);
    p.rotation.y = -s * 0.7;
    return g;
  });

  // cabeça sem rosto, de boné: a aba mostra para onde a pessoa olha. Origem na base do crânio; +z é a frente
  const cabeca = new THREE.Group();
  cena.add(cabeca);
  const gCranio = grade(18, 22, (i, j) => {
    const a = Math.PI * i, t = -2 * Math.PI * j, y = -Math.cos(a), r = Math.sin(a), q = y < 0 ? 1 + y * 0.24 : 1;
    return [7.5 * r * q * Math.cos(t), 11.2 * y, 9.3 * r * q * Math.sin(t) + (y < 0 ? -y * 1.3 : 0)];
  });
  const gBone = grade(10, 24, (i, j) => {
    const a = (Math.PI / 2) * i, t = -2 * Math.PI * j, r = Math.cos(a);
    return [8.5 * r * Math.cos(t), 2.2 + 10.4 * Math.sin(a), 10.2 * r * Math.sin(t)];
  });
  const aba = (lado: number, y: number) =>
    grade(8, 12, (z, j) => {
      const x = lado * (2 * j - 1);
      return [7.4 * x * (1 - 0.18 * z * z), y - 1.5 * x * x - 1.2 * z, 7.2 + (1 - x * x * 0.62) * 10.5 * z];
    });
  peca(cabeca, gCranio, pele);
  peca(cabeca, gBone, bone);
  peca(cabeca, aba(1, 2.6), bone);
  peca(cabeca, aba(-1, 1.9), tinta('vermelho-sombra', 'vermelho-sombra'));
  const orelha = new THREE.SphereGeometry(2, 10, 8).scale(0.55, 1.2, 0.8);
  for (const s of [1, -1]) peca(cabeca, orelha, pele).position.set(s * 7.5, -1.6, -0.6);

  let gente: ReturnType<typeof criaCorpo> | null = null, sombraDoModelo: THREE.Mesh | null = null;
  const pernasEmCodigo: THREE.Object3D[] = [...pernas, quadril], restoEmCodigo: THREE.Object3D[] = [tronco, ...bracos, ...mangas, ...maos, cabeca, pescoco];

  /** O modelo entra no lugar do corpo feito em código. */
  function modelo(glb: ArrayBuffer) {
    gente = criaCorpo(glb);
    sombraDoModelo = gente.sombra(chapada('cimento-2', THREE.DoubleSide));
    cena.add(...gente.malhas, sombraDoModelo);
  }

  function poe(p: Pose, e: Esqueleto, { antes, etapa, k }: Troca, planta: boolean) {
    const maior = k < 1 ? Math.max(etapa, antes) : etapa, comPernas = maior > 1 && !planta, comTudo = maior > 2 && !planta;
    for (const m of pernasEmCodigo) m.visible = comPernas && !gente;
    for (const m of restoEmCodigo) m.visible = comTudo && !gente;
    for (const m of meias) m.visible = comPernas;
    for (const m of gente ? [...gente.malhas, sombraDoModelo!] : []) m.visible = comPernas;
    if (!comPernas) return;

    const { g, eixoX, frente } = e, sufixo = (i: number) => ((i === 0) === g > 0 ? 'E' : 'D');
    quadril.position.copy(e.quadril.pos);
    quadril.quaternion.copy(e.quadril.quat);
    const pernasIK = e.tornozelos.map((A, i) => {
      const fora = eixoX.clone().multiplyScalar(i ? -1 : 1), o = doisOssos(e.base(i), A, 44, 43, frente.clone().addScaledVector(fora, 0.42), fora, 15);
      const fim = o.ponto(1).P.clone().addScaledVector(o.d2, -3.6), cano = V(0, 5, -6.6).applyQuaternion(e.pes[i].quat).add(e.pes[i].pos);
      escreve(meias[i], (s) => ({ P: cano.clone().lerp(fim.clone().addScaledVector(o.d2, -5), s), tg: o.d2.clone().negate(), lado: fora }), () => [4.3, 4.3]);
      if (!gente)
        escreve(
          pernas[i],
          (s) => (s > 0.6 ? { ...o.ponto(s), P: o.ponto(0.6).P.clone().lerp(fim, (s - 0.6) / 0.4) } : o.ponto(s)),
          (s) => {
            const k = rPerna(s)[0] + (s > 0.78 ? 0.5 * Math.sin((s - 0.78) * 62) : 0);
            return [k, k];
          },
        );
      return { o, H: e.base(i), A };
    });

    const topo = e.tronco(1), peito = e.tronco(0.84), reto = (v: THREE.Vector3) => v.clone().addScaledVector(peito.tg, -v.dot(peito.tg)).normalize();
    const ex = reto(e.ox), ef = reto(e.of);
    if (!gente) escreve(tronco, e.tronco, rTronco);
    const bracosIK = [0, 1].map((i) => {
      const fora = ex.clone().multiplyScalar(i ? -1 : 1), O = peito.P.clone().addScaledVector(fora, 16.2), [x, y, z] = p.maos.slice(i * 3, i * 3 + 3);
      const M = O.clone().addScaledVector(fora, x).addScaledVector(Y, y).addScaledVector(ef, z);
      const o = doisOssos(O, M, 27, 25, ef.clone().multiplyScalar(-0.9).addScaledVector(Y, -0.5).addScaledVector(fora, 0.35), ef, 7), fim = o.ponto(1).P;
      if (!gente) {
        escreve(bracos[i], o.ponto, rBraco);
        escreve(mangas[i], (s) => o.ponto(s * 0.31), rManga);
      }
      const zz = o.d2, xx = ef.clone().addScaledVector(zz, -ef.dot(zz)).normalize(), yy = V().crossVectors(zz, xx);
      maos[i].position.copy(o.K).addScaledVector(zz, 24);
      maos[i].quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx.multiplyScalar(-1), yy.multiplyScalar(-1), zz));
      return { o, O, fim: o.K.clone().addScaledVector(o.d2, Math.min(24, fim.distanceTo(o.K))) };
    });

    const qc = Q().setFromAxisAngle(Y, -rad(p.cabeca) * g);
    if (g < 0) qc.multiply(Q().setFromAxisAngle(Y, Math.PI));
    qc.multiply(Q().setFromAxisAngle(X, rad(p.olhar)));
    const cab = topo.P.clone().addScaledVector(topo.tg, 7).addScaledVector(Y, 6.5).add(V(0, 0, 2.5).applyQuaternion(qc));
    cabeca.position.copy(cab);
    cabeca.quaternion.copy(qc);
    if (!gente) {
      const nuca = cab.clone().add(V(0, -4, -2).applyQuaternion(qc));
      escreve(pescoco, (s) => ({ P: topo.P.clone().addScaledVector(topo.tg, -2).lerp(nuca, s), tg: cab.clone().sub(topo.P).normalize(), lado: e.ox }), () => [5, 5]);
      return;
    }

    // a parte nova cresce de baixo para cima; a que sai desce até sumir
    const alto = (n: Etapa) => (n === 1 ? p.y + 6 : n === 2 ? e.quadril.pos.y + 12 : cab.y + 26);
    gente.ate(maior, k < 1 ? alto(antes) + (alto(etapa) - alto(antes)) * k : 1e4);

    const olho = V(0, 0, 1).applyQuaternion(qc);
    gente.gira('quadril', e.quadril.pos, g < 0 ? e.quadril.quat.clone().multiply(Q().setFromAxisAngle(Y, Math.PI)) : e.quadril.quat);
    for (const [nome, s] of [['coluna', 0.213], ['peito', 0.6]] as const) {
      const a = e.tronco(s);
      gente.osso(nome, a.P, a.tg, V().crossVectors(a.lado.clone().multiplyScalar(g), a.tg));
    }
    const nasce = topo.P.clone().addScaledVector(topo.tg, -1), cranio = cab.clone().add(V(0, -2, -1.4).applyQuaternion(qc));
    gente.osso('pescoco', nasce, cranio.clone().sub(nasce), e.of.clone().add(olho), cranio.distanceTo(nasce));
    gente.gira('cabeca', cranio, qc);
    for (const i of [0, 1]) {
      const k = sufixo(i), { o, H, A } = pernasIK[i], b = bracosIK[i], costas = b.o.p.clone().negate(), pe = V(0, 0, 1).applyQuaternion(e.pes[i].quat);
      gente.osso('coxa' + k, H, o.d1, o.p, o.K.distanceTo(H));
      gente.osso('canela' + k, o.K, o.d2, o.p.clone().multiplyScalar(0.6).addScaledVector(pe, 0.4), A.distanceTo(o.K));
      gente.osso('braco' + k, b.O, b.o.d1, costas, b.o.K.distanceTo(b.O));
      gente.osso('antebraco' + k, b.o.K, b.o.d2, costas, b.fim.distanceTo(b.o.K));
      gente.osso('mao' + k, b.fim, b.o.d2, costas);
    }
  }
  return { poe, modelo, sombra: (achata: THREE.Matrix4) => void sombraDoModelo?.matrixWorld.copy(achata) };
}
export type Pessoa = ReturnType<typeof criaPessoa>;
