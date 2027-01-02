import type { Lado } from '../../nucleo/movimento';
import catalogo from '../../conteudo/catalogo.json';

const COM_LADO = new Set(catalogo.manobras.filter((m) => 'hasSides' in m && m.hasSides).map((m) => m.id));
/** A imagem parada de cada manobra, tirada do próprio 3D por ferramentas/paradas.mjs. */
export const parada = (id: string, lado: Lado) => `/arte/paradas/${id}${COM_LADO.has(id) ? (lado > 0 ? '-fs' : '-bs') : ''}.webp`;
