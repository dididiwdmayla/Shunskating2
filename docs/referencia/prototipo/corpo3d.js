// O skatista em 3D: lê public/arte/3d/skatista.glb e põe os ossos onde o movimento mandou.
// Só entende o arquivo feito para este app: uma malha, uma cor por região, 15 ossos.
import * as THREE from './three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function leGLB(buffer) {
  const d = new DataView(buffer), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, n))), base = 28 + n;
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array }, K = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
  const le = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], A = T[a.componentType], k = K[a.type], p = (v.byteStride || k * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT, o = new A(buffer.slice(base + (v.byteOffset || 0), base + (v.byteOffset || 0) + v.byteLength)); return { o, k, p, norm: !!a.normalized } };
  const pr = j.meshes[0].primitives[0], geo = new THREE.BufferGeometry();
  for (const [nome, i] of Object.entries({ position: pr.attributes.POSITION, normal: pr.attributes.NORMAL, color: pr.attributes.COLOR_0, skinIndex: pr.attributes.JOINTS_0, skinWeight: pr.attributes.WEIGHTS_0 })) {
    const { o, k, p, norm } = le(i); geo.setAttribute(nome, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, p), k, 0, norm));
  }
  geo.setIndex(new THREE.BufferAttribute(le(pr.indices).o, 1));
  const inv = le(j.skins[0].inverseBindMatrices).o, ossos = j.skins[0].joints.map((k, i) => ({ nome: j.nodes[k].name, tam: j.nodes[k].extras.tam, inv: new THREE.Matrix4().fromArray(inv, i * 16) }));
  return { geo, ossos, pernas: pr.extras.pernas, corpo: pr.extras.corpo, tudo: geo.index.count };
}

const PELE = '#include <skinning_pars_vertex>\nvec3 P,N;void dobra(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nP=transformed;N=normalize(objectNormal);}\n';
const CINTURA = 103;
export function criaCorpo(glb, LUZT) {
  const { geo, ossos, pernas, tudo } = leGLB(glb), bones = ossos.map(o => { const b = new THREE.Bone(); b.name = o.nome; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b }), esq = new THREE.Skeleton(bones, ossos.map(o => o.inv));
  const corte = { value: new THREE.Vector2(1e4, 1e4) };   // nada aparece acima de x (altura na cena, para o corpo crescer) nem de y (altura no modelo parado, para fechar a cintura reta)
  const frente = new THREE.ShaderMaterial({ uniforms: { l: { value: LUZT }, corte }, vertexShader: PELE + 'attribute vec4 color;varying vec3 n,c;varying vec2 h;void main(){dobra();n=N;h=vec2(P.y,position.y*.01);c=color.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
    // a sombra é a mesma cor, mais escura; o preto clareia um fio na luz para o cabelo não virar buraco
    fragmentShader: 'uniform vec3 l;uniform vec2 corte;varying vec3 n,c;varying vec2 h;void main(){if(h.x>corte.x||h.y>corte.y)discard;bool z=dot(normalize(n),l)>.12;vec3 k=max(c.r,max(c.g,c.b))<.2?(z?c+.07:c):(z?c:c*.72);gl_FragColor=vec4(k,1.);}' });
  // o contorno vai um pouco para trás, na mesma linha de visão: some das dobras e fica na silhueta
  const linha = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { corte }, vertexShader: PELE + 'varying vec2 h;void main(){dobra();h=vec2(P.y,position.y*.01);vec4 q=viewMatrix*vec4(P+N*.62,1.);q.xyz*=1.+1.6/length(q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec2 corte;varying vec2 h;void main(){if(h.x>corte.x||h.y>corte.y)discard;gl_FragColor=vec4(.082,.09,.102,1.);}' });
  const faz = mat => { const m = new THREE.SkinnedMesh(geo, mat); m.bindMode = 'detached'; m.bind(esq, new THREE.Matrix4()); m.frustumCulled = false; m.matrixAutoUpdate = false; return m };
  const malhas = [faz(frente), faz(linha)], por = Object.fromEntries(ossos.map((o, i) => [o.nome, { b: bones[i], tam: o.tam }]));
  const ex = V(), ey = V(), ez = V();
  return {
    malhas, ossos: por, sombra: mat => { const m = faz(mat); m.matrixWorldAutoUpdate = false; return m },
    ate(etapa, altura) { geo.setDrawRange(0, etapa > 2 ? tudo : pernas); corte.value.set(altura, etapa > 2 ? 1e4 : CINTURA) },
    // y segue o osso, z é o lado da frente. tam estica o osso até a medida do movimento
    osso(nome, origem, y, z, tam) { const o = por[nome]; ey.copy(y).normalize(); ez.copy(z).addScaledVector(ey, -z.dot(ey)).normalize(); ex.crossVectors(ey, ez); o.b.matrixWorld.makeBasis(ex, ey.clone().multiplyScalar(tam ? tam / o.tam : 1), ez).setPosition(origem) },
    gira(nome, origem, q) { por[nome].b.matrixWorld.makeRotationFromQuaternion(q).setPosition(origem) }
  };
}
