/**
 * screens/trick-detail.js
 * Tela de detalhe de manobra: 4 stances, dicas, progresso, notas, favoritos, highlights.
 */

import { el, debounce, fetchJson, levelLabel } from '../utils.js';
import { navigate } from '../navigation.js';
import {
    getProgress, setProgress,
    getNote, setNote,
    getFavorites, toggleFavorite,
    getHighlights, setHighlights, getAllHighlights
} from '../storage.js';
import { loadCola, colaFor, STANCE_NOTES } from '../cola.js';
import { locate } from '../highlights.js';
import { renderBombButton } from './bomb-ideas.js';
import { renderLinksSection, renderVideosSection } from './media-refs.js';

let tricksData = null;
let colaData = null;
let selectionListener = null;
const STANCES = ['regular', 'switch', 'fakie', 'nollie'];
const HIGHLIGHT_COLORS = [
    { id: 'yellow', css: '#f4e542' },
    { id: 'pink',   css: '#c86b8a' },
    { id: 'red',    css: '#c8201f' }
];

async function loadTricks() {
    if (tricksData) return tricksData;
    tricksData = await fetchJson('data/tricks.json');
    return tricksData;
}

async function render(container, params) {
    const data = await loadTricks();
    colaData = await loadCola();
    const trick = data.tricks.find((t) => t.id === params.id);

    if (!trick) {
        container.appendChild(el('div', { className: 'screen-trick-detail' },
            el('button', { className: 'btn-back', onClick: () => navigate('tricks') }, '← VOLTAR'),
            el('h1', { className: 'detail-title' }, 'NÃO ENCONTRADA'),
            el('p', {}, 'Essa manobra não existe no catálogo.')
        ));
        return;
    }

    const state = {
        trick,
        stance: STANCES[0],
        side: trick.hasSides ? 'fs' : null,
        isFav: getFavorites().includes(trick.id)
    };

    const screen = el('div', { className: 'screen-trick-detail paper-crumpled-soft' });

    /* --- HEADER --- */
    screen.appendChild(el('div', { className: 'detail-header' },
        el('button', {
            className: 'btn-back detail-back',
            onClick: () => navigate('tricks'),
            'aria-label': 'Voltar ao catálogo'
        }, '← VOLTAR'),
        renderTutorialButton(trick),
        renderFavoriteStar(state)
    ));

    /* --- TÍTULO + SUBTÍTULO --- */
    screen.appendChild(el('h1', { className: 'detail-title xerox-tremor' }, trick.name));
    screen.appendChild(el('div', { className: 'detail-subtitle' },
        el('span', {}, getCategoryName(data, trick.category).toUpperCase()),
        el('span', { className: 'sep' }, '//'),
        renderDifficulty(trick.difficulty || 1)
    ));

    /* --- TOGGLE FS/BS (apenas quando hasSides) --- */
    if (trick.hasSides) {
        const sideToggle = el('div', { className: 'side-toggle', role: 'radiogroup', 'aria-label': 'Lado da manobra' });
        ['fs', 'bs'].forEach((s) => {
            const label = s === 'fs' ? 'FRONTSIDE' : 'BACKSIDE';
            sideToggle.appendChild(el('button', {
                className: `side-toggle-btn side-toggle-${s}${s === state.side ? ' is-active' : ''}`,
                role: 'radio',
                'aria-checked': s === state.side ? 'true' : 'false',
                dataset: { side: s },
                onClick: () => switchSide(screen, state, s)
            }, label));
        });
        screen.appendChild(sideToggle);
    }

    /* --- COLA (primeira coisa da tela) --- */
    screen.appendChild(el('div', { id: 'detail-cola-host' }));

    /* --- AÇÕES DA MANOBRA (tabs de stance + botão-bomba) --- */
    const actionsRow = el('div', { className: 'detail-actions-row' });

    /* tabs de stance — escondidas em manobras conectadas com noStanceVariations */
    if (!trick.noStanceVariations) {
        const tabs = el('div', { className: 'stance-tabs', role: 'tablist' });
        STANCES.forEach((s) => {
            tabs.appendChild(el('button', {
                className: `stance-tab${s === state.stance ? ' is-active' : ''}`,
                role: 'tab',
                'aria-selected': s === state.stance ? 'true' : 'false',
                dataset: { stance: s },
                onClick: () => switchStance(screen, state, s)
            }, s.toUpperCase()));
        });
        actionsRow.appendChild(tabs);
    }

    /* botão-bomba de ideias (fica ao lado das tabs, na linha de ações) */
    actionsRow.appendChild(renderBombButton(trick, data));

    screen.appendChild(actionsRow);

    /* --- CONTEÚDO DE DICAS --- */
    const contentHost = el('div', { id: 'detail-content-host' });
    screen.appendChild(contentHost);

    container.appendChild(screen);

    renderStanceContent(screen, state);
}

