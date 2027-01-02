// O chão, a borda, o cano e o caixote.
import * as THREE from 'three';
import { ANDA, BORDA, CAIXA, CANO, type Pose } from '../../nucleo/movimento';
import { chapada, tinta, type Bancada } from './malhas';

const COMP = ANDA * 0.43;

export function criaLugar({ cena, grosso, peca }: Bancada) {
  cena.add(new THREE.Mesh(new THREE.CircleGeometry(620, 72).rotateX(-Math.PI / 2), chapada('cimento')));
  const mundo = new THREE.Group(), risco = chapada('risco');
  cena.add(mundo);
  const riscos = Array.from({ length: 9 }, () => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2, 900).rotateX(-Math.PI / 2), risco);
    r.position.y = 0.05;
    mundo.add(r);
    return r;
  });
  const caixa = (w: number, h: number, d: number, luz: string, sombra: string, x = 0, y = h / 2, z = 0) => {
    const m = peca(mundo, new THREE.BoxGeometry(w, h, d), tinta(luz, sombra), grosso, false);
    m.position.set(x, y, z);
    return m;
  };
  const junta = (...pecas: THREE.Mesh[]) => {
    const g = new THREE.Group();
    g.add(...pecas);
    mundo.add(g);
    return g;
  };
  const obstaculos = {
    quina: junta(caixa(COMP, BORDA, 60, 'concreto', 'concreto-sombra', 0, BORDA / 2, 30), caixa(COMP + 0.4, 3.2, 3.2, 'ferro', 'preto', 0, BORDA - 1.3, 0.9)),
    cano: junta(
      caixa(COMP, 5, 5, 'amarelo', 'amarelo-sombra', 0, CANO - 2.5),
      ...[-1, 1].map((s) => caixa(4, CANO - 4, 4, 'ferro', 'preto', s * (COMP / 2 - 26))),
    ),
    caixa: junta(
      caixa(COMP, CAIXA, 92, 'madeira', 'madeira-sombra'),
      ...[-1, 1].map((s) => caixa(COMP, 3, 3, 'ferro', 'preto', 0, CAIXA - 1.4, s * 45)),
    ),
  };
  return (p: Pose, g: number) => {
    riscos.forEach((r, i) => (r.position.x = (i - 4) * 150 - (p.mundo % 150)));
    for (const o of Object.values(obstaculos)) o.visible = false;
    if (!p.obst) return;
    const o = obstaculos[p.obst.tipo];
    o.visible = true;
    o.position.set((p.obst.de + p.obst.ate) / 2 - p.mundo, 0, p.obst.z * g);
    o.rotation.y = p.obst.lado * g < 0 ? Math.PI : 0;
  };
}
