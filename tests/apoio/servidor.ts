// Um servidor de arquivos que troca de pasta no meio do teste, como um envio novo no mesmo endereço.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4',
};

export async function serve(pasta: string) {
  let raiz = pasta;
  const pedidos: string[] = [];
  const s = createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    let arquivo = join(raiz, normalize(caminho));
    pedidos.push(caminho);
    try {
      if (statSync(arquivo).isDirectory()) arquivo = join(arquivo, 'index.html');
      const corpo = readFileSync(arquivo);
      res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'cache-control': 'max-age=0, must-revalidate' }).end(corpo);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((ok) => s.listen(0, 'localhost', ok));
  const { port } = s.address() as AddressInfo;
  return {
    url: `http://localhost:${port}`,
    pedidos,
    troca: (nova: string) => void (raiz = nova),
    /** Derruba o servidor: para o navegador, é ficar sem internet. */
    para: () => new Promise<void>((ok) => (s.close(() => ok()), s.closeAllConnections())),
  };
}

/** O app que estava no ar antes deste lote, tirado do histórico. */
export function versaoAntiga() {
  const pasta = mkdtempSync(join(tmpdir(), 'shun-antigo-'));
  execFileSync('sh', ['-c', `git archive 43e4c13 index.html sw.js manifest.json css js data assets | tar x -C "${pasta}"`]);
  return pasta;
}
