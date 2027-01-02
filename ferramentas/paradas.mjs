// Tira do próprio 3D a imagem parada de cada manobra: node ferramentas/paradas.mjs
// Rode de novo quando o movimento ou a cena mudarem.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('@playwright/test');
const servidor = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await servidor.listen();
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const pagina = await navegador.newPage({ deviceScaleFactor: 2 });
pagina.on('pageerror', (e) => console.error(e));
await pagina.goto('http://localhost:5199/ferramentas/paradas.html');
await pagina.waitForFunction('window.tira');
const imagens = await pagina.evaluate('window.tira()');
mkdirSync('public/arte/paradas', { recursive: true });
let soma = 0;
for (const [nome, b64] of Object.entries(imagens)) {
  const dados = Buffer.from(b64, 'base64');
  soma += dados.length;
  writeFileSync(`public/arte/paradas/${nome}.webp`, dados);
}
console.log(`${Object.keys(imagens).length} imagens, ${Math.round(soma / 1024)} KB`);
await navegador.close();
await servidor.close();
