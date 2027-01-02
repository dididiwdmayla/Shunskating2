// Liga o service worker e avisa quando há versão nova esperando.
type Ouvinte = (atualiza: () => void) => void;
let ouvinte: Ouvinte | null = null, esperando: (() => void) | null = null;

/** Chama `f` quando houver versão nova. `f` recebe o que fazer no toque. */
export function aoTerVersaoNova(f: Ouvinte) {
  ouvinte = f;
  if (esperando) f(esperando);
  return () => void (ouvinte = null);
}

export function ligaOffline() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  let pediu = false;
  const oferece = (novo: ServiceWorker) => {
    esperando = () => {
      pediu = true;
      novo.postMessage({ type: 'SKIP_WAITING' });
    };
    ouvinte?.(esperando);
  };
  const liga = async () => {
    const registro = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
    if (registro.waiting && navigator.serviceWorker.controller) oferece(registro.waiting);
    registro.addEventListener('updatefound', () => {
      const novo = registro.installing;
      novo?.addEventListener('statechange', () => {
        if (novo.state === 'installed' && navigator.serviceWorker.controller) oferece(novo);
      });
    });
    // app instalado fica aberto por dias: confere quando volta para a frente
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registro.update().catch(() => {});
    });
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (pediu) location.reload();
  });
  const comeca = () => void liga().catch((e) => console.warn('[offline] não ligou', e));
  if (document.readyState === 'complete') comeca();
  else addEventListener('load', comeca);
}
