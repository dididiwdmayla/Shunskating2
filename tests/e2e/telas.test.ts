import { expect, test } from '@playwright/test';
import { ANTIGOS, preenche } from '../apoio/dados';

const TELAS = ['#/parede', '#/manobra?id=ollie-nose-manual', '#/manobra?id=noseslide', '#/manobra?id=heelflip', '#/manobra?id=noseblunt', '#/dicas', '#/voce'];
const PESSOA = { 'shun_v3.pessoa': { base: 'regular', viuAbertura: true } };

for (const largura of [360, 390, 768, 1280])
  test(`nada rola para o lado em ${largura}`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await preenche(page, { ...ANTIGOS, ...PESSOA });
    for (const t of TELAS) {
      await page.goto(`/${t}`);
      await expect(page.locator('h1')).toBeVisible();
      // abre tudo o que está recolhido
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      await page.evaluate(() => document.querySelector('.ver')?.scrollIntoView());
      await page.waitForTimeout(700);
      const sobra = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const fora = [...document.querySelectorAll('main *')].filter((e) => !e.closest('.rola, table, .so-leitor, svg') && e.getBoundingClientRect().right > w + 1);
        return { rola: document.documentElement.scrollWidth - w, fora: fora.slice(0, 3).map((e) => `${e.tagName}.${e.className}`) };
      });
      expect(sobra, t).toEqual({ rola: 0, fora: [] });
    }
  });

test('a abertura cabe de 360 a 1280', async ({ page }) => {
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const nome of [/Regular/, /Goofy/]) await expect(page.getByRole('button', { name: nome })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

for (const tema of ['dia', 'noite'])
  test(`texto legível e alvo de toque grande, de ${tema}`, async ({ page }) => {
    await preenche(page, { ...ANTIGOS, ...PESSOA, 'shun_v3.tema': tema });
    for (const t of TELAS) {
      await page.goto(`/${t}`);
      await expect(page.locator('h1')).toBeVisible();
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      await page.evaluate(() => document.querySelector('.ver')?.scrollIntoView());
      await page.waitForTimeout(700);
      const falhas = await page.evaluate(() => {
        const cor = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
        const luz = (c: number[]) => c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const fundo = (e: Element | null): number[] => {
          for (; e; e = e.parentElement) {
            const c = cor(getComputedStyle(e).backgroundColor);
            if (c.length === 3 || c[3] > 0.99) return c;
          }
          return [255, 255, 255];
        };
        const saida = new Set<string>(), anda = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (anda.nextNode()) {
          const no = anda.currentNode, e = no.parentElement!;
          if (!no.textContent!.trim() || e.closest('.so-leitor, svg, [hidden], script, style, .shape') || !e.checkVisibility()) continue;
          const s = getComputedStyle(e), a = luz(cor(s.color)), b = luz(fundo(e)), razao = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const quem = `"${no.textContent!.trim().slice(0, 24)}" (${e.className || e.tagName})`;
          if (razao < 4.5) saida.add(`contraste ${razao.toFixed(2)}: ${quem}`);
          if (parseFloat(s.fontSize) < 13) saida.add(`letra ${s.fontSize}: ${quem}`);
        }
        for (const e of document.querySelectorAll('button, main a, nav a, summary, input:not([type=file]), textarea')) {
          if (!e.checkVisibility() || e.closest('.leitura')) continue;
          const r = e.getBoundingClientRect();
          if (r.height < 43.9 || r.width < 43.9) saida.add(`alvo ${Math.round(r.width)}x${Math.round(r.height)}: ${e.textContent!.slice(0, 20)}`);
        }
        return [...saida];
      });
      expect(falhas, t).toEqual([]);
    }
  });
