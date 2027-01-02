// Conta, em todas as versões, os quadros com um pé atravessando o shape. Roda no navegador.
// Portado de docs/referencia/prototipo/medida-dos-pes.js: se o número subir, o movimento piorou.
import * as THREE from 'three';
import { criaCena } from '../../src/componentes/cena/cena';
import { bico, formas, MANOBRAS, temLado } from '../../src/nucleo/movimento';
import '../../src/tema/tokens.css';

const cena = criaCena(document.querySelector('canvas')!);
cena.tamanho(40, 40);
cena.etapa(3, true);

export function mede() {
  const { board, tenis } = cena.pecas, sola = tenis[0].sola.attributes.position, pontos: number[] = [], onde: Record<string, number> = {};
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (let i = 0; i < sola.count; i += 3) if (Math.abs(sola.getX(i)) < 4) pontos.push(i);
  let total = 0, quadros = 0;
  for (const id in MANOBRAS)
    for (const lado of temLado(id) ? ([1, -1] as const) : ([1] as const))
      for (const f of formas(id)) {
        let n = 0;
        for (let k = 0; k <= 150; k++) {
          quadros++;
          cena.desenha(id, k / 150, lado, false, f.id);
          board.updateMatrixWorld(true);
          inv.copy(board.matrixWorld).invert();
          for (const { pe, sola: geo } of tenis) {
            let fundo = 0;
            pe.updateMatrixWorld(true);
            for (const q of pontos) {
              v.fromBufferAttribute(geo.attributes.position, q).applyMatrix4(pe.matrixWorld).applyMatrix4(inv);
              const y = v.y - bico(v.x);
              if (Math.abs(v.x) < 39 && Math.abs(v.z) < 9.6 && y < -0.8 && y > -9) fundo = Math.max(fundo, -y);
            }
            if (fundo > 1.2) n++;
          }
        }
        total += n;
        if (n) onde[[id, lado > 0 ? 'fs' : 'bs', f.id].join(' ')] = n;
      }
  return { total, quadros, onde };
}
Object.assign(window, { mede, cena });
