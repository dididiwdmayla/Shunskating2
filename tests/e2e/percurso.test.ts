import { expect, test } from '@playwright/test';
import { ANTIGOS, memoria, preenche } from '../apoio/dados';

test('primeira vez: escolhe a base, vai à manobra, sobe de nível e o nível fica', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Goofy/ }).click();
  await expect(page.getByRole('heading', { name: 'Parede' })).toBeVisible();
  await expect(page.locator('.ganchos li')).toHaveCount(26);
  await page.getByRole('link', { name: /^Kickflip/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Kickflip' })).toBeVisible();
  await expect(page.locator('.capa-nivel')).toContainText('não tentei');
  // a ação principal cabe na primeira tela
  await expect(page.getByRole('button', { name: 'Subir de nível' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Subir de nível' }).click();
  await expect(page.locator('.capa-nivel')).toContainText('tentei');
  await expect(page.locator('.shape-rodo')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.capa-nivel')).toContainText('tentei');
  expect(await memoria(page)).toMatchObject({ 'shun_v2.progress': { kickflip: { regular: 1 } }, 'shun_v3.pessoa': { base: 'goofy', viuAbertura: true } });
  await page.getByRole('link', { name: 'Voltar para a parede' }).click();
  await expect(page.getByRole('link', { name: /^Kickflip/ })).toContainText('tentei');
});

test('descer de nível pede um toque a mais', async ({ page }) => {
  await preenche(page, ANTIGOS);
  await page.goto('/#/manobra?id=kickflip');
  await page.getByRole('button', { name: 'Corrigir o nível' }).click();
  await page.getByRole('button', { name: /Descer para/ }).click();
  await expect(page.locator('.capa-nivel')).toContainText('caí mas landei');
});

test('quem já usava vê tudo no lugar, e o antigo vê o que mudou no novo', async ({ page }) => {
  await preenche(page, ANTIGOS);
  await page.goto('/antigo/');
  await page.evaluate(
    () =>
      new Promise<void>((ok, falhou) => {
        const r = indexedDB.open('shunskating_v2_media', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('videos', { keyPath: 'id' });
        r.onerror = () => falhou(r.error);
        r.onsuccess = () => {
          const t = r.result.transaction('videos', 'readwrite');
          t.objectStore('videos').put({ id: 'vid_1', blob: new Blob(['x'], { type: 'video/webm' }) });
          t.oncomplete = () => (r.result.close(), ok());
        };
      }),
  );
  const antes = await memoria(page);
  await page.goto('/');
  // sem abertura: só o cartão da base
  await expect(page.getByText('Qual pé vai na frente?')).toBeVisible();
  await expect(page.locator('.ganchos li').first()).toContainText('Manual');
  await page.getByRole('button', { name: /Regular/ }).click();
  await expect(page.getByText('Qual pé vai na frente?')).toBeHidden();

  await page.goto('/#/trickDetail?id=noseslide');
  // abre no lado em que a pessoa está mais longe
  await expect(page.locator('.capa').getByRole('button', { name: 'BS' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.capa-nivel')).toContainText('caí mas landei');
  await page.getByText('Minhas notas').click();
  await expect(page.getByRole('textbox', { name: 'Minhas notas' })).toHaveValue('queixo no ombro');
  await page.getByText('Links', { exact: true }).click();
  await expect(page.getByRole('link', { name: /Aula boa/ })).toBeVisible();
  await page.getByText('Meus vídeos').click();
  await expect(page.locator('.meu-video video')).toHaveAttribute('src', /^blob:/);
  // cada combinação de base e lado tem o próprio nível
  await page.locator('.capa').getByRole('button', { name: 'FS' }).click();
  await page.getByRole('button', { name: 'Base: Regular' }).click();
  await page.getByRole('button', { name: 'Switch' }).click();
  await expect(page.locator('.capa-nivel')).toContainText('tentei');
  await page.getByRole('button', { name: 'Subir de nível' }).click();
  await expect(page.locator('.capa-nivel')).toContainText('caí mas landei');

  const depois = await memoria(page);
  expect(depois).toMatchObject({ ...antes, 'shun_v2.progress': { ...ANTIGOS['shun_v2.progress'], noseslide: { 'regular|bs': 2, 'switch|fs': 2 } } });

  // ida e volta: o antigo mostra o nível novo, e o que ele muda aparece aqui
  await page.goto('/antigo/#/trickDetail?id=manual');
  await expect(page.getByRole('link', { name: 'Voltar para o app novo' })).toBeVisible();
  await expect(page.locator('.detail-title')).toContainText('Manual');
  await page.evaluate(async () => {
    const s = await import('/antigo/js/storage.js' as string);
    if (s.getProgress('noseslide', 'switch', 'fs') !== 2) throw new Error('o antigo não viu o nível novo');
    s.setProgress('manual', 'regular', 4);
  });
  await page.getByRole('link', { name: 'Voltar para o app novo' }).click();
  await expect(page.getByRole('link', { name: /^Manual/ })).toContainText('consistente');
});

test('as telas que continuam no antigo abrem por lá', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await preenche(page, ANTIGOS);
  for (const t of ['game', 'metas', 'skatistas', 'music']) {
    await page.goto('about:blank');
    await page.goto(`/#/${t}`);
    await page.waitForURL(`**/antigo/#/${t}`);
    await expect(page.locator('#app, main').first()).not.toBeEmpty();
  }
  expect(erros).toEqual([]);
});

test('backup: baixa, restaura e recusa arquivo errado', async ({ page }) => {
  await preenche(page, { ...ANTIGOS, 'shun_v3.pessoa': { base: 'goofy' } });
  await page.goto('/#/voce');
  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar' }).click()]);
  const caminho = await arquivo.path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const campo = page.locator('input[type=file]');
  await campo.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText(/não é um backup/)).toBeVisible();
  await campo.setInputFiles(caminho);
  await page.getByRole('button', { name: 'Trocar' }).click();
  await expect(page.getByText('Dados restaurados.')).toBeVisible();
  const dados = await memoria(page);
  expect(dados['shun_v2.progress']).toEqual(ANTIGOS['shun_v2.progress']);
  expect(dados['shun_v3.pessoa']).toEqual({ base: 'goofy' });
});

test('meus vídeos: guarda, muda a velocidade, anda quadro a quadro e apaga com certeza', async ({ page }) => {
  await preenche(page, ANTIGOS);
  await page.goto('/#/manobra?id=ollie');
  const bytes = await page.evaluate(async () => {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, pedacos: Blob[] = [];
    const g = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' });
    g.ondataavailable = (e) => pedacos.push(e.data);
    g.start();
    for (let i = 0; i < 20; i++) {
      x.fillRect(i * 9, 20, 9, 60);
      await new Promise((ok) => setTimeout(ok, 40));
    }
    await new Promise((ok) => ((g.onstop = ok), g.stop()));
    return [...new Uint8Array(await new Blob(pedacos).arrayBuffer())];
  });
  await page.getByText('Meus vídeos').click();
  await expect(page.getByText('Nenhum vídeo ainda')).toBeVisible();
  await page.locator('input[type=file]').last().setInputFiles({ name: 'eu.webm', mimeType: 'video/webm', buffer: Buffer.from(bytes) });
  const video = page.locator('.meu-video video');
  await expect(video).toBeVisible();
  await page.locator('.meu-video').getByRole('button', { name: '0,25×' }).click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(0.25);
  const antes = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
  await page.getByRole('button', { name: 'Próximo quadro' }).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(antes);
  await page.getByRole('button', { name: 'Apagar este vídeo' }).click();
  await page.getByRole('button', { name: 'Apagar de vez' }).click();
  await expect(page.getByText('Nenhum vídeo ainda')).toBeVisible();
  expect((await memoria(page))['shun_v2.videosMeta']).toEqual(ANTIGOS['shun_v2.videosMeta']);
});

test('memória estragada não derruba o app, e ele avisa', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('shun_v2.progress', '{"ollie":');
    localStorage.setItem('shun_v2.favorites', '["ollie"]');
  });
  await page.goto('/');
  await expect(page.locator('.ganchos li')).toHaveCount(26);
  await expect(page.getByText(/Uma parte dos seus dados não abriu/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('shun_v2.progress'))).toBe('{"ollie":');
});
