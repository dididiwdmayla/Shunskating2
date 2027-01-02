import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      manifest: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,json,svg,png,webp,woff2,glb}'],
        globIgnores: ['sw.js', 'antigo/assets/videos/**', 'arte/shapes/shapes.json'],
        // arquivo em pedacos/ já tem a versão no nome
        dontCacheBustURLsMatching: /^pedacos\//,
      },
    }),
  ],
  build: {
    target: 'es2022',
    assetsDir: 'pedacos',
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
  },
  test: { include: ['tests/*.test.ts'] },
});
