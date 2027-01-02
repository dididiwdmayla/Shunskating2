import { camadas } from '../../nucleo/niveis';
import type { Cena } from '../cena/cena';
import { coresDe, tracoDaTinta } from '../tintas';

/** Por baixo do skate vai a estampa da manobra, no nível em que ela está. */
export async function pintaEstampa(cena: Cena, id: string, nivel: number, vale = () => true) {
  const cor = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim();
  const { cor: familia, fundo } = coresDe(id), tintas = camadas(nivel);
  const tracos = await Promise.all(tintas.map((t) => tracoDaTinta(id, t))).catch(() => []);
  if (!vale()) return;
  cena.estampa((c) => {
    c.fillStyle = cor(nivel >= 5 ? fundo : 'madeira');
    c.fillRect(0, 0, 240, 930);
    tracos.forEach((d, i) => {
      c.fillStyle = cor(tintas[i] === 'cor' ? familia : tintas[i]);
      c.fill(new Path2D(d), 'evenodd');
    });
  });
}
