// Service worker. Sai em /sw.js, o mesmo endereço do app antigo, para assumir o lugar dele.
// - A casca (página, telas, fontes, ícones) é guardada inteira na instalação.
// - A arte, o 3D e o app antigo são guardados conforme aparecem.
// Cada arquivo é guardado com a sua versão: quando muda, a cópia velha deixa de servir.
export {};
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] };

const CASCA = 'shun-app';
const SOB_DEMANDA = 'shun-visto';
const FONTES_DO_ANTIGO = 'shun-fontes';
const NOSSOS = [CASCA, SOB_DEMANDA, FONTES_DO_ANTIGO];

const ARQUIVOS = new Map(self.__WB_MANIFEST.map(({ url, revision }) => [url, revision ? `${url}?__v=${revision}` : url]));
const SEMPRE = /^arte\/vazios\/sem-internet\.webp$|^arte\/icone\/icone-(32|192)\.png$/;
const ehSobDemanda = (url: string) => !SEMPRE.test(url) && /^(arte|antigo)\/|^pedacos\/(cena|Em3D)-/.test(url);

const endereco = (chave: string) => new URL(chave, self.location.origin).href;
const caixaDe = (url: string) => caches.open(ehSobDemanda(url) ? SOB_DEMANDA : CASCA);

async function guarda(url: string) {
  const caixa = await caixaDe(url), chave = endereco(ARQUIVOS.get(url)!);
  if (await caixa.match(chave)) return;
  // `no-cache` confere com o servidor: nunca guarda uma cópia velha do navegador
  const resposta = await fetch(endereco(url), { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(`${url}: ${resposta.status}`);
  await caixa.put(chave, resposta);
}

/** Da caixa, se já estiver lá. Senão da rede, guardando para a próxima. */
async function responde(url: string): Promise<Response> {
  const caixa = await caixaDe(url), chave = endereco(ARQUIVOS.get(url)!), achado = await caixa.match(chave);
  if (achado) return achado;
  const resposta = await fetch(endereco(url));
  if (resposta.ok) await caixa.put(chave, resposta.clone()).catch(() => {}); // sem espaço, segue sem guardar
  return resposta;
}

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([...ARQUIVOS.keys()].filter((u) => !ehSobDemanda(u)).map(guarda)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome.startsWith('shun-') && !NOSSOS.includes(nome)) await caches.delete(nome);
      const atuais = new Set([...ARQUIVOS.values()].map(endereco));
      for (const nome of [CASCA, SOB_DEMANDA]) {
        const caixa = await caches.open(nome);
        for (const pedido of await caixa.keys()) if (!atuais.has(pedido.url)) await caixa.delete(pedido);
      }
      await self.clients.claim();
    })(),
  );
});

// O app antigo manda o texto; o formato com `type` é o do vite-plugin-pwa.
self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting' || e.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

/** O app antigo só abre sem internet se todos os arquivos dele estiverem aqui. */
const guardaAntigo = () => Promise.allSettled([...ARQUIVOS.keys()].filter((u) => u.startsWith('antigo/')).map(guarda));

async function fonteDoAntigo(pedido: Request) {
  const caixa = await caches.open(FONTES_DO_ANTIGO), achado = await caixa.match(pedido.url);
  if (achado) return achado;
  const resposta = await fetch(pedido);
  if (resposta.ok) await caixa.put(pedido.url, resposta.clone());
  return resposta;
}

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || request.headers.has('range')) return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(fonteDoAntigo(request));
  if (url.origin !== self.location.origin) return;

  let arquivo = url.pathname.slice(1);
  if (request.mode === 'navigate') {
    if (/^antigo(\/(index\.html)?)?$/.test(arquivo)) {
      arquivo = 'antigo/index.html';
      e.waitUntil(guardaAntigo());
    } else if (arquivo === '') arquivo = 'index.html';
  }
  if (ARQUIVOS.has(arquivo)) e.respondWith(responde(arquivo));
});