/* ---------------- RENDER DE CONTEÚDO POR STANCE ---------------- */

function renderStanceContent(screen, state) {
    const host = screen.querySelector('#detail-content-host');
    if (!host) return;
    host.innerHTML = '';

    const { trick, stance, side } = state;

    // qual HTML renderizar:
    // - manobras com hasSides: tipsFS/tipsBS (regular/switch) ou tipsFakie (fakie/nollie)
    // - manobras sem sides: tips (regular/switch) ou tipsFakie (fakie/nollie)
    const useFakie = stance === 'fakie' || stance === 'nollie';
    let tipsHtml = trick.hasSides ? (side === 'bs' ? trick.tipsBS : trick.tipsFS) : trick.tips;
    if (useFakie && trick.tipsFakie) tipsHtml = trick.tipsFakie;

    const cola = colaFor(colaData, trick.id, side);
    const colaHost = screen.querySelector('#detail-cola-host');
    colaHost.innerHTML = '';
    if (cola) {
        colaHost.appendChild(renderCola(cola, stance, side));
    }

    // sintomas e passo a passo da Cola (depois do card)
    if (cola && cola.sintomas) host.appendChild(renderSymptoms(cola.sintomas));
    if (cola && cola.passos) host.appendChild(renderSteps(cola.passos));

    // texto longo: recolhido quando há Cola; sem Cola, abre como antes
    let content = null;
    if (tipsHtml) {
        content = el('article', { className: 'detail-content', html: tipsHtml });
        // envolve cada tabela num wrapper scrollável horizontal
        wrapTablesForScroll(content);
        // capturar seleção de texto pra toolbar de highlight
        enableHighlightSelection(content, state);
    }

    // reaplicar highlights salvos; o que não couber no texto fica listado
    const missing = content ? applyHighlights(content, state) : [];

    if (content) {
        if (cola) {
            host.appendChild(renderReadAll(content));
        } else {
            host.appendChild(content);
        }
    }

    const lost = content ? missing.map((hl) => ({ hl, stance, side })) : allMarks(trick.id);
    if (lost.length) host.appendChild(renderMarkedPassages(lost));

    // progresso
    host.appendChild(renderProgressSection(state));

    // notas
    host.appendChild(renderNotesSection(state));

    // vídeo de referência (manobra acontecendo, se disponível)
    if (trick.videoUrl) {
        host.appendChild(renderReferenceVideo(trick));
    }

    // links (URLs externas úteis para a manobra/stance)
    host.appendChild(renderLinksSection(state));

    // vídeos (gravações próprias via câmera)
    host.appendChild(renderVideosSection(state));
}

/* ---------------- COLA ---------------- */

function renderCola(cola, stance, side) {
    const card = el('section', { className: 'cola-card', 'aria-label': 'Cola' });
    card.appendChild(el('div', { className: 'cola-tag' }, side ? `COLA · ${side.toUpperCase()}` : 'COLA'));
    if (STANCE_NOTES[stance]) {
        card.appendChild(el('p', { className: 'cola-stance-note' }, STANCE_NOTES[stance]));
    }
    card.appendChild(el('p', { className: 'cola-phrase' }, cola.frase));
    [['Erro', cola.erro], ['Conserto', cola.conserto], ['Treino', cola.treino]].forEach(([label, text]) => {
        card.appendChild(el('div', { className: 'cola-item' },
            el('h2', { className: 'cola-label' }, label),
            el('p', {}, text)
        ));
    });
    return card;
}

function renderSymptoms(sintomas) {
    const section = el('section', { className: 'detail-section cola-symptoms' });
    section.appendChild(el('h2', { className: 'detail-section-title' }, 'SE ACONTECER ISTO'));
    const list = el('dl', {});
    sintomas.forEach(([sintoma, saida]) => {
        list.appendChild(el('div', { className: 'cola-symptom' },
            el('dt', {}, sintoma),
            el('dd', {}, saida)
        ));
    });
    section.appendChild(list);
    return section;
}

