// Desenha o skate, as pernas e o obstáculo na posição que movimento.js devolve.
import * as THREE from './three.module.js';
import { MANOBRAS, pose, bico, MEIO, LARG, TRUCK, BORDA, CANO, CAIXA } from './movimento.js';
THREE.ColorManagement.enabled = false;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), rad = g => g * Math.PI / 180;
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), LUZ = V(-.45, 1, .55).normalize();
const LUZT = LUZ.clone();
const C = { preto: '#15171A', branco: '#FAFAF5', vermelho: '#E0231C', amarelo: '#F7C600', azul: '#1F5FD1', verde: '#1F8F5F', madeira: '#DFB98A', cimento: '#CDD0CC', escuro: '#8D938F' };

// duas cores chapadas: a da luz e a da sombra, com corte seco
function tinta(luz, sombra, mapa) {
  return new THREE.ShaderMaterial({
    uniforms: { a: { value: new THREE.Color(luz) }, b: { value: new THREE.Color(sombra) }, l: { value: LUZT }, m: { value: mapa || null }, k: { value: mapa ? 1 : 0 } },
    vertexShader: 'varying vec3 n;varying vec2 w;void main(){w=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b,l;uniform sampler2D m;uniform float k;varying vec3 n;varying vec2 w;void main(){vec3 c=dot(normalize(n),l)>.12?a:b;if(k>.5)c=texture2D(m,w).rgb;gl_FragColor=vec4(c,1.);}'
  });
}
const contorno = e => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { e: { value: e } },
  vertexShader: 'uniform float e;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*e,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.082,.09,.102,1.);}' });
