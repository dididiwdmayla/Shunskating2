/**
 * sw-register.js — liga o service worker (sw.js) e avisa quando há versão nova.
 */
import { el } from './utils.js';

const FONT_HOSTS = /\/\/fonts\.(googleapis|gstatic)\.com\//;

/** Guarda as fontes já baixadas, que chegaram antes do service worker. */
async function keepFonts() {
    const urls = performance.getEntriesByType('resource')
        .map((e) => e.name)
        .filter((u) => FONT_HOSTS.test(u));
    const cache = await caches.open('shun-fontes');
    await Promise.all(urls.map(async (u) => {
        if (!(await cache.match(u))) await cache.add(u).catch(() => {});
    }));
}

export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    window.addEventListener('load', async () => {
        let registration;
        try {
            registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        } catch (err) {
            console.warn('[sw] não registrou', err);
            return;
        }

        let asked = false;
        const offer = (worker) => {
            if (document.querySelector('.update-banner')) return;
            document.body.appendChild(el('button', {
                className: 'update-banner',
                type: 'button',
                onClick: () => {
                    asked = true;
                    worker.postMessage('skip-waiting');
                }
            }, 'Nova versão, toque para atualizar'));
        };

        if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
        registration.addEventListener('updatefound', () => {
            const worker = registration.installing;
            worker.addEventListener('statechange', () => {
                if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
            });
        });
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (asked) location.reload();
        });
        // app instalado fica aberto por dias: confere quando volta pra frente
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') registration.update().catch(() => {});
        });

        navigator.serviceWorker.ready.then(keepFonts).catch(() => {});
    });
}
