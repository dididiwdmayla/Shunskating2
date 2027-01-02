// O skatista em 3D: lê public/arte/3d/skatista.glb e põe os ossos onde o movimento mandou.
// Só entende o arquivo feito para este app: uma malha, uma cor por região, 15 ossos.
import * as THREE from 'three';
import { V } from './esqueleto';
import { cor, LUZT } from './malhas';

type Numeros = Int8Array | Uint8Array | Int16Array | Uint16Array | Float32Array;
type TipoDeNumero = new (b: ArrayBuffer) => Numeros;
interface Gltf {
  accessors: { bufferView: number; componentType: number; type: string; normalized?: boolean }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; extras: { pernas: number } }[] }[];
  skins: { inverseBindMatrices: number; joints: number[] }[];
  nodes: { name: string; extras: { tam: number } }[];
}

export function leGLB(buffer: ArrayBuffer) {
  const n = new DataView(buffer).getUint32(12, true), base = 28 + n;
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, n))) as Gltf;
  const tipos: Record<number, TipoDeNumero & { BYTES_PER_ELEMENT: number }> = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array };
  const larguras: Record<string, number> = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
  const le = (i: number) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], Tipo = tipos[a.componentType], k = larguras[a.type], de = base + (v.byteOffset || 0);
    return { o: new Tipo(buffer.slice(de, de + v.byteLength)), k, passo: (v.byteStride || k * Tipo.BYTES_PER_ELEMENT) / Tipo.BYTES_PER_ELEMENT, norm: !!a.normalized };
  };
  const pr = j.meshes[0].primitives[0], geo = new THREE.BufferGeometry(), at = pr.attributes;
  for (const [nome, i] of Object.entries({ position: at.POSITION, normal: at.NORMAL, color: at.COLOR_0, skinIndex: at.JOINTS_0, skinWeight: at.WEIGHTS_0 })) {
    const { o, k, passo, norm } = le(i);
    geo.setAttribute(nome, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, passo), k, 0, norm));
  }
  const indices = new THREE.BufferAttribute(le(pr.indices).o, 1);
  geo.setIndex(indices);
  const inv = le(j.skins[0].inverseBindMatrices).o;
  const ossos = j.skins[0].joints.map((k, i) => ({ nome: j.nodes[k].name, tam: j.nodes[k].extras.tam, inv: new THREE.Matrix4().fromArray(inv, i * 16) }));
  return { geo, ossos, pernas: pr.extras.pernas, tudo: indices.count };
}

const PELE =
  '#include <skinning_pars_vertex>\nvec3 P,N;void dobra(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nP=transformed;N=normalize(objectNormal);}\n';

/** Altura da cintura no modelo parado, em cm: onde as pernas acabam quando aparecem sozinhas. */
const CINTURA = 103;

export function criaCorpo(glb: ArrayBuffer) {
  const { geo, ossos, pernas, tudo } = leGLB(glb);
  const bones = ossos.map((o) => {
    const b = new THREE.Bone();
    b.name = o.nome;
    b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
    return b;
  });
  const esq = new THREE.Skeleton(bones, ossos.map((o) => o.inv));
  // nada aparece acima de x (altura na cena, para o corpo crescer) nem de y (altura no modelo parado, para fechar a cintura reta)
  const corte = { value: new THREE.Vector2(1e4, 1e4) };
  const frente = new THREE.ShaderMaterial({
    uniforms: { l: { value: LUZT }, corte },
    vertexShader: PELE + 'attribute vec4 color;varying vec3 n,c;varying vec2 h;void main(){dobra();n=N;h=vec2(P.y,position.y*.01);c=color.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
    // a sombra é a mesma cor, mais escura; o preto clareia um fio na luz para o cabelo não virar buraco
    fragmentShader:
      'uniform vec3 l;uniform vec2 corte;varying vec3 n,c;varying vec2 h;void main(){if(h.x>corte.x||h.y>corte.y)discard;bool z=dot(normalize(n),l)>.12;vec3 k=max(c.r,max(c.g,c.b))<.2?(z?c+.07:c):(z?c:c*.72);gl_FragColor=vec4(k,1.);}',
  });
  // o contorno vai um pouco para trás, na mesma linha de visão: some das dobras e fica na silhueta
  const linha = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { c: { value: new THREE.Color(cor('preto')) }, corte },
    vertexShader: PELE + 'varying vec2 h;void main(){dobra();h=vec2(P.y,position.y*.01);vec4 q=viewMatrix*vec4(P+N*.62,1.);q.xyz*=1.+1.6/length(q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'uniform vec3 c;uniform vec2 corte;varying vec2 h;void main(){if(h.x>corte.x||h.y>corte.y)discard;gl_FragColor=vec4(c,1.);}',
  });
  const faz = (mat: THREE.Material) => {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.bindMode = THREE.DetachedBindMode;
    m.bind(esq, new THREE.Matrix4());
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    return m;
  };
  const por = Object.fromEntries(ossos.map((o, i) => [o.nome, { b: bones[i], tam: o.tam }]));
  const ex = V(), ey = V(), ez = V();
  return {
    malhas: [faz(frente), faz(linha)],
    sombra(mat: THREE.Material) {
      const m = faz(mat);
      m.matrixWorldAutoUpdate = false;
      return m;
    },
    /** Até onde o corpo aparece: só as pernas ou tudo, e até que altura enquanto cresce. */
    ate(etapa: number, altura: number) {
      geo.setDrawRange(0, etapa > 2 ? tudo : pernas);
      corte.value.set(altura, etapa > 2 ? 1e4 : CINTURA);
    },
    /** y segue o osso, z é o lado da frente. tam estica o osso até a medida do movimento. */
    osso(nome: string, origem: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, tam?: number) {
      const o = por[nome];
      ey.copy(y).normalize();
      ez.copy(z).addScaledVector(ey, -z.dot(ey)).normalize();
      ex.crossVectors(ey, ez);
      o.b.matrixWorld.makeBasis(ex, ey.clone().multiplyScalar(tam ? tam / o.tam : 1), ez).setPosition(origem);
    },
    gira: (nome: string, origem: THREE.Vector3, q: THREE.Quaternion) => void por[nome].b.matrixWorld.makeRotationFromQuaternion(q).setPosition(origem),
  };
}
