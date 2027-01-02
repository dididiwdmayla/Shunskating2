import type { Page } from '@playwright/test';

/** Um aparelho de quem já usava o app antigo. */
export const ANTIGOS = {
  'shun_v2.progress': { kickflip: { regular: 3, fakie: 1 }, noseslide: { 'regular|bs': 2, 'switch|fs': 1 }, ollie: { regular: 5 }, 'tre-flip': { regular: 4 } },
  'shun_v2.notes': { noseslide: { 'regular|bs': 'queixo no ombro' } },
  'shun_v2.favorites': ['manual'],
  'shun_v2.links': { 'noseslide|regular|bs': [{ id: 'l1', url: 'https://exemplo.com/aula', title: 'Aula boa', addedAt: '2026-11-02T10:00:00.000Z' }] },
  'shun_v2.highlights': { manual: { regular: [{ start: 0, end: 4, color: 'yellow', text: 'Peso' }] } },
  'shun_v2.videosMeta': {
    'noseslide|regular|bs': [{ id: 'vid_1', trickId: 'noseslide', stance: 'regular', side: 'bs', sizeBytes: 2048, mimeType: 'video/webm', durationSec: 3, addedAt: '2026-11-02T10:00:00.000Z' }],
  },
};

/** Preenche a memória do navegador uma vez, antes da página abrir. */
export const preenche = (page: Page, dados: Record<string, unknown>) =>
  page.addInitScript((d) => {
    if (location.protocol === 'about:' || sessionStorage.getItem('pronto')) return;
    sessionStorage.setItem('pronto', '1');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, JSON.stringify(v));
  }, dados);

export const memoria = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('shun_')).map((k) => [k, JSON.parse(localStorage[k])])));
