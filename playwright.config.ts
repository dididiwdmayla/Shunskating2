import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// onde o navegador já vem instalado com outro número, usa o que está lá
const pronto = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    locale: 'pt-BR',
    launchOptions: {
      executablePath: existsSync(pronto) ? pronto : undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: [
    { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', timeout: 90_000, reuseExistingServer: !process.env.CI },
    { command: 'npx vite --port 4174 --strictPort', url: 'http://localhost:4174/tests/apoio/medida.html', reuseExistingServer: !process.env.CI },
  ],
});
