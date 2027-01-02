// Da pose em números para posições no espaço: skate, pés, quadril e tronco. Só conta, sem desenhar nada.
import { Quaternion, Vector3 } from 'three';
import { bico, LARG, type Pose } from '../../nucleo/movimento';

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const Q = () => new Quaternion();
export const rad = (g: number) => (g * Math.PI) / 180;
export const X = V(1);
export const Y = V(0, 1);
export const Z = V(0, 0, 1);

/** Tamanho do tênis em relação à malha. */
export const TENIS = 1.06;

/** Meia largura do shape na distância u do meio. */
export const meiaLarg = (u: number) => {
  const a = Math.abs(u) - 30;
  return a > 0 ? LARG * Math.sqrt(Math.max(0, 1 - (a / 10.5) ** 2)) : LARG;
};
/** Altura da lixa no ponto (u, v) do shape. */
export const lixa = (u: number, v: number) => bico(u) + 0.9 * (v / LARG) ** 2;

/** Meia largura da sola na distância s do meio do tênis. */
export const sola = (s: number) => {
  const k = s / 14.5;
  if (k > 0.25) return 4.9 * Math.sqrt(Math.max(0, 1 - ((k - 0.25) / 0.76) ** 2.4));
  return 3.9 + Math.min(1, Math.max(0, (k + 0.9) / 1.15)) - (k < -0.72 ? 3.9 * ((-0.72 - k) / 0.28) ** 2.2 : 0);
};

export interface Lugar {
  pos: Vector3;
  quat: Quaternion;
}
/** O tênis: `dobra` é o quanto ele dobra na bola do pé, em radianos. */
export interface Pe extends Lugar {
  dobra: number;
}
export interface PontoDoTubo {
  P: Vector3;
  tg: Vector3;
  lado: Vector3;
}

/** O tênis dobra na bola do pé: a distância dela até o meio da sola, e o tamanho da curva. */
export const DOBRA = 3.2;
export const CURVA = 5.5;

export function esqueleto(p: Pose, goofy: boolean) {
  const g = goofy ? -1 : 1;
  const ry = (a: number) => Q().setFromAxisAngle(Y, -rad(a) * g);
  const centro = V(p.x, p.y, p.z * g), rc = ry(p.corpo), preso = rc.clone().multiply(Q().setFromAxisAngle(Z, rad(p.p)));
  const skate: Lugar = {
    pos: centro,
    quat: preso.clone().multiply(ry(p.giro - p.corpo)).multiply(Q().setFromAxisAngle(X, -rad(p.flip) * g)),
  };
  // se a pessoa cai, os pés deixam de seguir o skate e passam a seguir o chão
  const ref = centro.clone().lerp(V(0, 0, p.quadrilZ * g), p.solo), inclina = Q().setFromAxisAngle(X, rad(p.rola) * g);
  // o skate foge para o lado e os pés ficam embaixo do corpo
  if (p.erro && !p.obst) ref.z = p.quadrilZ * g;
  const qq = ry(p.quadrilGiro), eixoX = X.clone().applyQuaternion(qq), frente = V(0, 0, g).applyQuaternion(qq);

  const pes = [p.frente, p.tras].map(([u, v, ang, h, solto, rola, ponta, noAr], i): Pe => {
    const du = bico(u + 0.5) - bico(u - 0.5), th = Math.atan2(Math.sin(rad(ang)), g * Math.cos(rad(ang)));
    const A = V(u, bico(u) + 0.3 + Math.max(0, h) * (1 - solto) + 7, v * g).applyQuaternion(inclina);
    A.y -= 7;
    A.applyQuaternion(preso).add(centro);
    const B = V(u, noAr, v * g).applyQuaternion(rc).add(ref);
    const qa = preso.clone().multiply(inclina).multiply(Q().setFromAxisAngle(Z, Math.atan(du))).multiply(Q().setFromAxisAngle(Y, th));
    const qb = rc.clone().multiply(Q().setFromAxisAngle(Y, th));
    // com o calcanhar alto e a ponta apoiada, o tênis dobra; no ar, só um pouco
    const dobra = rad(Math.min(46, Math.max(0, ponta))) * (1 - 0.72 * solto), cima = Y.clone().applyQuaternion(qa);
    const pe: Pe = { pos: A.lerp(B, solto), quat: qa.clone().slerp(qb, solto), dobra };
    // tornozelo: a ponta gira sobre a bola do pé (ou o calcanhar), e o tombo, sobre o lado de fora
    const giraEm = (q: Quaternion, x: number, z: number) => {
      const o = V(x, 0, z);
      pe.pos.add(o.clone().sub(o.clone().applyQuaternion(q)).applyQuaternion(pe.quat));
      pe.quat.multiply(q);
    };
    giraEm(Q().setFromAxisAngle(X, rad(ponta)), 0, ponta > 0 ? DOBRA * TENIS : -9);
    if (dobra > 0.01) pe.pos.addScaledVector(cima, (CURVA / dobra) * (1 - Math.cos(dobra)) * TENIS * (1 - solto));
    giraEm(Q().setFromAxisAngle(Z, rad(rola) * g * (i ? 1 : -1)), 4.6 * g * (i ? -1 : 1), 0);
    pe.pos.y = Math.max(0.1, pe.pos.y);
    return pe;
  });
  const tornozelos = pes.map((f) => V(0, 8.8, -6.6).applyQuaternion(f.quat).add(f.pos));

  const H = V(0, p.quadrilY, p.quadrilZ * g).addScaledVector(X.clone().applyQuaternion(rc), p.quadrilX).addScaledVector(frente, -p.recuo);
  const base = (i: number) => H.clone().addScaledVector(eixoX, i ? -8.6 : 8.6).add(V(0, -3, 0));
  for (let k = 0; k < 60; k++) {
    if (Math.max(...tornozelos.map((A, i) => A.distanceTo(base(i)))) <= 86) break;
    H.y -= 1;
  }
  const quadril: Lugar = { pos: H, quat: qq.clone().multiply(Q().setFromAxisAngle(X, rad(6 + p.curva * 0.42) * g)) };

  // tronco: nasce no quadril, dobra para a frente e termina na linha dos ombros, que pode estar torcida
  const qo = ry(p.ombro), ox = X.clone().applyQuaternion(qo), of = V(0, 0, g).applyQuaternion(qo);
  const ca = rad(p.curva), ci = rad(p.inclina);
  const subida = Y.clone()
    .multiplyScalar(Math.cos(ca) * Math.cos(ci))
    .addScaledVector(frente.clone().add(of).normalize(), Math.sin(ca))
    .addScaledVector(X.clone().applyQuaternion(rc), Math.sin(ci))
    .normalize();
  const qb = Y.clone().applyQuaternion(quadril.quat), P0 = H.clone().addScaledVector(qb, 3), P1 = P0.clone().addScaledVector(qb, 20), P2 = P1.clone().addScaledVector(subida, 31);
  const tronco = (s: number): PontoDoTubo => ({
    P: P0.clone().multiplyScalar((1 - s) ** 2).addScaledVector(P1, 2 * s * (1 - s)).addScaledVector(P2, s * s),
    tg: P1.clone().sub(P0).multiplyScalar(1 - s).add(P2.clone().sub(P1).multiplyScalar(s)).normalize(),
    lado: eixoX.clone().lerp(ox, Math.min(1, s * 1.15)).normalize(),
  });
  return { g, skate, rc, pes, tornozelos, base, quadril, eixoX, frente, qo, ox, of, tronco, rola: rad(p.rola) * g, truck: -rad(p.truck) * g };
}
export type Esqueleto = ReturnType<typeof esqueleto>;
