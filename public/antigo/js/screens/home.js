/**
 * screens/home.js
 * Tela inicial — capa do zine.
 */

import { el, pick, fetchJson, prefersReducedMotion } from '../utils.js';
import { navigate } from '../navigation.js';
import { getFavorites, get, STORAGE_KEYS } from '../storage.js';
import * as daily from '../daily-suggestion.js';
import { countStarted } from '../stats.js';
import { loadCola, allPhrases } from '../cola.js';

function getStats() {
    return {
        tricks:    countStarted(get(STORAGE_KEYS.progress, {})),
        favorites: getFavorites().length
    };
}

function formatEdition() {
    const d = new Date();
    const months = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
    // número da edição: dias desde 1/jan/2026 (origem arbitrária do projeto)
    const origin = new Date(2026, 0, 1);
    const diff = Math.floor((d - origin) / 86400000);
    const edition = String(Math.max(1, diff + 1)).padStart(3, '0');
    const date = `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    return { edition, date };
}

function render(container) {
    const stats = getStats();
    const { edition, date } = formatEdition();

    const screen = el('div', { className: 'screen-home paper-crumpled' });

    /* --- SLOTS DE ADESIVO (4 posições: TL, TR, BL, BR) ---
     * Ficam vazios com placeholder 瞬 discreto até você
     * colocar imagens em assets/stickers/home-{1-4}.*
     * Tap no adesivo faz ele "cair" (fita se despega, rotação).
     * Tap de novo devolve pra posição. */
    ['tl', 'tr', 'bl', 'br'].forEach((pos, i) => {
        const slot = el('div', {
            className: `sticker-slot sticker-slot-${pos}`,
            dataset: { slotIndex: String(i + 1), pos: pos },
            role: 'button',
            tabindex: '0',
            'aria-label': `Adesivo ${i + 1}`,
            onClick: () => toggleStickerFall(slot, pos),
            onKeyDown: (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleStickerFall(slot, pos);
                }
            }
        });
        // carrega o adesivo, se existir
        loadSticker(slot, `assets/stickers/home-${i + 1}`);
        screen.appendChild(slot);
    });

    /* --- AJUSTES --- */
    const gear = el('button', {
        className: 'home-settings-btn',
        type: 'button',
        'aria-label': 'Ajustes',
        onClick: () => navigate('ajustes')
    });
    gear.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>
        </svg>`;
    screen.appendChild(gear);

    /* --- MASTHEAD --- */
    const masthead = el('header', { className: 'masthead' },
        el('div', { className: 'masthead-meta' },
            el('span', {}, `ED. Nº ${edition}`),
            el('span', {}, `${date} · SARANDI PR`)
        ),
        el('h1', {
            className: 'masthead-logo xerox-tremor',
            onClick: handleLogoClick,
            tabindex: '0',
            role: 'button',
            'aria-label': 'SHUNSKATING'
        }, 'SHUNSKATING'),
        el('div', { className: 'masthead-sub' },
            el('span', { className: 'kanji' }, '瞬'),
            el('span', {}, '· DIÁRIO DE MANOBRAS ·')
        )
    );
    screen.appendChild(masthead);

    /* --- GRID DE SEÇÕES --- */
    const cards = [
        {
            title:   'Catálogo',
            stat:    `${stats.tricks} EM PROGRESSO`,
            action:  () => navigate('tricks')
        },
        {
            title:   'Game',
            stat:    'S.K.A.T.E.',
            action:  () => navigate('game')
        },
        {
            title:   'Metas',
            stat:    'DIÁRIA · SEMANAL',
            action:  () => navigate('metas')
        },
        {
            title:   'Dicas',
            stat:    'FUNDAMENTOS',
            action:  () => navigate('dicas')
        },
        {
            title:   'Música',
            stat:    'SUA TRILHA',
            action:  () => navigate('music')
        },
        {
            title:   'Skatistas',
            stat:    'CARIMBOS · CREWS',
            action:  () => navigate('skatistas')
        }
    ];

    const grid = el('div', { className: 'home-grid stagger' });
    cards.forEach((c, i) => {
        const card = el('button', {
            className: 'home-card',
            style: { '--i': i },
            onClick: () => crushAndExecute(card, c.action),
            'aria-label': c.title
        },
            el('div', {},
                el('div', { className: 'home-card-title' }, c.title.toUpperCase()),
                el('div', { className: 'home-card-stat' }, c.stat)
            ),
            el('div', { className: 'home-card-arrow' }, 'ABRIR →')
        );
        grid.appendChild(card);
    });
    screen.appendChild(grid);

    /* --- MANDA HOJE — sugestão diária --- */
    const dailyBox = el('div', { className: 'home-daily', id: 'home-daily' });
    screen.appendChild(dailyBox);
    const tricksPromise = fetchJson('data/tricks.json');
    renderDailySuggestion(dailyBox, tricksPromise);

    /* --- UMA FRASE DA COLA, SORTEADA --- */
    const quoteBox = el('div', { className: 'home-quote' });
    screen.appendChild(quoteBox);
    renderColaPhrase(quoteBox, tricksPromise);

    container.appendChild(screen);
}

let logoClickCount = 0;
let logoClickTimer = null;

function handleLogoClick() {
    logoClickCount++;
    clearTimeout(logoClickTimer);
    logoClickTimer = setTimeout(() => { logoClickCount = 0; }, 2000);

    if (logoClickCount >= 3) {
        logoClickCount = 0;
        triggerEasterEgg();
    }
}

