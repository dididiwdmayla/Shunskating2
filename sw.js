/* Service worker: casca e dados em cache. Mudou arquivo do app? Suba VERSION. */
const VERSION = 'lote1-1';
const CACHE = `shun-${VERSION}`;
const FONTS = 'shun-fontes';

/* Vídeos e músicas ficam de fora de propósito. */
const SHELL = [
    './',
    'manifest.json',
    'css/tokens.css', 'css/reset.css', 'css/base.css', 'css/zine-effects.css', 'css/components.css',
    'css/screens/ajustes.css', 'css/screens/bomb-ideas.css', 'css/screens/dicas.css', 'css/screens/game.css',
    'css/screens/historic-tricks.css', 'css/screens/home.css', 'css/screens/media-refs.css',
    'css/screens/metas.css', 'css/screens/music.css', 'css/screens/skatistas.css',
    'css/screens/trick-detail.css', 'css/screens/tricks.css',
    'js/app.js', 'js/audio-fx.js', 'js/cola.js', 'js/daily-suggestion.js', 'js/highlights.js',
    'js/lines-engine.js', 'js/music-db.js', 'js/music-player.js', 'js/navigation.js', 'js/qr-gen.js',
    'js/scroll-video.js', 'js/sfx.js', 'js/stamp-gen.js', 'js/stats.js', 'js/storage.js',
    'js/sw-register.js', 'js/utils.js', 'js/video-db.js',
    'js/screens/ajustes.js', 'js/screens/bomb-ideas.js', 'js/screens/dicas.js', 'js/screens/game.js',
    'js/screens/historic-tricks.js', 'js/screens/home.js', 'js/screens/media-refs.js',
    'js/screens/metas.js', 'js/screens/music-mini.js', 'js/screens/music.js',
    'js/screens/onboarding-skatistas.js', 'js/screens/skatistas.js', 'js/screens/trick-detail.js',
    'js/screens/tricks.js',
    'js/vendor/jsqr.js', 'js/vendor/qrcode-generator.js',
    'data/bots.json', 'data/cola.json', 'data/dicas.json', 'data/game-tricks.json',
    'data/historic-tricks.json', 'data/lines.json', 'data/tricks.json',
    'assets/stickers/home-1.webp', 'assets/stickers/home-2.webp', 'assets/stickers/home-3.webp',
    'assets/stickers/home-4.webp',
    'assets/textures/paper-bg.webp', 'assets/textures/music-bg.webp',
    'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
    'assets/icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
    // no-cache revalida com o servidor: o que não mudou volta como 304
    e.waitUntil(caches.open(CACHE).then((cache) =>
        cache.addAll(SHELL.map((url) => new Request(url, { cache: 'no-cache' })))
    ));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys
                .filter((k) => k.startsWith('shun-') && k !== CACHE && k !== FONTS)
                .map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', (e) => {
    if (e.data === 'skip-waiting') self.skipWaiting();
});

async function fontResponse(request) {
    const cache = await caches.open(FONTS);
    const hit = await cache.match(request.url);
    if (hit) return hit;
    const res = await fetch(request);
    if (res.ok) cache.put(request.url, res.clone());
    return res;
}

self.addEventListener('fetch', (e) => {
    const { request } = e;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        e.respondWith(fontResponse(request));
        return;
    }
    if (url.origin !== self.location.origin) return;
    if (request.headers.has('range')) return;

    const root = new URL('./', self.location).pathname;
    const isApp = request.mode === 'navigate' &&
        (url.pathname === root || url.pathname === `${root}index.html`);

    e.respondWith(
        caches.open(CACHE)
            .then((cache) => cache.match(isApp ? './' : request))
            .then((hit) => hit || fetch(request))
    );
});