function renderSteps(passos) {
    const section = el('section', { className: 'detail-section cola-steps' });
    section.appendChild(el('h2', { className: 'detail-section-title' }, 'PASSO A PASSO'));
    section.appendChild(el('ol', {}, passos.map((p) => el('li', {}, p))));
    return section;
}

function renderReadAll(content) {
    content.hidden = true;
    const btn = el('button', {
        className: 'read-all-btn',
        type: 'button',
        'aria-expanded': 'false',
        onClick: () => {
            content.hidden = !content.hidden;
            btn.setAttribute('aria-expanded', String(!content.hidden));
            btn.textContent = content.hidden ? 'LER TUDO' : 'RECOLHER';
        }
    }, 'LER TUDO');
    return el('div', { className: 'read-all' }, btn, content);
}

/** Todos os trechos marcados de uma manobra, em qualquer stance/lado. */
function allMarks(trickId) {
    const out = [];
    for (const [key, list] of Object.entries(getAllHighlights())) {
        const [id, stance, side] = key.split('|');
        if (id !== trickId) continue;
        list.forEach((hl) => { if (hl.text) out.push({ hl, stance, side }); });
    }
    return out;
}

function renderMarkedPassages(items) {
    const section = el('section', { className: 'detail-section marked-passages' });
    section.appendChild(el('h2', { className: 'detail-section-title' }, 'TRECHOS QUE VOCÊ MARCOU'));
    section.appendChild(el('ul', {}, items.map(({ hl, stance, side }) => {
        const color = HIGHLIGHT_COLORS.find((c) => c.id === hl.color) || HIGHLIGHT_COLORS[0];
        return el('li', {},
            el('span', { className: 'marked-text', style: { backgroundColor: color.css } }, hl.text),
            el('small', {}, side ? `${stance} · ${side}` : stance)
        );
    })));
    return section;
}

/** Player de vídeo de referência (manobra real). Tap pra tocar, sem áudio. */
function renderReferenceVideo(trick) {
    const section = el('section', { className: 'detail-section ref-video-section' });
    section.appendChild(el('h2', { className: 'detail-section-title' }, 'VÍDEO DA MANOBRA'));

    const playerWrap = el('div', { className: 'ref-video-wrap' });

    const video = document.createElement('video');
    video.src = trick.videoUrl;
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('disablepictureinpicture', '');
    video.controls = false;
    video.loop = false;
    video.className = 'ref-video';

    const overlay = el('div', { className: 'ref-video-overlay' });
    const playBtn = el('button', {
        className: 'ref-video-play',
        type: 'button',
        'aria-label': 'tocar vídeo'
    });
    playBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <polygon points="6,4 6,20 20,12"/>
        </svg>
    `;
    overlay.appendChild(playBtn);

    let isPlaying = false;
    function togglePlay() {
        if (isPlaying) {
            video.pause();
        } else {
            video.play().catch(e => console.warn('[ref-video] play falhou', e));
        }
    }

    video.addEventListener('play', () => {
        isPlaying = true;
        playerWrap.classList.add('is-playing');
    });
    video.addEventListener('pause', () => {
        isPlaying = false;
        playerWrap.classList.remove('is-playing');
    });
    video.addEventListener('ended', () => {
        // volta pro início pra mostrar capa de novo
        video.currentTime = 0;
    });

    /* tap em qualquer lugar do player toca/pausa */
    playerWrap.addEventListener('click', togglePlay);

    /* barra de progresso fina embaixo */
    const progBar = el('div', { className: 'ref-video-prog' });
    const progFill = el('div', { className: 'ref-video-prog-fill' });
    progBar.appendChild(progFill);

    video.addEventListener('timeupdate', () => {
        if (video.duration) {
            const pct = (video.currentTime / video.duration) * 100;
            progFill.style.width = pct + '%';
        }
    });

    playerWrap.appendChild(video);
    playerWrap.appendChild(overlay);
    playerWrap.appendChild(progBar);
    section.appendChild(playerWrap);

    section.appendChild(el('p', { className: 'ref-video-caption' },
        'tap pra tocar / pausar · sem áudio'));

    return section;
}

/* ---------------- WRAP DE TABELAS PRA SCROLL LATERAL ----------------
 * Em mobile, a tabela de diagnóstico fica apertada. Envolver em div
 * com overflow-x:auto permite scroll lateral SÓ na tabela, sem
 * estourar o layout da tela inteira. */
function wrapTablesForScroll(contentEl) {
    const tables = contentEl.querySelectorAll('table');
    tables.forEach((table) => {
        // evita re-wrap se já está dentro
        if (table.parentElement && table.parentElement.classList.contains('table-scroll')) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'table-scroll';
        // indica acessibilmente que é scrollável
        wrapper.setAttribute('role', 'region');
        wrapper.setAttribute('aria-label', 'Tabela com rolagem horizontal');
        wrapper.tabIndex = 0;
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });
}

/* ---------------- FAVORITO ---------------- */

function renderTutorialButton(trick) {
    const url = (trick.tutorialUrl || '').trim();
    const urlAlt = (trick.tutorialUrlAlt || '').trim();
    if (!url && !urlAlt) {
        return document.createTextNode('');
    }

    const wrap = el('div', { className: 'tutorial-btn-wrap' });

    if (url) {
        const btn = el('a', {
            className: 'tutorial-btn',
            href: url,
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': urlAlt ? 'Tutorial BS' : 'Tutorial em vídeo',
            title: urlAlt ? 'Tutorial BS' : 'Tutorial em vídeo'
        });
        btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="6,4 6,20 20,12"/>
            </svg>
            ${urlAlt ? '<span class="tutorial-btn-label">BS</span>' : ''}
        `;
        wrap.appendChild(btn);
    }

    if (urlAlt) {
        const btnAlt = el('a', {
            className: 'tutorial-btn tutorial-btn-alt',
            href: urlAlt,
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': 'Tutorial FS',
            title: 'Tutorial FS'
        });
        btnAlt.innerHTML = `
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="6,4 6,20 20,12"/>
            </svg>
            <span class="tutorial-btn-label">FS</span>
        `;
        wrap.appendChild(btnAlt);
    }

    return wrap;
}

