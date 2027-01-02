// Mede, em todas as versões, quantos quadros têm um pé atravessando o shape. Roda no navegador: mede(cena).
// Serve de trava: se o número subir depois de uma mudança, o movimento piorou.
import * as THREE from './three.module.js';
import { MANOBRAS, temLado, formas, bico } from './movimento.js';
export function mede(cena) {
  cena.etapa(3, true); cena.vista.seco = true; const g0 = cena.pecas.pes[0].userData.gs[0].attributes.position, pontos = [], R = {}; let total = 0;
  for (let i = 0; i < g0.count; i += 3) if (Math.abs(g0.getX(i)) < 4) pontos.push(i);
  for (const id in MANOBRAS) for (const l of temLado(id) ? [1, -1] : [1]) for (const f of formas(id)) {
    let n = 0;
    for (let k = 0; k <= 150; k++) {
      cena.desenha(id, k / 150, l, false, f.id); cena.pecas.board.updateMatrixWorld(true); const inv = cena.pecas.board.matrixWorld.clone().invert();
      for (const pe of cena.pecas.pes) {
        pe.updateMatrixWorld(true); const p = pe.userData.gs[0].attributes.position; let fundo = 0;
        for (const q of pontos) { const v = new THREE.Vector3().fromBufferAttribute(p, q).applyMatrix4(pe.matrixWorld).applyMatrix4(inv); if (Math.abs(v.x) < 39 && Math.abs(v.z) < 9.6) { const y = v.y - bico(v.x); if (y < -.8 && y > -9) fundo = Math.max(fundo, -y) } }
        if (fundo > 1.2) n++;
      }
    }
    total += n; if (n) R[[id, l > 0 ? 'fs' : 'bs', f.id].join(' ')] = n;
  }
  cena.vista.seco = false; return { total, ...R };
}
