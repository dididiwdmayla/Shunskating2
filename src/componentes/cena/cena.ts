// Desenha o skate, o skatista e o obstáculo na posição que src/nucleo/movimento.ts devolve.
import * as THREE from 'three';
import { pose, type Lado } from '../../nucleo/movimento';
import { esqueleto, Q, rad, V, Y } from './esqueleto';
import { chapada, cor, criaBancada, LUZ, LUZT } from './malhas';
import { criaLugar } from './lugar';
import { criaSkate, criaTenis } from './skate';
import { criaPessoa, type Etapa } from './pessoa';

export type { Etapa };
export type Modo = 'corpo' | 'cima' | 'pes';
export interface Vista {
  /** de que lado se olha, em graus */
  yaw: number;
  alto: number;
  modo: Modo;
}

/** A distância e a altura da câmera em cada etapa. */
const QUADRO: Record<Etapa, [number, number]> = { 1: [265, 34], 2: [410, 66], 3: [545, 88] };
const TROCA = 450;

export function criaCena(tela: HTMLCanvasElement) {
  const rend = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
  rend.outputColorSpace = THREE.LinearSRGBColorSpace;
  rend.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 10, 4000);
  cena.background = new THREE.Color(cor('azul'));

  const bancada = criaBancada(cena);
  const poeLugar = criaLugar(bancada), skate = criaSkate(bancada), tenis = criaTenis(bancada);
  const pessoa = criaPessoa(bancada);

  // linha dos ombros, para a vista de cima. A ponta é o peito
  const regua = new THREE.Group();
  cena.add(regua);
  {
    const preto = chapada('preto'), verde = chapada('verde');
    const barra = (w: number, h: number, d: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    const ponta = (r: number, c: number, k: number, z: number, m: THREE.Material) => {
      const p = new THREE.Mesh(new THREE.ConeGeometry(r, c, 3).rotateX(Math.PI / 2).scale(1, k, 1), m);
      p.position.z = z;
      return p;
    };
    regua.add(barra(46, 0.6, 4.4, preto), barra(44.6, 0.7, 3, verde), ponta(5.4, 9, 0.12, 6.2, preto), ponta(4, 6.8, 0.2, 6, verde));
  }

  // sombra chapada no chão: a mesma peça, achatada na direção da luz
  const achata = new THREE.Matrix4().set(1, -LUZ.x / LUZ.y, 0, 0, 0, 0, 0, 0.12, 0, -LUZ.z / LUZ.y, 1, 0, 0, 0, 0, 1);
  const noChao = chapada('cimento-2', THREE.DoubleSide);
  const sombras = bancada.comSombra.map((peca) => {
    const s = new THREE.Mesh(peca.geometry, noChao);
    s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false;
    s.frustumCulled = false;
    cena.add(s);
    return { s, peca };
  });
  const visivel = (o: THREE.Object3D | null): boolean => !o || (o.visible && visivel(o.parent));

  const vista: Vista = { yaw: -24, alto: 12, modo: 'corpo' };
  // quando a etapa muda, a câmera abre e o corpo cresce de baixo para cima
  let etapa: Etapa = 1, antes: Etapa = 1, passou = TROCA, ultimo = 0, camA = QUADRO[1], camB = QUADRO[1];
  const andou = () => 1 - (1 - Math.min(1, passou / TROCA)) ** 3;
  const entre = (k: number): [number, number] => [camA[0] + (camB[0] - camA[0]) * k, camA[1] + (camB[1] - camA[1]) * k];

  function desenha(id: string, t: number, lado: Lado, goofy: boolean, forma?: string) {
    // um quadro que engasga conta pouco, para não engolir a troca
    const agora = performance.now();
    passou += Math.min(50, agora - ultimo);
    ultimo = agora;
    const p = pose(id, t, lado, forma), e = esqueleto(p, goofy), { g } = e, k = andou();
    const deCima = vista.modo === 'cima', maior = k < 1 ? Math.max(etapa, antes) : etapa;
    skate.board.position.copy(e.skate.pos);
    skate.board.quaternion.copy(e.skate.quat);
    skate.balanco.rotation.x = e.rola;
    skate.trucks.forEach((truck, i) => (truck.rotation.y = e.truck * (i ? -1 : 1)));
    e.pes.forEach((pe, i) => {
      tenis[i].pe.position.copy(pe.pos);
      tenis[i].pe.quaternion.copy(pe.quat);
      tenis[i].pe.visible = maior > 1;
      tenis[i].dobra(pe.dobra);
    });
    const peito = e.tronco(0.84).P;
    regua.visible = deCima && maior > 2;
    regua.position.set(peito.x, Math.max(p.y + 34, 46), peito.z);
    regua.quaternion.copy(e.qo);
    if (g < 0) regua.quaternion.multiply(Q().setFromAxisAngle(Y, Math.PI));
    pessoa.poe(p, e, { antes, etapa, k }, deCima);
    poeLugar(p, g);

    cena.updateMatrixWorld(true);
    for (const { s, peca } of sombras) {
      s.visible = visivel(peca);
      s.matrixWorld.multiplyMatrices(achata, peca.matrixWorld);
    }
    pessoa.sombra(achata);

    LUZT.set(0.1, 1, 0.6).normalize().applyAxisAngle(Y, rad(vista.yaw + 24));
    const [longe, altura] = vista.modo === 'corpo' ? entre(k) : deCima ? [290, 20] : [205, 0];
    const dist = longe * Math.max(1, 0.86 / cam.aspect), yw = rad(vista.yaw), al = rad(vista.alto);
    const alvo = vista.modo === 'pes' ? e.pes[0].pos.clone().lerp(e.skate.pos, 0.5).add(V(0, 6, 0)) : V(0, altura, p.z * g * 0.6);
    cam.position.set(alvo.x + dist * Math.sin(yw) * Math.cos(al), alvo.y + dist * Math.sin(al), alvo.z + dist * Math.cos(yw) * Math.cos(al));
    cam.lookAt(alvo);
    rend.render(cena, cam);
    return p.instante;
  }

  return {
    vista,
    desenha,
    /** O modelo do skatista, quando chega. */
    modelo(glb: ArrayBuffer) {
      pessoa.modelo(glb);
      // prepara as cores antes do primeiro toque, para ele não engasgar
      rend.compile(cena, cam);
    },
    /** Quanto do skatista aparece. `ja` troca na hora. */
    etapa(n: Etapa, ja = false) {
      camA = entre(andou());
      camB = QUADRO[n];
      antes = ja ? n : etapa;
      etapa = n;
      passou = ja ? TROCA : 0;
      ultimo = performance.now();
    },
    mudando: () => passou < TROCA,
    /** As peças que a medida dos pés confere. */
    pecas: { board: skate.board, tenis },
    tamanho(w: number, h: number) {
      rend.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    },
    /** Pinta a estampa por baixo do skate. O quadro é 240 x 930. */
    estampa(pinta: (c: CanvasRenderingContext2D) => void) {
      const c = skate.papel.getContext('2d');
      if (!c) return;
      c.setTransform(2, 0, 0, 2, 0, 0);
      pinta(c);
      skate.mapa.needsUpdate = true;
    },
    solta() {
      cena.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      skate.mapa.dispose();
      rend.dispose();
      rend.forceContextLoss();
    },
  };
}
export type Cena = ReturnType<typeof criaCena>;
