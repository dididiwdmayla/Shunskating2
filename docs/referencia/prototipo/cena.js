// Desenha o skate, as pernas e o obstáculo na posição que movimento.js devolve.
import * as THREE from './three.module.js';
import { criaCorpo } from './corpo3d.js';
import { pose, bico, MEIO, LARG, TRUCK, BORDA, CANO, CAIXA } from './movimento.js';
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
  const board = new THREE.Group(), balanco = new THREE.Group(), prancha = new THREE.Group(), trucks = [new THREE.Group(), new THREE.Group()]; cena.add(board);
  board.add(balanco, ...trucks); balanco.position.y = -7; balanco.add(prancha); prancha.position.y = 7; trucks.forEach((g, i) => g.position.x = i ? -TRUCK : TRUCK);
  const topo = (i, j) => { const u = US(i), w = meiaLarg(u), v = w * (2 * j - 1); return [u, bico(u) + .9 * (v / LARG) ** 2, v] };
  const tela2 = document.createElement('canvas'); tela2.width = 480; tela2.height = 1860;
  const mapa = new THREE.CanvasTexture(tela2); mapa.colorSpace = THREE.NoColorSpace; mapa.anisotropy = 8;
  peca(prancha, grade(48, 8, topo), tinta('#26292d', C.preto), null);
  peca(prancha, grade(48, 8, (i, j) => { const p = topo(i, 1 - j); p[1] -= 1.3; return p }, (i, j) => { const u = US(i), v = meiaLarg(u) * (1 - 2 * j); return [(1 - v / LARG) / 2, (u + MEIO) / (2 * MEIO)] }), tinta('#fff', '#fff', mapa), null);
  const aro = (s) => grade(48, 1, (i, j) => { const u = US(i), w = meiaLarg(u); return [u, bico(u) + .9 * (w / LARG) ** 2 - 1.3 * (s > 0 ? j : 1 - j), s * w] });
  for (const s of [1, -1]) peca(prancha, aro(s), tinta('#E9C99C', '#B98F5E'), null);
  // linha preta em volta do shape
  const halo = grade(48, 1, (i, j) => { const u = US(i), w = meiaLarg(u); const e = .7, n = Math.abs(u) > 30 ? (Math.abs(u) - 30) / 10.5 : 0; return [u + Math.sign(u) * n * e, bico(u) + .2 - 1.7 * j, 0].map((v, k) => k == 2 ? w + e * (1 - n) : v) });
  const halo2 = halo.clone().scale(1, 1, -1); const pretoDuplo = new THREE.MeshBasicMaterial({ color: C.preto, side: THREE.BackSide });
  prancha.add(new THREE.Mesh(halo, pretoDuplo)); const h2 = new THREE.Mesh(halo2, new THREE.MeshBasicMaterial({ color: C.preto, side: THREE.FrontSide })); prancha.add(h2);
  const roda = new THREE.CylinderGeometry(2.6, 2.6, 3.4, 20).rotateX(Math.PI / 2), miolo = new THREE.CylinderGeometry(1.1, 1.1, 3.6, 14).rotateX(Math.PI / 2);
  const eixo = new THREE.CylinderGeometry(.9, .9, 15, 10).rotateX(Math.PI / 2), base = new THREE.BoxGeometry(8, 1.2, 5.4), corpoT = new THREE.BoxGeometry(3.6, 5, 5);
  trucks.forEach((g, i) => {
    const s = i ? -1 : 1;
    peca(prancha, base, tinta(C.escuro, '#5d6360')).position.set(s * TRUCK, -1.9, 0);
    peca(g, corpoT, tinta(C.escuro, '#5d6360')).position.set(0, -4.8, 0);
    peca(g, eixo, tinta('#B3B8B3', '#5d6360')).position.set(0, -8.4, 0);
    for (const z of [1, -1]) { peca(g, roda, tinta(C.branco, '#C4C7C0')).position.set(0, -8.4, z * 8.4); const c = new THREE.Mesh(miolo, new THREE.MeshBasicMaterial({ color: C.preto })); c.position.set(0, -8.4, z * 8.4); g.add(c) }
  });

  // ---- os tênis. Origem no meio da sola; +z é a ponta
  const sola = s => { const k = s / 14.5; return k > .25 ? 4.9 * Math.sqrt(Math.max(0, 1 - ((k - .25) / .76) ** 2.4)) : 3.9 + 1 * Math.min(1, Math.max(0, (k + .9) / 1.15)) - (k < -.72 ? 3.9 * ((-.72 - k) / .28) ** 2.2 : 0) };
  const altura = s => { const k = s / 14.5; return k < -.05 ? 9.6 : k < .45 ? 9.6 - 5 * ((k + .05) / .5) ** .8 : 4.6 - 1.7 * ((k - .45) / .55) ** 1.6 };
  const SZ = i => -14.5 * Math.cos(Math.PI * i);
  const gSola = grade(26, 12, (i, j) => { if (i == 0 || i == 1) return [0, 1.35, SZ(i) * 1.03]; const s = SZ(i), w = sola(s) + .35, a = -Math.PI / 2 + 2 * Math.PI * j, c = Math.cos(a), n = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** .35, 1.35 + 1.35 * Math.sign(n) * Math.abs(n) ** .35, s * 1.02] });
  const gCabedal = grade(26, 14, (i, j) => { if (i == 0 || i == 1) return [0, 2.4, SZ(i) * .98]; const s0 = SZ(i), s = s0 * .97, w = sola(s0) * .98, h = altura(s0), a = Math.PI * j; return [w * Math.cos(a) * (1 - .25 * Math.sin(a) ** 3), 2.2 + (h - 2.2) * Math.sin(a) ** .62, s] });
  const tenis = (luz, sombra) => { const g = new THREE.Group(), gs = [gSola.clone(), gCabedal.clone()]; g.scale.setScalar(1.06); cena.add(g); peca(g, gs[0], tinta(C.branco, '#C4C7C0')); peca(g, gs[1], tinta(luz, sombra)); g.userData = { gs, dobra: 0 }; return g };
  // o tênis dobra na bola do pé: quando o calcanhar sobe, a ponta continua deitada na lixa
  const DOBRA = 3.2, CURVA = 5.5, bases = [gSola, gCabedal].map(g => [g.attributes.position.array.slice(), g.attributes.normal.array.slice()]);
  function dobraTenis(g, b) {
    if (Math.abs(b - g.userData.dobra) < .002) return; g.userData.dobra = b;
    g.userData.gs.forEach((geo, k) => { const [P, N] = bases[k], p = geo.attributes.position.array, n = geo.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], z = P[i + 2], m = Math.min(Math.max((z - DOBRA) / CURVA, 0), 1), a = b * m, s = Math.sin(a), c = Math.cos(a), r = b ? CURVA / b : 0, resto = Math.max(0, z - DOBRA - CURVA);
        if (!m || !b) { p[i + 1] = y; p[i + 2] = z; n[i + 1] = N[i + 1]; n[i + 2] = N[i + 2]; continue }
        p[i + 1] = r * (1 - c) + resto * s + y * c; p[i + 2] = DOBRA + r * s + resto * c - y * s; n[i + 1] = N[i + 1] * c + N[i + 2] * s; n[i + 2] = N[i + 2] * c - N[i + 1] * s }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true });
  }
  const pes = [tenis(C.vermelho, '#9E1813'), tenis(C.amarelo, '#B88F00')];

  // ---- o corpo. Pernas, braços, mangas e tronco são tubos refeitos a cada quadro
  const NR = 30, NS = 16, calca = tinta(C.branco, '#B9BEBB'), pele = tinta('#B98158', '#8A5A3C'), camisa = tinta(C.verde, '#14603F');
  const tubo = (mat, nr = NR, linha = T07) => { const m = peca(cena, grade(nr, NS, () => [0, 0, 0]), mat, linha); m.userData.nr = nr; return m };
  const pernas = [tubo(calca), tubo(calca)], bracos = [tubo(pele, 22, T05), tubo(pele, 22, T05)], mangas = [tubo(camisa, 12), tubo(camisa, 12)], tronco = tubo(camisa, 26), meias = [tubo(tinta('#3a3f44', C.preto), 4, T05), tubo(tinta('#3a3f44', C.preto), 4, T05)], pescoco = tubo(pele, 4, T05);
  const quadril = new THREE.Group(); cena.add(quadril);
  const PV = [[-13, 3, 3], [-11, 9, 7], [-7, 16, 11], [-2, 19.4, 12.6], [3, 19, 12.6], [8, 16.8, 11.4], [12, 15.6, 10.6]];
  const pelve = i => { const y = -13 + 25 * i; let k = 1; while (k < PV.length - 1 && PV[k][0] < y) k++; const [a, b, c] = PV[k - 1], [d, e, f] = PV[k], m = (y - a) / (d - a); return [b + (e - b) * m, c + (f - c) * m] };
  peca(quadril, grade(14, 24, (i, j) => { const [a, b] = pelve(i), t = -2 * Math.PI * j; return [a * Math.cos(t), -13 + 25 * i, b * Math.sin(t)] }), calca, T07);
  // mãos: palma e dedos num volume só, mais o polegar. +z é a ponta dos dedos
  const gMao = grade(14, 12, (i, j) => { const k = i, a = 2 * Math.PI * j, w = k < .05 ? 1.6 : 2.2 + 2.1 * Math.sin(Math.min(1, k * 1.9) * Math.PI / 2) - 2.4 * Math.max(0, (k - .62) / .38) ** 2, h = 1.9 - 1 * k; return [w * Math.cos(a) * (k > .98 ? .3 : 1), h * Math.sin(a) * (k > .98 ? .3 : 1) - 2.4 * k * k, 17 * k] });
  const gPolegar = grade(6, 8, (i, j) => { const a = 2 * Math.PI * j, r = 1.25 * (i > .9 ? .3 : 1); return [r * Math.cos(a), r * Math.sin(a), 6.5 * i] });
  const maos = [1, -1].map(s => { const g = new THREE.Group(); cena.add(g); peca(g, gMao, pele); const p = peca(g, gPolegar, pele); p.position.set(-s * 2.6, 0, 4); p.rotation.y = -s * .7; return g });
  // cabeça sem rosto, de boné: a aba mostra para onde a pessoa olha. Origem na base do crânio; +z é a frente
  const cabeca = new THREE.Group(); cena.add(cabeca);
  const gCranio = grade(18, 22, (i, j) => { const a = Math.PI * i, t = -2 * Math.PI * j, y = -Math.cos(a), r = Math.sin(a), q = y < 0 ? 1 + y * .24 : 1; return [7.5 * r * q * Math.cos(t), 11.2 * y, 9.3 * r * q * Math.sin(t) + (y < 0 ? -y * 1.3 : 0)] });
  const gBone = grade(10, 24, (i, j) => { const a = Math.PI / 2 * i, t = -2 * Math.PI * j, r = Math.cos(a); return [8.5 * r * Math.cos(t), 2.2 + 10.4 * Math.sin(a), 10.2 * r * Math.sin(t)] });
  const gAba = grade(8, 12, (i, j) => { const x = 2 * j - 1, z = i; return [7.4 * x * (1 - .18 * z * z), 2.6 - 1.5 * x * x - 1.2 * z, 7.2 + (1 - x * x * .62) * 10.5 * z] });
  const gAba2 = grade(8, 12, (i, j) => { const x = 1 - 2 * j, z = i; return [7.4 * x * (1 - .18 * z * z), 1.9 - 1.5 * x * x - 1.2 * z, 7.2 + (1 - x * x * .62) * 10.5 * z] });
  const bone = tinta(C.vermelho, '#9E1813');
  peca(cabeca, gCranio, pele); peca(cabeca, gBone, bone); peca(cabeca, gAba, bone); peca(cabeca, gAba2, tinta('#9E1813', '#7d120e'));
  const orelha = new THREE.SphereGeometry(2, 10, 8).scale(.55, 1.2, .8); for (const s of [1, -1]) peca(cabeca, orelha, pele).position.set(s * 7.5, -1.6, -.6);

  // linha dos ombros, para a vista de cima
  const regua = new THREE.Group(); cena.add(regua);
  const pr = new THREE.MeshBasicMaterial({ color: C.verde }), pt = new THREE.MeshBasicMaterial({ color: C.preto });
  { const a = new THREE.Mesh(new THREE.BoxGeometry(46, .6, 4.4), pt), b = new THREE.Mesh(new THREE.BoxGeometry(44.6, .7, 3), pr), c = new THREE.Mesh(new THREE.ConeGeometry(5.4, 9, 3).rotateX(Math.PI / 2).scale(1, .12, 1), pt), d = new THREE.Mesh(new THREE.ConeGeometry(4, 6.8, 3).rotateX(Math.PI / 2).scale(1, .2, 1), pr); c.position.z = 6.2; d.position.z = 6; regua.add(a, b, c, d) }

  let gente = null, sombraG = null;
  // escreve um tubo que passa pelos pontos, com a largura de cada altura. larg(s) -> [largura, profundidade]
  function escreve(mesh, ponto, larg) {
    if (gente && !meias.includes(mesh)) return;   // com o modelo, só as meias ainda são tubo
    const nr = mesh.userData.nr, pos = mesh.geometry.attributes.position;
    for (let i = 0; i <= nr; i++) {
      const s = i / nr, { P, tg, lado } = ponto(s), e1 = lado.clone().addScaledVector(tg, -lado.dot(tg)).normalize(), e2 = V().crossVectors(tg, e1), [a, b] = larg(s);
      for (let j = 0; j <= NS; j++) { const t = 2 * Math.PI * j / NS, c = Math.cos(t) * a, q = Math.sin(t) * b; pos.setXYZ(i * (NS + 1) + j, P.x + e1.x * c + e2.x * q, P.y + e1.y * c + e2.y * q, P.z + e1.z * c + e2.z * q) }
    }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
    const nn = mesh.geometry.attributes.normal; for (let i = 0; i <= nr; i++) { const a = i * (NS + 1), b = a + NS, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) nn.setXYZ(k, x / l, y / l, z / l) }
  }
  const tabela = q => s => { let k = 1; while (k < q.length - 1 && q[k][0] < s) k++; const [a, b] = [q[k - 1], q[k]], m = (s - a[0]) / (b[0] - a[0]), r = a[1] + (b[1] - a[1]) * m; return a.length > 2 ? [r, a[2] + (b[2] - a[2]) * m] : [r, r] };
  // dois ossos: acha a junta do meio e devolve o caminho, com a dobra arredondada
  function doisOssos(H, A, L1, L2, polo, lado, R) {
    const n = A.clone().sub(H), d = Math.min(n.length(), L1 + L2 - .5); n.normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), p = polo.clone().addScaledVector(n, -polo.dot(n)).normalize();
    const K = H.clone().addScaledVector(n, a).addScaledVector(p, h), d1 = K.clone().sub(H).normalize(), d2 = A.clone().sub(K).normalize(), p1 = K.clone().addScaledVector(d1, -R), p2 = K.clone().addScaledVector(d2, R);
    return { K, d1, d2, p, ponto: s => s < .4 ? { P: H.clone().lerp(p1, s / .4), tg: d1, lado } : s < .6 ? (k => ({ P: p1.clone().multiplyScalar((1 - k) ** 2).addScaledVector(K, 2 * k * (1 - k)).addScaledVector(p2, k * k), tg: d1.clone().lerp(d2, k).normalize(), lado }))((s - .4) / .2) : { P: p2.clone().lerp(A, (s - .6) / .4), tg: d2, lado } };
  }
  const rPerna = tabela([[0, 5], [.05, 11.6], [.2, 11.8], [.5, 9.3], [.72, 8.5], [.9, 8.9], [1, 9.3]]), rBraco = tabela([[0, 4.4], [.3, 4.5], [.5, 3.9], [.66, 4.1], [1, 2.5]]), rManga = tabela([[0, 5], [.12, 7.4], [.6, 7.3], [1, 8.2]]);
  const rTronco = tabela([[0, 18.2, 13], [.1, 17.8, 12.8], [.4, 17, 11.8], [.68, 19, 11.9], [.82, 19.6, 11], [.9, 16.4, 9.2], [.96, 10, 7.8], [1, 7, 7]]);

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

  // o modelo entra no lugar do corpo feito em código. Os tênis e as meias continuam sendo os de cima
  function modelo(glb) { gente = criaCorpo(glb, LUZT); cena.add(...gente.malhas); sombraG = gente.sombra(CHAO); cena.add(sombraG); return gente }

  let vista = { yaw: -24, alto: 12, zoom: 1, modo: 'corpo' };
  // as três etapas: 1 só o skate, 2 com as pernas, 3 o corpo todo. Cada uma tem a distância e a altura da câmera
  const QUADRO = { 1: [265, 34], 2: [410, 66], 3: [545, 88] }; let etapa = 1, antes = 1, inicio = -1e9, camA = QUADRO[1], camB = QUADRO[1];
  const anda = () => { const k = Math.min(1, (performance.now() - inicio) / 450); return 1 - (1 - k) ** 3 };
  function mudaEtapa(n, ja) { const k = anda(); camA = camA.map((v, i) => v + (camB[i] - v) * k); camB = QUADRO[n]; antes = ja ? n : etapa; etapa = n; inicio = ja ? -1e9 : performance.now() }
  const q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), CIMA = V(0, 1, 0);
  function desenha(id, t, lado, goofy, forma) {
    const p = pose(id, t, lado, forma), g = goofy ? -1 : 1, ry = a => Q().setFromAxisAngle(Y, -rad(a) * g);
    const centro = V(p.x, p.y, p.z * g), rc = ry(p.corpo), preso = rc.clone().multiply(q1.setFromAxisAngle(Z, rad(p.p)));
    board.position.copy(centro); board.quaternion.copy(preso).multiply(ry(p.giro - p.corpo)).multiply(q2.setFromAxisAngle(X, -rad(p.flip) * g));
    balanco.rotation.x = rad(p.rola) * g; trucks.forEach((k, i) => k.rotation.y = -rad(p.truck) * g * (i ? -1 : 1));
    // se a pessoa cai, os pés deixam de seguir o skate e passam a seguir o chão
    const ref = centro.clone().lerp(V(0, 0, p.quadrilZ * g), p.solo); if (p.erro && !p.obst) ref.z = p.quadrilZ * g;   // o skate foge para o lado e os pés ficam embaixo do corpo
    const inclina = Q().setFromAxisAngle(X, rad(p.rola) * g);
    const qq = ry(p.quadrilGiro), eixoX = X.clone().applyQuaternion(qq), frente = V(0, 0, g).applyQuaternion(qq);
    const tornozelos = [p.frente, p.tras].map(([u, v, ang, h, solto, rola, ponta, noAr], i) => {
      const du = bico(u + .5) - bico(u - .5), th = Math.atan2(Math.sin(rad(ang)), g * Math.cos(rad(ang)));
      const A = V(u, bico(u) + .3 + Math.max(0, h) * (1 - solto) + 7, v * g).applyQuaternion(inclina); A.y -= 7; A.applyQuaternion(preso).add(centro);
      const B = V(u, noAr, v * g).applyQuaternion(rc).add(ref);
      const qa = preso.clone().multiply(inclina).multiply(q1.setFromAxisAngle(Z, Math.atan(du))).multiply(q2.setFromAxisAngle(Y, th)), qb = rc.clone().multiply(q2.setFromAxisAngle(Y, th));
      const f = pes[i]; f.position.copy(A).lerp(B, solto); f.quaternion.copy(qa).slerp(qb, solto);
      // tornozelo: a ponta gira sobre a bola do pé (ou o calcanhar), e o tombo, sobre o lado de fora
      const giraEm = (q, x, z) => { const o = V(x, 0, z), d = o.clone().sub(o.clone().applyQuaternion(q)).applyQuaternion(f.quaternion); f.position.add(d); f.quaternion.multiply(q) };
      // com o calcanhar alto e a ponta apoiada, o tênis dobra; no ar, só um pouco
      const dobra = rad(Math.min(46, Math.max(0, ponta))) * (1 - .72 * solto); dobraTenis(f, dobra);
      giraEm(q3.setFromAxisAngle(X, rad(ponta)), 0, ponta > 0 ? DOBRA * 1.06 : -9); if (dobra > .01) f.position.addScaledVector(CIMA.clone().applyQuaternion(qa), (CURVA / dobra * (1 - Math.cos(dobra))) * 1.06 * (1 - solto)); giraEm(q4.setFromAxisAngle(Z, rad(rola) * g * (i ? 1 : -1)), 4.6 * g * (i ? -1 : 1), 0);
      if (f.position.y < .1) f.position.y = .1;
      return V(0, 8.8, -6.6).applyQuaternion(f.quaternion).add(f.position);
    });
    const H = V(0, p.quadrilY, p.quadrilZ * g).addScaledVector(X.clone().applyQuaternion(rc), p.quadrilX).addScaledVector(frente, -p.recuo), base = i => H.clone().addScaledVector(eixoX, i ? -8.6 : 8.6).add(V(0, -3, 0));
    for (let k = 0; k < 60; k++) { if (Math.max(...tornozelos.map((A, i) => A.distanceTo(base(i)))) <= 86) break; H.y -= 1 }
    quadril.position.copy(H); quadril.quaternion.copy(qq).multiply(q1.setFromAxisAngle(X, rad(6 + p.curva * .42) * g));
    const IP = [], IB = [], sufixo = i => (i == 0) == (g > 0) ? 'E' : 'D'; tornozelos.forEach((A, i) => { const fora = eixoX.clone().multiplyScalar(i ? -1 : 1), o = doisOssos(base(i), A, 44, 43, frente.clone().addScaledVector(fora, .42), fora, 15), _ = IP[i] = { o, H: base(i), A }, fimP = o.ponto(1).P.clone().addScaledVector(o.d2, -3.6), ponto = s => { const q = o.ponto(s); return s > .6 ? { ...q, P: o.ponto(.6).P.clone().lerp(fimP, (s - .6) / .4) } : q }; escreve(meias[i], s => ({ P: V(0, 5, -6.6).applyQuaternion(pes[i].quaternion).add(pes[i].position).lerp(fimP.clone().addScaledVector(o.d2, -5), s), tg: o.d2.clone().negate(), lado: fora }), () => [4.3, 4.3]); escreve(pernas[i], ponto, s => { const [r] = rPerna(s), k = r + (s > .78 ? .5 * Math.sin((s - .78) * 62) : 0); return [k, k] }) });
    // tronco: nasce no quadril, dobra para a frente e termina na linha dos ombros, que pode estar torcida
    const qo = ry(p.ombro), ox = X.clone().applyQuaternion(qo), of = V(0, 0, g).applyQuaternion(qo), meioF = frente.clone().add(of).normalize(), ca = rad(p.curva), ci = rad(p.inclina);
    const sobe = CIMA.clone().multiplyScalar(Math.cos(ca) * Math.cos(ci)).addScaledVector(meioF, Math.sin(ca)).addScaledVector(X.clone().applyQuaternion(rc), Math.sin(ci)).normalize();
    const qb = CIMA.clone().applyQuaternion(quadril.quaternion), P0 = H.clone().addScaledVector(qb, 3), P1 = P0.clone().addScaledVector(qb, 20), P2 = P1.clone().addScaledVector(sobe, 31);
    const tr = s => { const k = 1 - s, P = P0.clone().multiplyScalar(k * k).addScaledVector(P1, 2 * s * k).addScaledVector(P2, s * s), tg = P1.clone().sub(P0).multiplyScalar(k).add(P2.clone().sub(P1).multiplyScalar(s)).normalize(); return { P, tg, lado: eixoX.clone().lerp(ox, Math.min(1, s * 1.15)).normalize() } };
    escreve(tronco, tr, rTronco); const topo = tr(1), peito = tr(.84), ex = ox.clone().addScaledVector(peito.tg, -ox.dot(peito.tg)).normalize(), ef = of.clone().addScaledVector(peito.tg, -of.dot(peito.tg)).normalize();
    [0, 1].forEach(i => {
      const fora = ex.clone().multiplyScalar(i ? -1 : 1), O = peito.P.clone().addScaledVector(fora, 16.2), [x, y, z] = p.maos.slice(i * 3, i * 3 + 3);
      const M = O.clone().addScaledVector(fora, x).addScaledVector(CIMA, y).addScaledVector(ef, z), o = doisOssos(O, M, 27, 25, ef.clone().multiplyScalar(-.9).addScaledVector(CIMA, -.5).addScaledVector(fora, .35), ef, 7);
      const fim = o.ponto(1).P; IB[i] = { o, O, fim: o.K.clone().addScaledVector(o.d2, Math.min(24, fim.distanceTo(o.K))) }; escreve(bracos[i], o.ponto, rBraco); escreve(mangas[i], s => { const q = o.ponto(s * .31); return q }, rManga);
      const mo = maos[i], zz = o.d2, xx = ef.clone().addScaledVector(zz, -ef.dot(zz)).normalize(), yy = V().crossVectors(zz, xx); mo.position.copy(o.K).addScaledVector(zz, 24); mo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx.multiplyScalar(-1), yy.multiplyScalar(-1), zz));
    });
    const qc = ry(p.cabeca); if (g < 0) qc.multiply(q1.setFromAxisAngle(Y, Math.PI)); qc.multiply(q2.setFromAxisAngle(X, rad(p.olhar)));
    const nuca = topo.P.clone().addScaledVector(topo.tg, 5), cab = nuca.clone().add(CIMA.clone().multiplyScalar(6.5)).addScaledVector(topo.tg, 2).add(V(0, 0, 2.5).applyQuaternion(qc));
    cabeca.position.copy(cab); cabeca.quaternion.copy(qc);
    escreve(pescoco, s => ({ P: topo.P.clone().addScaledVector(topo.tg, -2).lerp(cab.clone().add(V(0, -4, -2).applyQuaternion(qc)), s), tg: cab.clone().sub(topo.P).normalize(), lado: ox }), () => [5, 5]);
    if (gente) {
      const meia = g < 0 ? q1.setFromAxisAngle(Y, Math.PI).clone() : Q(), qH = quadril.quaternion.clone().multiply(meia), olho = V(0, 0, 1).applyQuaternion(qc);
      gente.gira('quadril', H, qH);
      for (const [nome, s] of [['coluna', .213], ['peito', .6]]) { const a = tr(s), x = a.lado.clone().multiplyScalar(g); gente.osso(nome, a.P, a.tg, V().crossVectors(x, a.tg)) }
      const nasce = topo.P.clone().addScaledVector(topo.tg, -1), cranio = cab.clone().add(V(0, -2, -1.4).applyQuaternion(qc));
      gente.osso('pescoco', nasce, cranio.clone().sub(nasce), of.clone().add(olho), cranio.distanceTo(nasce)); gente.gira('cabeca', cranio, qc);
      [0, 1].forEach(i => {
        const k = sufixo(i), { o, H: h, A } = IP[i], b = IB[i], costas = b.o.p.clone().negate(), pe = V(0, 0, 1).applyQuaternion(pes[i].quaternion);
        gente.osso('coxa' + k, h, o.d1, o.p, o.K.distanceTo(h)); gente.osso('canela' + k, o.K, o.d2, o.p.clone().multiplyScalar(.6).addScaledVector(pe, .4), A.distanceTo(o.K));
        gente.osso('braco' + k, b.O, b.o.d1, costas, b.o.K.distanceTo(b.O)); gente.osso('antebraco' + k, b.o.K, b.o.d2, costas, b.fim.distanceTo(b.o.K)); gente.osso('mao' + k, b.fim, b.o.d2, costas);
      });
    }
    regua.position.set(peito.P.x, Math.max(p.y + 34, 46), peito.P.z); regua.quaternion.copy(qo); if (g < 0) regua.quaternion.multiply(q1.setFromAxisAngle(Y, Math.PI));
    const planta = vista.modo == 'cima', k = anda(), maior = k < 1 ? Math.max(etapa, antes) : etapa, comPes = maior > 1, comPernas = comPes && !planta, comTudo = maior > 2 && !planta; regua.visible = planta && maior > 2;
    for (const f of pes) f.visible = comPes;
    for (const m of [...pernas, quadril]) m.visible = comPernas && !gente; for (const m of [tronco, ...bracos, ...mangas, ...maos, cabeca, pescoco]) m.visible = comTudo && !gente; for (const m of meias) m.visible = comPernas;
    if (gente) {
      // a parte nova cresce de baixo para cima; a que sai desce até sumir
      const alto = n => n == 1 ? p.y + 6 : n == 2 ? H.y + 12 : cab.y + 26; gente.ate(maior, k < 1 ? alto(antes) + (alto(etapa) - alto(antes)) * k : 1e4);
      for (const m of [...gente.malhas, sombraG]) m.visible = comPernas;
    }
    riscos.forEach((r, i) => r.position.x = (i - 4) * 150 - p.mundo % 150);
    quina.visible = cano.visible = caixa.visible = false;
    if (p.obst) { const o = { quina, cano, caixa }[p.obst.tipo]; o.visible = true; o.position.set((p.obst.de + p.obst.ate) / 2 - p.mundo, 0, p.obst.z * g); o.rotation.y = p.obst.lado * g < 0 ? Math.PI : 0 }
    cena.updateMatrixWorld(true);
    for (const s of sombras) { let v = true; for (let o = s.userData.m; o; o = o.parent) v = v && o.visible; s.visible = v; s.matrix.multiplyMatrices(S, s.userData.m.matrixWorld); s.matrixWorld.copy(s.matrix) }
    if (gente) sombraG.matrixWorld.copy(S);
    LUZT.set(.1, 1, .6).normalize().applyAxisAngle(Y, rad(vista.yaw + 24));
    const r = tela.getBoundingClientRect(), w = Math.max(1, r.width), hh = Math.max(1, r.height), dp = Math.min(2, devicePixelRatio || 1);
    if (tela.width != Math.round(w * dp) || tela.height != Math.round(hh * dp)) { rend.setPixelRatio(dp); rend.setSize(w, hh, false) }
    cam.aspect = w / hh; const perto = vista.modo == 'pes', cheio = vista.modo == 'corpo', dist = (perto ? 205 : cheio ? camA[0] + (camB[0] - camA[0]) * k : vista.modo == 'cima' ? 290 : 250) / vista.zoom * Math.max(1, .86 / cam.aspect), yw = rad(vista.yaw), al = rad(vista.alto);
    const alvo = perto ? pes[0].position.clone().lerp(board.position, .5).add(V(0, 6, 0)) : V(0, cheio ? camA[1] + (camB[1] - camA[1]) * k : vista.modo == 'cima' ? 20 : 40, p.z * g * .6);
    cam.position.set(alvo.x + dist * Math.sin(yw) * Math.cos(al), alvo.y + dist * Math.sin(al), alvo.z + dist * Math.cos(yw) * Math.cos(al)); cam.lookAt(alvo); cam.updateProjectionMatrix();
    if (!vista.seco) rend.render(cena, cam); return p;
  }
  return { desenha, vista, modelo, pecas: { board, pes }, etapa: mudaEtapa, mudando: () => anda() < 1, ceu: c => cena.background.set(c), estampa(pinta) { const c = tela2.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); pinta(c); mapa.needsUpdate = true } };
}