const T07 = contorno(.75), T05 = contorno(.5), CHAO = new THREE.MeshBasicMaterial({ color: C.escuro });
const comSombra = [];
function peca(pai, geo, mat, linha = T05, sombra = true) {
  const m = new THREE.Mesh(geo, mat); pai.add(m); m.frustumCulled = false;
  if (linha) { const c = new THREE.Mesh(geo, linha); c.frustumCulled = false; m.add(c) }
  if (sombra) comSombra.push(m);
  return m;
}
// malha de uma grade (i, j) -> ponto
function grade(ni, nj, f, uv) {
  const p = [], t = [], ix = [];
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { p.push(...f(i / ni, j / nj)); t.push(...(uv ? uv(i / ni, j / nj) : [0, 0])) }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + nj + 1; ix.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const meiaLarg = u => { const a = Math.abs(u) - 30; return a > 0 ? LARG * Math.sqrt(Math.max(0, 1 - (a / 10.5) ** 2)) : LARG };
const US = i => -MEIO * Math.cos(Math.PI * i);

export function criaCena(tela) {
  const rend = new THREE.WebGLRenderer({ canvas: tela, antialias: true }); rend.outputColorSpace = THREE.LinearSRGBColorSpace;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 10, 4000); cena.background = new THREE.Color(C.azul);
  const chao = new THREE.Mesh(new THREE.CircleGeometry(620, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.cimento })); cena.add(chao);
  const mundo = new THREE.Group(); cena.add(mundo);
  const risco = new THREE.MeshBasicMaterial({ color: '#B3B8B3' }), riscos = [];
  for (let i = -4; i <= 4; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(2, 900).rotateX(-Math.PI / 2), risco); r.position.set(i * 150, .05, 0); mundo.add(r); riscos.push(r) }

  // ---- o skate
  const board = new THREE.Group(); cena.add(board);
  const topo = (i, j) => { const u = US(i), w = meiaLarg(u), v = w * (2 * j - 1); return [u, bico(u) + .9 * (v / LARG) ** 2, v] };
  const tela2 = document.createElement('canvas'); tela2.width = 480; tela2.height = 1860;
  const mapa = new THREE.CanvasTexture(tela2); mapa.colorSpace = THREE.NoColorSpace; mapa.anisotropy = 8;
  peca(board, grade(48, 8, topo), tinta('#26292d', C.preto), null);
  peca(board, grade(48, 8, (i, j) => { const p = topo(i, 1 - j); p[1] -= 1.3; return p }, (i, j) => { const u = US(i), v = meiaLarg(u) * (1 - 2 * j); return [(1 - v / LARG) / 2, (u + MEIO) / (2 * MEIO)] }), tinta('#fff', '#fff', mapa), null);
  const aro = (s) => grade(48, 1, (i, j) => { const u = US(i), w = meiaLarg(u); return [u, bico(u) + .9 * (w / LARG) ** 2 - 1.3 * (s > 0 ? j : 1 - j), s * w] });
  for (const s of [1, -1]) peca(board, aro(s), tinta('#E9C99C', '#B98F5E'), null);
  // linha preta em volta do shape
  const halo = grade(48, 1, (i, j) => { const u = US(i), w = meiaLarg(u); const e = .7, n = Math.abs(u) > 30 ? (Math.abs(u) - 30) / 10.5 : 0; return [u + Math.sign(u) * n * e, bico(u) + .2 - 1.7 * j, 0].map((v, k) => k == 2 ? w + e * (1 - n) : v) });
  const halo2 = halo.clone().scale(1, 1, -1); const pretoDuplo = new THREE.MeshBasicMaterial({ color: C.preto, side: THREE.BackSide });
  board.add(new THREE.Mesh(halo, pretoDuplo)); const h2 = new THREE.Mesh(halo2, new THREE.MeshBasicMaterial({ color: C.preto, side: THREE.FrontSide })); board.add(h2);
  const roda = new THREE.CylinderGeometry(2.6, 2.6, 3.4, 20).rotateX(Math.PI / 2), miolo = new THREE.CylinderGeometry(1.1, 1.1, 3.6, 14).rotateX(Math.PI / 2);
  const eixo = new THREE.CylinderGeometry(.9, .9, 15, 10).rotateX(Math.PI / 2), base = new THREE.BoxGeometry(8, 1.2, 5.4), corpoT = new THREE.BoxGeometry(3.6, 5, 5);
  for (const s of [1, -1]) {
    peca(board, base, tinta(C.escuro, '#5d6360')).position.set(s * TRUCK, -1.9, 0);
    peca(board, corpoT, tinta(C.escuro, '#5d6360')).position.set(s * TRUCK, -4.6, 0);
    peca(board, eixo, tinta('#B3B8B3', '#5d6360')).position.set(s * TRUCK, -8.4, 0);
    for (const z of [1, -1]) { peca(board, roda, tinta(C.branco, '#C4C7C0')).position.set(s * TRUCK, -8.4, z * 8.4); const c = new THREE.Mesh(miolo, new THREE.MeshBasicMaterial({ color: C.preto })); c.position.set(s * TRUCK, -8.4, z * 8.4); board.add(c) }
  }

  // ---- os tênis. Origem no meio da sola; +z é a ponta
  const sola = s => { const k = s / 14.5; return k > .25 ? 4.9 * Math.sqrt(Math.max(0, 1 - ((k - .25) / .76) ** 2.4)) : 3.9 + 1 * Math.min(1, Math.max(0, (k + .9) / 1.15)) - (k < -.72 ? 3.9 * ((-.72 - k) / .28) ** 2.2 : 0) };
  const altura = s => { const k = s / 14.5; return k < -.05 ? 9.6 : k < .45 ? 9.6 - 5 * ((k + .05) / .5) ** .8 : 4.6 - 1.7 * ((k - .45) / .55) ** 1.6 };
  const SZ = i => -14.5 * Math.cos(Math.PI * i);
  const gSola = grade(26, 12, (i, j) => { const s = SZ(i), w = sola(s) + .35, a = -Math.PI / 2 + 2 * Math.PI * j, c = Math.cos(a), n = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** .35, 1.35 + 1.35 * Math.sign(n) * Math.abs(n) ** .35, s * 1.02] });
  const gCabedal = grade(26, 14, (i, j) => { const s0 = SZ(i), s = s0 * .97, w = sola(s0) * .98, h = altura(s0), a = Math.PI * j; return [w * Math.cos(a) * (1 - .25 * Math.sin(a) ** 3), 2.2 + (h - 2.2) * Math.sin(a) ** .62, s] });
  const tenis = (luz, sombra) => { const g = new THREE.Group(); g.scale.setScalar(1.06); cena.add(g); peca(g, gSola, tinta(C.branco, '#C4C7C0')); peca(g, gCabedal, tinta(luz, sombra)); return g };
  const pes = [tenis(C.vermelho, '#9E1813'), tenis(C.amarelo, '#B88F00')];

  // ---- as pernas: um tubo de calça por perna, refeito a cada quadro
  const NR = 30, NS = 16, calca = tinta(C.branco, '#B9BEBB');
  const perna = () => { const g = grade(NR, NS, () => [0, 0, 0]); const m = peca(cena, g, calca, T07); return m };
  const pernas = [perna(), perna()];
  const quadril = new THREE.Group(); cena.add(quadril);
  const PV = [[-13, 3, 3], [-11, 9, 7], [-7, 16, 11], [-2, 19.4, 12.6], [3, 19, 12.6], [8, 16.8, 11.4], [12, 15.6, 10.6]];
  const pelve = i => { const y = -13 + 25 * i; let k = 1; while (k < PV.length - 1 && PV[k][0] < y) k++; const [a, b, c] = PV[k - 1], [d, e, f] = PV[k], m = (y - a) / (d - a); return [b + (e - b) * m, c + (f - c) * m] };
  const gPelve = grade(14, 24, (i, j) => { const [a, b] = pelve(i), t = -2 * Math.PI * j; return [a * Math.cos(t), -13 + 25 * i, b * Math.sin(t)] });
  peca(quadril, gPelve, calca, T07);
  const cinto = peca(quadril, new THREE.CylinderGeometry(1, 1, 3.4, 28).scale(15.6, 1, 10.6), tinta('#26292d', C.preto), T05); cinto.position.y = 11.6;

  function medePerna(H, A, frente, abre, mesh) {
    const L1 = 44, L2 = 43, n = A.clone().sub(H); let d = Math.min(n.length(), L1 + L2 - .6); n.normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const polo = frente.clone().addScaledVector(abre, .42); polo.addScaledVector(n, -polo.dot(n)).normalize();
    const K = H.clone().addScaledVector(n, a).addScaledVector(polo, h), d1 = K.clone().sub(H).normalize(), d2 = A.clone().sub(K).normalize();
    const R = 15, p1 = K.clone().addScaledVector(d1, -R), p2 = K.clone().addScaledVector(d2, R), pos = mesh.geometry.attributes.position; let lado = null;
    const raio = [[0, 5], [.05, 11.6], [.2, 11.8], [.5, 9.3], [.72, 9.1], [.9, 10.4], [1, 11]];
    for (let i = 0; i <= NR; i++) {
      const s = i / NR; let P, tg;
      if (s < .4) { P = H.clone().lerp(p1, s / .4); tg = d1 } else if (s < .6) { const k = (s - .4) / .2; P = p1.clone().multiplyScalar((1 - k) ** 2).addScaledVector(K, 2 * k * (1 - k)).addScaledVector(p2, k * k); tg = d1.clone().lerp(d2, k).normalize() } else { P = p2.clone().lerp(A, (s - .6) / .4); tg = d2 }
      const e1 = (lado || abre).clone(); e1.addScaledVector(tg, -e1.dot(tg)).normalize(); lado = e1; const e2 = V().crossVectors(tg, e1);
      let k = 1; while (raio[k][0] < s) k++; const [s0, r0] = raio[k - 1], [s1, r1] = raio[k]; let r = r0 + (r1 - r0) * (s - s0) / (s1 - s0);
      if (s > .78) r += .55 * Math.sin((s - .78) * 62);
      for (let j = 0; j <= NS; j++) { const t = 2 * Math.PI * j / NS, c = Math.cos(t) * r, q = Math.sin(t) * r; pos.setXYZ(i * (NS + 1) + j, P.x + e1.x * c + e2.x * q, P.y + e1.y * c + e2.y * q, P.z + e1.z * c + e2.z * q) }
    }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
    const nn = mesh.geometry.attributes.normal; for (let i = 0; i <= NR; i++) { const a = i * (NS + 1), b = a + NS, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) nn.setXYZ(k, x / l, y / l, z / l) }
  }

  // ---- obstáculos
  const caixaT = (w, h, d, luz, sombra) => { const m = peca(mundo, new THREE.BoxGeometry(w, h, d), tinta(luz, sombra), T07, false); m.position.y = h / 2; return m };
  const COMP = 560 * .43;
  const quina = new THREE.Group(), cano = new THREE.Group(), caixa = new THREE.Group(); mundo.add(quina, cano, caixa);
  const poe = (g, ...ms) => { for (const m of ms) g.add(m) };
  { const b = caixaT(COMP, BORDA, 60, '#E4E6E1', '#A9AFAA'); b.position.z = 30; const f = caixaT(COMP + .4, 3.2, 3.2, '#5d6360', C.preto); f.position.set(0, BORDA - 1.3, .9); poe(quina, b, f) }
  { const t = caixaT(COMP, 5, 5, C.amarelo, '#B88F00'); t.position.y = CANO - 2.5; const p = [-1, 1].map(s => { const q = caixaT(4, CANO - 4, 4, '#5d6360', C.preto); q.position.x = s * (COMP / 2 - 26); return q }); poe(cano, t, ...p) }
  { const c = caixaT(COMP, CAIXA, 92, C.madeira, '#B98F5E'); const f = [-1, 1].map(s => { const q = caixaT(COMP, 3, 3, '#5d6360', C.preto); q.position.set(0, CAIXA - 1.4, s * 45); return q }); poe(caixa, c, ...f) }

  // sombra chapada no chão: a mesma peça, achatada na direção da luz
  const S = new THREE.Matrix4().set(1, -LUZ.x / LUZ.y, 0, 0, 0, 0, 0, .12, 0, -LUZ.z / LUZ.y, 1, 0, 0, 0, 0, 1);
  const sombras = comSombra.map(m => { const s = new THREE.Mesh(m.geometry, CHAO); s.matrixAutoUpdate = false; s.frustumCulled = false; CHAO.side = THREE.DoubleSide; s.userData.m = m; cena.add(s); return s });

  let vista = { yaw: -24, alto: 12 }, comPernas = true;
  const q1 = Q(), q2 = Q(), q3 = Q();
  function desenha(id, t, lado, goofy) {
    const p = pose(id, t, lado), g = goofy ? -1 : 1, rc = -rad(p.corpo) * g, rg = -rad(p.giro - p.corpo) * g;
    const centro = V(0, p.y, p.z * g), preso = Q().setFromAxisAngle(Y, rc).multiply(q1.setFromAxisAngle(Z, rad(p.p)));
    board.position.copy(centro); board.quaternion.copy(preso).multiply(q1.setFromAxisAngle(Y, rg)).multiply(q2.setFromAxisAngle(X, -rad(p.flip) * g));
    const corpo = Q().setFromAxisAngle(Y, rc), qq = Q().setFromAxisAngle(Y, rc * (p.obst ? .82 : 1)), eixoX = X.clone().applyQuaternion(qq), frente = V(0, 0, g).applyQuaternion(qq);
    const tornozelos = [p.frente, p.tras].map(([u, v, ang, h, solto], i) => {
      const du = (bico(u + .5) - bico(u - .5)), th = Math.atan2(Math.sin(rad(ang)), g * Math.cos(rad(ang)));
      const A = V(u, bico(u) + .3 + h * (1 - solto), v * g).applyQuaternion(preso).add(centro), B = V(u, h, v * g).applyQuaternion(corpo).add(centro);
      const qa = preso.clone().multiply(q1.setFromAxisAngle(Z, Math.atan(du))).multiply(q2.setFromAxisAngle(Y, th)), qb = corpo.clone().multiply(q2.setFromAxisAngle(Y, th)).multiply(q3.setFromAxisAngle(X, rad(14)));
      const f = pes[i]; f.position.copy(A).lerp(B, solto); f.quaternion.copy(qa).slerp(qb, solto);
      return V(0, 6.4, -6).applyQuaternion(f.quaternion).add(f.position);
    });
    const H = V(0, p.quadrilY, p.quadrilZ * g).addScaledVector(eixoX, p.quadrilX).addScaledVector(frente, -5);
    for (let k = 0; k < 40; k++) { const r = Math.max(...tornozelos.map((A, i) => A.distanceTo(H.clone().addScaledVector(eixoX, i ? -9 : 9).add(V(0, -3, 0))))); if (r <= 86) break; H.y -= 1 }
    quadril.position.copy(H); quadril.quaternion.copy(qq).multiply(q1.setFromAxisAngle(X, rad(10) * g));
    tornozelos.forEach((A, i) => medePerna(H.clone().addScaledVector(eixoX, i ? -9 : 9).add(V(0, -3, 0)), A, frente, eixoX.clone().multiplyScalar(i ? -1 : 1), pernas[i]));
    for (const m of [...pernas, quadril]) m.visible = comPernas;
    riscos.forEach((r, i) => r.position.x = (i - 4) * 150 - p.mundo % 150);
    quina.visible = cano.visible = caixa.visible = false;
    if (p.obst) { const o = { quina, cano, caixa }[p.obst.tipo]; o.visible = true; o.position.set((p.obst.de + p.obst.ate) / 2 - p.mundo, 0, p.obst.z * g); o.rotation.y = p.obst.lado * g < 0 ? Math.PI : 0 }
    cena.updateMatrixWorld(true);
    for (const s of sombras) { let v = true; for (let o = s.userData.m; o; o = o.parent) v = v && o.visible; s.visible = v; s.matrix.multiplyMatrices(S, s.userData.m.matrixWorld); s.matrixWorld.copy(s.matrix) }
    LUZT.set(.1, 1, .6).normalize().applyAxisAngle(Y, rad(vista.yaw + 24));
    const r = tela.getBoundingClientRect(), w = Math.max(1, r.width), hh = Math.max(1, r.height), dp = Math.min(2, devicePixelRatio || 1);
    if (tela.width != Math.round(w * dp) || tela.height != Math.round(hh * dp)) { rend.setPixelRatio(dp); rend.setSize(w, hh, false) }
    cam.aspect = w / hh; const dist = (comPernas ? 372 : 250) * Math.max(1, .95 / cam.aspect), yw = rad(vista.yaw), al = rad(vista.alto), alvo = V(0, comPernas ? 66 : 40, p.z * g * .5);
    cam.position.set(alvo.x + dist * Math.sin(yw) * Math.cos(al), alvo.y + dist * Math.sin(al), alvo.z + dist * Math.cos(yw) * Math.cos(al)); cam.lookAt(alvo); cam.updateProjectionMatrix();
    rend.render(cena, cam); return p;
  }
  return { desenha, vista, pernas: v => comPernas = v, ceu: c => cena.background.set(c), estampa(pinta) { const c = tela2.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); pinta(c); mapa.needsUpdate = true } };
}
