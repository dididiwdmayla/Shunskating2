import { expect, test } from '@playwright/test';
import { ANTIGOS, memoria, preenche } from '../apoio/dados';
import { serve, versaoAntiga } from '../apoio/servidor';
import type { Page } from '@playwright/test';

const novo = 'dist';
const controlado = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => Boolean(navigator.serviceWorker.controller)));
const caixas = (page: Page) => page.evaluate(() => caches.keys());
const ehNovo = (page: Page) => expect(page.getByRole('heading', { name: 'Parede' })).toBeVisible();

/** Abre o app antigo, com dados, e espera o service worker dele assumir. */
async function comOAntigo(page: Page, url: string) {
  await preenche(page, ANTIGOS);
  await page.goto(url);
  await expect.poll(() => controlado(page), { timeout: 20_000 }).toBe(true);
  expect(await caixas(page)).toContain('shun-lote1-1');
  await page.reload();
  expect(await page.evaluate(() => navigator.serviceWorker.controller!.scriptURL)).toBe(`${url}/sw.js`);
  return memoria(page);
}

test('do antigo para o novo, tocando no aviso', async ({ page }) => {
  const s = await serve(versaoAntiga());
  const antes = await comOAntigo(page, s.url);
  s.troca(novo);
  await page.reload();
  const aviso = page.getByRole('button', { name: /Nova versão, toque para atualizar/ });
  await expect(aviso).toBeVisible({ timeout: 20_000 });
  await aviso.click();
  await ehNovo(page);
  await expect.poll(() => caixas(page)).not.toContain('shun-lote1-1');
  expect(await memoria(page)).toMatchObject(antes);
  await expect(page.getByRole('link', { name: /^Tre Flip/ })).toContainText('consistente');
  await s.para();
  await page.reload();
  await ehNovo(page);
});

test('do antigo para o novo, só fechando e abrindo', async ({ page, context }) => {
  const s = await serve(versaoAntiga());
  const antes = await comOAntigo(page, s.url);
  s.troca(novo);
  await page.reload();
  await expect(page.getByRole('button', { name: /Nova versão/ })).toBeVisible({ timeout: 20_000 });
  await page.close();
  const outra = await context.newPage();
  // com todas as abas do antigo fechadas, o novo assume sozinho
  await expect
    .poll(async () => {
      await outra.goto('about:blank');
      await outra.goto(s.url);
      return outra.getByRole('heading', { name: 'Parede' }).isVisible();
    }, { timeout: 20_000 })
    .toBe(true);
  await expect.poll(() => caixas(outra)).not.toContain('shun-lote1-1');
  expect(await memoria(outra)).toMatchObject(antes);
  await s.para();
});

test('link do app antigo aberto na troca cai na tela certa', async ({ page }) => {
  const s = await serve(versaoAntiga());
  await comOAntigo(page, s.url);
  await page.goto(`${s.url}/#/trickDetail?id=kickflip`);
  s.troca(novo);
  await page.reload();
  await page.getByRole('button', { name: /Nova versão/ }).click({ timeout: 20_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Kickflip' })).toBeVisible();
  await expect(page.locator('.capa-nivel')).toContainText('landei limpo');
  await s.para();
});

test('sem internet: abre, mostra a arte já vista, o antigo e o 3D já visitados', async ({ page }) => {
  const s = await serve(novo);
  await preenche(page, { ...ANTIGOS, 'shun_v3.pessoa': { base: 'regular', viuAbertura: true } });
  await page.goto(s.url);
  await expect.poll(() => controlado(page)).toBe(true);
  await page.reload();
  const arte = page.locator('.ganchos li').nth(1).locator('.shape-corpo img').first();
  await expect(arte).toBeVisible();
  // visita uma manobra, com o 3D, e o antigo
  await page.goto(`${s.url}/#/manobra?id=kickflip`);
  await page.locator('.ver').evaluate((e) => e.scrollIntoView());
  await expect.poll(() => s.pedidos.some((p) => p.endsWith('skatista.glb')), { timeout: 20_000 }).toBe(true);
  await page.goto(`${s.url}/antigo/#/game`);
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('shun-visto')).keys()).filter((r) => r.url.includes('/antigo/')).length), { timeout: 20_000 }).toBeGreaterThanOrEqual(70);
  await s.para();

  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(`${s.url}/`);
  await ehNovo(page);
  await expect(arte).toBeVisible();
  await page.goto(`${s.url}/#/manobra?id=kickflip`);
  await page.locator('.ver').evaluate((e) => e.scrollIntoView());
  await expect(page.locator('.palco-3d[data-pronto]')).toBeVisible({ timeout: 20_000 });
  for (const [hash, titulo] of [['#/dicas', 'Dicas'], ['#/voce', 'Você']]) {
    await page.goto(`${s.url}/${hash}`);
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
  }
  await page.goto(`${s.url}/antigo/#/metas`);
  await expect(page.getByRole('link', { name: 'Voltar para o app novo' })).toBeVisible();
  await expect(page.locator('body')).toContainText(/metas/i);
  expect(erros).toEqual([]);
});

test('tinta que nunca apareceu: sem internet, a madeira leva o nome', async ({ page }) => {
  const s = await serve(novo);
  await preenche(page, { 'shun_v3.pessoa': { base: 'regular', viuAbertura: true } });
  await page.goto(s.url);
  await expect.poll(() => controlado(page)).toBe(true);
  await s.para();
  await page.evaluate(() => localStorage.setItem('shun_v2.progress', JSON.stringify({ ollie: { regular: 2 } })));
  await page.reload();
  await expect(page.locator('.shape-nome').first()).toHaveText('Ollie');
});