function renderFavoriteStar(state) {
    const btn = el('button', {
        className: `favorite-star${state.isFav ? ' is-favorite' : ''}`,
        'aria-label': state.isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos',
        onClick: () => {
            const isFav = toggleFavorite(state.trick.id);
            state.isFav = isFav;
            btn.classList.toggle('is-favorite', isFav);
            btn.setAttribute('aria-label', isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
            btn.classList.remove('anim-stamp');
            void btn.offsetWidth;
            btn.classList.add('anim-stamp');
        }
    });
    // estrela SVG
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round">
            <polygon points="12,2 15,9 22,9.5 16.5,14.5 18,22 12,18 6,22 7.5,14.5 2,9.5 9,9"/>
        </svg>
    `;
    return btn;
}

/* ---------------- TROCA DE STANCE ---------------- */

function switchStance(screen, state, stance) {
    if (state.stance === stance) return;
    state.stance = stance;
    screen.querySelectorAll('.stance-tab').forEach((t) => {
        const is = t.dataset.stance === stance;
        t.classList.toggle('is-active', is);
        t.setAttribute('aria-selected', is ? 'true' : 'false');
    });
    renderStanceContent(screen, state);
}

/* ---------------- TROCA DE SIDE (FS/BS) ---------------- */

function switchSide(screen, state, side) {
    if (state.side === side) return;
    state.side = side;
    screen.querySelectorAll('.side-toggle-btn').forEach((t) => {
        const is = t.dataset.side === side;
        t.classList.toggle('is-active', is);
        t.setAttribute('aria-checked', is ? 'true' : 'false');
    });
    renderStanceContent(screen, state);
}

/* ---------------- PROGRESSO ---------------- */

function renderProgressSection(state) {
    const { trick, stance, side } = state;
    const current = getProgress(trick.id, stance, side);

    const section = el('div', { className: 'detail-section' });
    section.appendChild(el('h3', { className: 'detail-section-title' }, 'PROGRESSO'));

    const bar = el('div', {
        className: 'progress-bar',
        role: 'slider',
        'aria-valuemin': '0',
        'aria-valuemax': '5',
        'aria-valuenow': String(current),
        'aria-label': `Progresso em ${stance}${side ? ' ' + side : ''}`
    });
    for (let i = 1; i <= 5; i++) {
        bar.appendChild(el('button', {
            className: `progress-seg${i <= current ? ' is-filled' : ''}`,
            dataset: { level: i },
            'aria-label': `Nível ${i}: ${levelLabel(i)}`,
            onClick: (e) => handleProgressClick(e, state, section)
        }));
    }
    section.appendChild(bar);

    const label = el('span', { className: 'detail-progress-label' },
        current === 0 ? '— ainda não marquei —' : `nível ${current} · ${levelLabel(current)}`
    );
    section.appendChild(label);

    const labels = el('div', { className: 'progress-labels' },
        el('span', {}, 'TENTEI'),
        el('span', {}, ''),
        el('span', {}, 'LIMPO'),
        el('span', {}, ''),
        el('span', {}, 'DOMINADO')
    );
    section.appendChild(labels);

    return section;
}

function handleProgressClick(e, state, section) {
    const level = parseInt(e.currentTarget.dataset.level, 10);
    const current = getProgress(state.trick.id, state.stance, state.side);
    // clique no mesmo nível atual zera; senão seta o nível clicado
    const newLevel = level === current ? 0 : level;
    setProgress(state.trick.id, state.stance, newLevel, state.side);

    // atualiza visual sem re-renderizar tudo
    const segs = section.querySelectorAll('.progress-seg');
    segs.forEach((s, idx) => s.classList.toggle('is-filled', (idx + 1) <= newLevel));
    const label = section.querySelector('.detail-progress-label');
    if (label) label.textContent = newLevel === 0 ? '— ainda não marquei —' : `nível ${newLevel} · ${levelLabel(newLevel)}`;
    const bar = section.querySelector('.progress-bar');
    if (bar) bar.setAttribute('aria-valuenow', String(newLevel));

    // animação de carimbo no segmento
    if (newLevel > 0 && segs[newLevel - 1]) {
        segs[newLevel - 1].classList.remove('anim-stamp');
        void segs[newLevel - 1].offsetWidth;
        segs[newLevel - 1].classList.add('anim-stamp');
    }
}

/* ---------------- NOTAS ---------------- */

function renderNotesSection(state) {
    const { trick, stance, side } = state;
    const section = el('div', { className: 'detail-section' });
    section.appendChild(el('h3', { className: 'detail-section-title' }, 'ANOTAÇÕES'));

    const textarea = el('textarea', {
        className: 'textarea-notebook',
        placeholder: 'o que você descobriu sobre essa manobra...',
        'aria-label': `Anotação pessoal em ${stance}${side ? ' ' + side : ''}`
    });
    textarea.value = getNote(trick.id, stance, side);

    const saveDebounced = debounce((v) => {
        setNote(trick.id, stance, v, side);
        statusEl.textContent = 'salvo.';
        setTimeout(() => { statusEl.textContent = ''; }, 1800);
    }, 500);

    textarea.addEventListener('input', (e) => {
        statusEl.textContent = 'salvando...';
        saveDebounced(e.target.value);
    });

    section.appendChild(textarea);

    const statusEl = el('small', {
        style: { display: 'block', marginTop: '8px', fontFamily: 'var(--font-typewrite)', letterSpacing: '0.1em', color: 'var(--zine-ink-soft)' }
    });
    section.appendChild(statusEl);

    return section;
}

/* ---------------- HIGHLIGHTS ---------------- */

function enableHighlightSelection(contentEl, state) {
    const toolbar = document.getElementById('highlight-toolbar');
    if (!toolbar) return;

    // monta botões de cor (idempotente)
    toolbar.innerHTML = '';
    HIGHLIGHT_COLORS.forEach((c) => {
        const btn = el('button', {
            className: 'highlight-color',
            style: { backgroundColor: c.css },
            'aria-label': `Destacar em ${c.id}`,
            onClick: () => applySelectionHighlight(contentEl, state, c)
        });
        toolbar.appendChild(btn);
    });

    function showToolbarAt(rect) {
        toolbar.style.top = `${rect.top}px`;
        toolbar.style.left = `${rect.left + rect.width / 2}px`;
        toolbar.hidden = false;
    }
    function hideToolbar() {
        toolbar.hidden = true;
    }

    const onSelChange = () => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) { hideToolbar(); return; }
        const range = sel.getRangeAt(0);
        // seleção precisa estar dentro do contentEl
        if (!contentEl.contains(range.commonAncestorContainer)) { hideToolbar(); return; }
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) { hideToolbar(); return; }
        showToolbarAt(rect);
    };

    if (selectionListener) document.removeEventListener('selectionchange', selectionListener);
    selectionListener = onSelChange;
    document.addEventListener('selectionchange', onSelChange);
}

function applySelectionHighlight(contentEl, state, color) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!contentEl.contains(range.commonAncestorContainer)) return;

    // guarda posição da seleção em offsets do contentEl antes de modificar o DOM
    const { start, end } = getRangeOffsets(contentEl, range);
    const text = sel.toString();

    // envolve a seleção em span
    const span = document.createElement('span');
    span.className = 'user-highlight';
    span.style.backgroundColor = color.css;
    span.dataset.hlColor = color.id;

    try {
        range.surroundContents(span);
    } catch (err) {
        // seleção cruza fronteiras de nós — fallback: extrai + envolve
        const frag = range.extractContents();
        span.appendChild(frag);
        range.insertNode(span);
    }

    const entry = { start, end, color: color.id, text };
    enableRemoval(contentEl, span, state, entry);

    // salva
    const all = getHighlights(state.trick.id, state.stance, state.side);
    all.push(entry);
    setHighlights(state.trick.id, state.stance, all, state.side);

    // fecha seleção e toolbar
    sel.removeAllRanges();
    const toolbar = document.getElementById('highlight-toolbar');
    if (toolbar) toolbar.hidden = true;
}

/** Calcula offset de início/fim da range dentro do contentEl (texto puro). */
function getRangeOffsets(contentEl, range) {
    const pre = document.createRange();
    pre.selectNodeContents(contentEl);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    const end = start + range.toString().length;
    return { start, end };
}

/** Toque num trecho marcado: remove só ele. */
function enableRemoval(contentEl, span, state, entry) {
    span.addEventListener('click', () => {
        if (!confirm('Remover este destaque?')) return;
        const parent = span.parentNode;
        while (span.firstChild) parent.insertBefore(span.firstChild, span);
        parent.removeChild(span);
        parent.normalize();
        const rest = getHighlights(state.trick.id, state.stance, state.side).filter((h) =>
            !(h.start === entry.start && h.end === entry.end && h.text === entry.text));
        setHighlights(state.trick.id, state.stance, rest, state.side);
    });
}

/**
 * Reaplica highlights salvos no DOM já renderizado.
 * Retorna os que não existem mais no texto (continuam salvos).
 */
function applyHighlights(contentEl, state) {
    const list = getHighlights(state.trick.id, state.stance, state.side);
    if (!list || list.length === 0) return [];

    const text = contentEl.textContent;
    const missing = [];
    const found = [];
    list.forEach((hl) => {
        const at = locate(text, hl);
        if (at) found.push({ hl, at });
        else if (hl.text) missing.push(hl);
    });

    // do maior offset pro menor pra não invalidar os seguintes ao modificar o DOM
    found.sort((a, b) => b.at.start - a.at.start);

    found.forEach(({ hl, at }) => {
        const range = createRangeFromOffsets(contentEl, at.start, at.end);
        if (!range) return;

        const color = HIGHLIGHT_COLORS.find((c) => c.id === hl.color) || HIGHLIGHT_COLORS[0];
        const span = document.createElement('span');
        span.className = 'user-highlight';
        span.style.backgroundColor = color.css;
        span.dataset.hlColor = color.id;

        try {
            range.surroundContents(span);
        } catch (err) {
            const frag = range.extractContents();
            span.appendChild(frag);
            range.insertNode(span);
        }

        enableRemoval(contentEl, span, state, hl);
    });
    return missing;
}

/** Cria range a partir de offsets de texto dentro do contentEl. */
function createRangeFromOffsets(contentEl, start, end) {
    let pos = 0;
    const walker = document.createTreeWalker(contentEl, NodeFilter.SHOW_TEXT, null);
    let startNode = null, startOff = 0, endNode = null, endOff = 0;

    let node;
    while ((node = walker.nextNode())) {
        const len = node.nodeValue.length;
        if (!startNode && pos + len >= start) {
            startNode = node;
            startOff = start - pos;
        }
        if (!endNode && pos + len >= end) {
            endNode = node;
            endOff = end - pos;
            break;
        }
        pos += len;
    }

    if (!startNode || !endNode) return null;

    try {
        const range = document.createRange();
        range.setStart(startNode, startOff);
        range.setEnd(endNode, endOff);
        return range;
    } catch (err) {
        return null;
    }
}

/* ---------------- HELPERS ---------------- */

function renderDifficulty(level) {
    const wrap = el('span', { className: 'detail-difficulty', 'aria-label': `Dificuldade ${level} de 5` });
    for (let i = 1; i <= 5; i++) {
        wrap.appendChild(el('span', { className: `difficulty-dot${i <= level ? ' is-filled' : ''}` }));
    }
    return wrap;
}

function getCategoryName(data, id) {
    const c = data.categories.find((x) => x.id === id);
    return c ? c.name : id;
}

export default { render };
