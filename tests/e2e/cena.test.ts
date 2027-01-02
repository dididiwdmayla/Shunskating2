import { expect, test, type Page } from '@playwright/test';
import { preenche } from '../apoio/dados';

const abre = async (page: Page, id: string) => {
  await page.goto(`/#/manobra?id=${id}`);
  await desce(page);
  await expect(page.locator('.palco-3d[data-pronto]')).toBeVisible({ timeout: 20_000 });
  await page.locator('.palco').scrollIntoViewIfNeeded();
};
/** Rola até a seção, como quem chega nela. */
const desce = async (page: Page) => {
  await expect(page.locator('.ver')).toBeVisible();
  await page.locator('.ver').evaluate((e) => e.scrollIntoView());
};
const etapa = (page: Page) => page.locator('.palco-3d').getAttribute('data-etapa');

test.beforeEach(({ page }) => preenche(page, { 'shun_v3.pessoa': { base: 'regular', viuAbertura: true } }));

test('nada do 3D vem antes da pessoa chegar na seção, e o modelo vem depois da cena', async ({ page }) => {
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(new URL(r.url()).pathname));
  await page.goto('/#/manobra?id=kickflip');
  await expect(page.getByRole('button', { name: 'Subir de nível' })).toBeVisible();
  await page.waitForTimeout(500);
  expect(pedidos.filter((p) => /cena-|Em3D-|\.glb/.test(p))).toEqual([]);
  await desce(page);
  await expect.poll(() => pedidos.some((p) => p.endsWith('.glb')), { timeout: 20_000 }).toBe(true);
  expect(pedidos.findIndex((p) => /cena-/.test(p))).toBeLessThan(pedidos.findIndex((p) => p.endsWith('.glb')));
});

test('toque passa skate, pernas e corpo; arrastar não troca; a escolha vale na próxima manobra', async ({ page }) => {
  await abre(page, 'kickflip');
  const palco = page.locator('.palco-3d'), marcada = page.locator('.palco-etapas [aria-pressed=true]');
  expect(await etapa(page)).toBe('1');
  await expect(page.locator('.palco-legenda')).toHaveCount(0);
  await palco.click();
  await expect(marcada).toHaveText('Pernas');
  await expect(page.locator('.palco-legenda')).toContainText('Pé da frente');
  const caixa = (await palco.boundingBox())!, x = caixa.x + 200, y = caixa.y + 150;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 4 });
  await page.mouse.up();
  expect(await etapa(page)).toBe('2');
  // segurar parado também não é toque
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(450);
  await page.mouse.up();
  expect(await etapa(page)).toBe('2');
  await palco.click();
  await expect(marcada).toHaveText('Corpo');
  await page.goto('/#/manobra?id=heelflip');
  await expect(page.getByRole('heading', { level: 1, name: 'Heelflip' })).toBeVisible();
  await desce(page);
  await expect(marcada).toHaveText('Corpo', { timeout: 20_000 });
  await page.locator('.palco-3d').click();
  await expect(marcada).toHaveText('Skate');
  const alturas = await page.locator('.palco-etapas button').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().height));
  expect(Math.min(...alturas)).toBeGreaterThanOrEqual(44);
});

test('o erro abre com o corpo; Pés e Cima, com as pernas; os ombros, só com o corpo', async ({ page }) => {
  await abre(page, 'noseslide');
  const formas = page.locator('.ver-formas button');
  await expect(formas).toHaveText(['Entrada paralela', 'Entrada angulada', 'Erro: quadril pro lado do chão']);
  for (const nome of ['Cima', 'Pés']) {
    await page.locator('.palco-etapas').getByRole('button', { name: 'Skate' }).click();
    await page.locator('.ver-angulos').getByRole('button', { name: nome }).click();
    expect(await etapa(page)).toBe('2');
  }
  await page.locator('.ver-angulos').getByRole('button', { name: 'Cima' }).click();
  await expect(page.locator('.ombros')).toHaveCount(0);
  await formas.last().click();
  expect(await etapa(page)).toBe('3');
  await expect(page.locator('.ombros')).toBeVisible();
});

test('instantes, barra, FS e BS: a cena e a página andam juntas', async ({ page }) => {
  await abre(page, 'noseslide');
  await page.locator('.ver-instantes').getByRole('button', { name: 'Desliza' }).click();
  await expect(page.locator('.palco-instante')).toHaveText('Desliza');
  await expect(page.getByRole('button', { name: 'Rodar' })).toBeVisible();
  await page.getByRole('slider').fill('10');
  await expect(page.locator('.palco-instante')).toHaveText('Chega');
  await page.locator('.ver .lados').getByRole('button', { name: 'BS' }).click();
  await expect(page.locator('.capa .lados').getByRole('button', { name: 'BS' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#ver-titulo')).toHaveText('BS Noseslide');
});

test('com movimento reduzido, abre parado no instante principal e anda pela barra', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abre(page, 'tre-flip');
  await expect(page.locator('.palco-instante')).toHaveText('Chute');
  await expect(page.getByRole('button', { name: 'Rodar' })).toBeVisible();
  const antes = await page.getByRole('slider').inputValue();
  await page.waitForTimeout(400);
  expect(await page.getByRole('slider').inputValue()).toBe(antes);
  await page.getByRole('slider').fill('900');
  await expect(page.locator('.palco-instante')).toHaveText('Sai andando');
});

test('sem WebGL, ficam a imagem parada e os instantes em texto', async ({ page }) => {
  await page.addInitScript(() => {
    const de = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...r: unknown[]) {
      return /webgl/.test(tipo) ? null : (de as (...a: unknown[]) => unknown).call(this, tipo, ...r);
    } as typeof de;
  });
  await page.goto('/#/manobra?id=kickflip');
  await desce(page);
  await expect(page.getByText('Este aparelho não abriu o 3D')).toBeVisible();
  await expect(page.locator('.ver-lista li')).toHaveCount(8);
  expect(await page.locator('.palco img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test('a medida dos pés não passa de 43', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('http://localhost:4174/tests/apoio/medida.html');
  await page.waitForFunction('window.mede', null, { timeout: 60_000 });
  const r = await page.evaluate<{ total: number; quadros: number; onde: Record<string, number> }>('mede()');
  console.log(`pés: ${r.total} em ${r.quadros} quadros`, r.onde);
  expect(r.quadros).toBe(7550);
  expect(r.total).toBeLessThanOrEqual(43);
});