async function triggerEasterEgg() {
    const storage = await import('../storage.js');
    const before = storage.getUnlockedBots();
    const newOnes = ['guh', 'peh', 'feh'].filter(id => !before.includes(id));
    if (newOnes.length > 0) {
        storage.unlockBots(newOnes);
        showUnlockToast('Wihh, guhh, fehh, pehh. ❤️', 'novos adversários liberados');
    } else {
        // já desbloqueou: só mostra a mensagem afetiva
        showUnlockToast('Wihh, guhh, fehh, pehh. ❤️', null);
    }
}

function showUnlockToast(line1, line2) {
    const t = el('div', { className: 'toast toast-easter-egg' });
    t.appendChild(el('div', {}, line1));
    if (line2) {
        t.appendChild(el('div', { className: 'toast-easter-egg-sub' }, line2));
    }
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
}

/* Animação "amassar" ao clicar num card da home.
 * 1. Adiciona classe is-crushing (CSS faz o card "amassar" — escala,
 *    rotacionar, distorcer, e ir murchando).
 * 2. Depois de ~600ms, executa a action (navegar/toast).
 * Protege contra duplo-clique. */
let isCrushing = false;
function crushAndExecute(cardEl, action) {
    if (isCrushing) return;
    isCrushing = true;

    // respeita reduced-motion: executa imediato sem animação
    const reduced = prefersReducedMotion();
    if (reduced) {
        action();
        isCrushing = false;
        return;
    }

    cardEl.classList.add('is-crushing');
    setTimeout(() => {
        cardEl.classList.remove('is-crushing');
        isCrushing = false;
        action();
    }, 500);
}

/* Carrega o adesivo de assets/stickers/. Sem arquivo, fica o placeholder 瞬
 * (via CSS :empty). */
function loadSticker(slotEl, basePath) {
    const img = document.createElement('img');
    img.alt = '';
    img.onload = () => slotEl.appendChild(img);
    img.src = `${basePath}.webp`;
}

/* Ao clicar no adesivo, ele "cai":
 * - a fita de cima despega (animação separada)
 * - o adesivo rotaciona bruscamente pra lado aleatório
 * - desliza pra baixo alguns pixels
 * Clique novo devolve pra posição. */
function toggleStickerFall(slotEl, pos) {
    const isFallen = slotEl.classList.contains('is-fallen');
    if (isFallen) {
        // volta — restaura posição
        slotEl.classList.remove('is-fallen');
        slotEl.classList.add('is-restoring');
        setTimeout(() => slotEl.classList.remove('is-restoring'), 500);
    } else {
        // cai — direção depende da posição original
        const fallDir = pos.includes('l') ? 'left' : 'right';
        slotEl.dataset.fallDir = fallDir;
        slotEl.classList.add('is-falling');
        // depois da animação, marca como caído (estado final)
        setTimeout(() => {
            slotEl.classList.remove('is-falling');
            slotEl.classList.add('is-fallen');
        }, 700);
    }
}

/* catálogo buscado uma vez só por abertura da capa */
async function renderColaPhrase(box, tricksPromise) {
    const [cola, tricksData] = await Promise.all([
        loadCola(),
        tricksPromise.catch(() => ({ tricks: [] }))
    ]);
    const phrases = allPhrases(cola, tricksData.tricks);
    if (!phrases.length) { box.remove(); return; }
    const phrase = pick(phrases);
    box.append(phrase.text, el('span', { className: 'home-quote-author' }, `Cola · ${phrase.from}`));
}

/* =========================================================
   MANDA HOJE — sugestão diária na home
   ========================================================= */

async function renderDailySuggestion(container, tricksPromise) {
    let tricksData;
    try {
        tricksData = await tricksPromise;
    } catch (e) {
        return;
    }

    const sugg = daily.getOrGenerateDaily(tricksData);
    container.innerHTML = '';

    if (!sugg.trickIds || sugg.trickIds.length === 0) {
        return;
    }

    const wrap = el('div', { className: 'home-daily-card' });
    wrap.appendChild(el('h2', { className: 'home-daily-title' }, 'MANDA HOJE'));
    wrap.appendChild(el('p', { className: 'home-daily-sub' }, 'sugestão pra quebrar a estagnação'));

    const tricks = sugg.trickIds.map(id => tricksData.tricks.find(t => t.id === id)).filter(Boolean);
    const list = el('div', { className: 'home-daily-tricks' });
    tricks.forEach(t => {
        const tried = daily.attemptedToday(t.id);
        const card = el('div', { className: `home-daily-trick${tried ? ' is-attempted' : ''}` });
        card.appendChild(el('div', { className: 'home-daily-trick-name' }, t.name));
        if (t.difficulty) {
            card.appendChild(el('div', { className: 'home-daily-trick-diff' }, 'dificuldade ' + t.difficulty));
        }
        const acts = el('div', { className: 'home-daily-actions' });
        acts.appendChild(el('button', {
            className: 'home-daily-btn home-daily-open', type: 'button',
            onClick: () => navigate('trickDetail', { id: t.id })
        }, 'ABRIR'));
        if (tried) {
            acts.appendChild(el('span', { className: 'home-daily-tried' }, '✓ tentei hoje'));
        } else {
            acts.appendChild(el('button', {
                className: 'home-daily-btn home-daily-tried-btn', type: 'button',
                onClick: () => {
                    daily.markAttempt(t.id);
                    renderDailySuggestion(container, tricksPromise);
                }
            }, 'TENTEI HOJE'));
        }
        card.appendChild(acts);
        list.appendChild(card);
    });
    wrap.appendChild(list);
    container.appendChild(wrap);
}

export default { render };
