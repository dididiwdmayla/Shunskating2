// Os arquivos de tinta de cada shape: baixa uma vez só e lembra do que já chegou.
import tintas from '../conteudo/tintas.json';
import { camadas } from '../nucleo/niveis';

export const arquivo = (id: string, tinta: string) => `/arte/shapes/${id}/${tinta}.svg`;
export const coresDe = (id: string) => (tintas as Record<string, { cor: string; fundo: string }>)[id] ?? { cor: 'amarelo', fundo: 'azul' };

const prontas = new Set<string>(), vindo = new Map<string, Promise<void>>();

function baixa(url: string): Promise<void> {
  let p = vindo.get(url);
  if (!p) {
    const img = new Image();
    img.src = url;
    p = img.decode().then(() => void prontas.add(url));
    // falhou: esquece, para tentar de novo na próxima vez que o shape aparecer
    p.catch(() => vindo.delete(url));
    vindo.set(url, p);
  }
  return p;
}

export const temTintas = (id: string, nivel: number) => camadas(nivel).every((t) => prontas.has(arquivo(id, t)));

/** Traz as tintas de um nível. O preto vem primeiro. */
export async function trazTintas(id: string, nivel: number) {
  if (!nivel) return;
  await baixa(arquivo(id, 'preto'));
  await Promise.all(camadas(nivel).map((t) => baixa(arquivo(id, t))));
}

/** O traço de uma tinta, para pintar a estampa por baixo do skate. */
export async function tracoDaTinta(id: string, tinta: string) {
  const texto = await fetch(arquivo(id, tinta)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
  return texto.match(/ d="([^"]+)"/)?.[1] ?? '';
}
