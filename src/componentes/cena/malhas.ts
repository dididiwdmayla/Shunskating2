// Peças básicas do desenho: cores chapadas com corte seco, contorno preto e malhas feitas de uma grade de pontos.
import * as THREE from 'three';
import { V } from './esqueleto';

THREE.ColorManagement.enabled = false;

export const LUZ = V(-0.45, 1, 0.55).normalize();
/** Luz dos objetos: gira junto com a câmera, para o corte não sumir em nenhum ângulo. */
export const LUZT = LUZ.clone();

/** Lê uma cor de src/tema/tokens.css. */
export const cor = (nome: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim();

/** Duas cores chapadas: a da luz e a da sombra, com corte seco. */
export function tinta(luz: string, sombra: string, mapa?: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      a: { value: new THREE.Color(cor(luz)) },
      b: { value: new THREE.Color(cor(sombra)) },
      l: { value: LUZT },
      m: { value: mapa || null },
      k: { value: mapa ? 1 : 0 },
    },
    vertexShader:
      'varying vec3 n;varying vec2 w;void main(){w=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform vec3 a,b,l;uniform sampler2D m;uniform float k;varying vec3 n;varying vec2 w;void main(){vec3 c=dot(normalize(n),l)>.12?a:b;if(k>.5)c=texture2D(m,w).rgb;gl_FragColor=vec4(c,1.);}',
  });
}
export const chapada = (nome: string, side: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: cor(nome), side });
export const contorno = (e: number) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { e: { value: e }, c: { value: new THREE.Color(cor('preto')) } },
    vertexShader: 'uniform float e;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*e,1.);}',
    fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
  });

/** Malha de uma grade (i, j) de 0 a 1 para pontos no espaço. */
export function grade(ni: number, nj: number, f: (i: number, j: number) => number[], uv?: (i: number, j: number) => number[]) {
  const p: number[] = [], t: number[] = [], ix: number[] = [];
  for (let i = 0; i <= ni; i++)
    for (let j = 0; j <= nj; j++) {
      p.push(...f(i / ni, j / nj));
      t.push(...(uv ? uv(i / ni, j / nj) : [0, 0]));
    }
  for (let i = 0; i < ni; i++)
    for (let j = 0; j < nj; j++) {
      const a = i * (nj + 1) + j, b = a + nj + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** Monta peças com contorno e guarda quais fazem sombra no chão. */
export function criaBancada(cena: THREE.Scene) {
  const fino = contorno(0.5), grosso = contorno(0.75), comSombra: THREE.Mesh[] = [];
  function peca(pai: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, linha: THREE.Material | null = fino, sombra = true) {
    const m = new THREE.Mesh(geo, mat);
    pai.add(m);
    m.frustumCulled = false;
    if (linha) {
      const c = new THREE.Mesh(geo, linha);
      c.frustumCulled = false;
      m.add(c);
    }
    if (sombra) comSombra.push(m);
    return m;
  }
  return { cena, fino, grosso, comSombra, peca };
}
export type Bancada = ReturnType<typeof criaBancada>;
