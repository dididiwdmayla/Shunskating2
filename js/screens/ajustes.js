/**
 * screens/ajustes.js — backup, restauração, movimento e som.
 */
import { el } from '../utils.js';
import { navigate } from '../navigation.js';
import * as sfx from '../sfx.js';
import {
    exportAll, importAll, checkBackup, get, STORAGE_KEYS,
    getSettings, setSetting
} from '../storage.js';

/** O que aparece no aviso antes de restaurar. */
const LABELS = {
    progress: 'Progresso', notes: 'Anotações', favorites: 'Favoritos',
    highlights: 'Trechos marcados', links: 'Links', goals: 'Metas', bases: 'Bases',
    matches: 'Partidas', medals: 'Medalhas', myIdentity: 'Sua assinatura',
    crew: 'Skatistas', crews: 'Crews', userLines: 'Linhas'
};

function count(value) {
    if (value === null || value === undefined) return 0;
    if (Array.isArray(value)) return value.length;
    return Object.keys(value).length;
}

function describe(name, backupValue) {
    const now = get(STORAGE_KEYS[name]);
    if (name === 'myIdentity') {
        return `${now ? now.nick : 'nenhuma'} → ${backupValue.nick || 'sem nick'}`;
    }
    return `${count(now)} → ${count(backupValue)}`;
}

function download() {
    const blob = new Blob([JSON.stringify(exportAll(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: `shunskating-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Mostra o que vai ser trocado e só restaura com confirmação. */
function showPreview(host, backup) {
    host.innerHTML = '';
    const names = checkBackup(backup);
    if (!names) {
        host.appendChild(el('p', { className: 'ajustes-error', role: 'alert' },
            'Esse arquivo não é um backup do SHUNSKATING. Nada foi trocado.'));
        return;
    }
    const rows = names.filter((n) => LABELS[n]).map((n) => el('li', {},
        el('span', {}, LABELS[n]),
        el('strong', {}, describe(n, backup.data[n]))
    ));
    const when = backup.exportedAt
        ? new Date(backup.exportedAt).toLocaleString('pt-BR')
        : 'data desconhecida';

    host.appendChild(el('div', { className: 'ajustes-preview' },
        el('h3', {}, 'O que será trocado'),
        el('p', {}, `Backup de ${when}. Aparelho agora → backup:`),
        el('ul', {}, rows),
        el('p', {}, 'O que não está no arquivo fica como está.'),
        el('button', {
            className: 'ajustes-btn is-primary',
            type: 'button',
            onClick: () => {
                if (!importAll(backup)) {
                    host.innerHTML = '';
                    host.appendChild(el('p', { className: 'ajustes-error', role: 'alert' },
                        'Não deu pra gravar (pouco espaço?). Nada foi trocado.'));
                    return;
                }
                location.reload();
            }
        }, 'TROCAR MEUS DADOS'),
        el('button', {
            className: 'ajustes-btn',
            type: 'button',
            onClick: () => { host.innerHTML = ''; }
        }, 'CANCELAR')
    ));
    host.scrollIntoView({ block: 'nearest' });
}

function toggle(label, hint, isOn, onChange) {
    const input = el('input', { type: 'checkbox' });
    input.checked = isOn;
    input.addEventListener('change', () => onChange(input.checked));
    return el('label', { className: 'ajustes-toggle' },
        el('span', {}, el('strong', {}, label), el('small', {}, hint)),
        input
    );
}

function render(container) {
    const preview = el('div', {});
    const file = el('input', { type: 'file', accept: '.json,application/json', className: 'sr-only', tabindex: '-1' });
    file.addEventListener('change', async () => {
        const chosen = file.files && file.files[0];
        file.value = '';
        if (!chosen) return;
        let backup = null;
        try {
            backup = JSON.parse(await chosen.text());
        } catch (err) {
            console.warn('[ajustes] backup ilegível', err);
        }
        showPreview(preview, backup);
    });

    container.appendChild(el('div', { className: 'screen-ajustes' },
        el('button', { className: 'btn-back', type: 'button', onClick: () => navigate('home') }, '← CAPA'),
        el('h1', { className: 'ajustes-title' }, 'AJUSTES'),

        el('h2', {}, 'Backup'),
        el('p', {}, 'Progresso, notas, favoritos, metas, partidas e skatistas num arquivo.'),
        el('p', { className: 'ajustes-warn' }, 'Vídeos e músicas não entram no arquivo.'),
        el('button', { className: 'ajustes-btn is-primary', type: 'button', onClick: download }, 'BAIXAR BACKUP'),
        el('button', { className: 'ajustes-btn', type: 'button', onClick: () => file.click() }, 'RESTAURAR BACKUP'),
        file,
        preview,

        el('h2', {}, 'Preferências'),
        toggle('Reduzir movimento', 'Desliga animações.', !!getSettings().reducedMotion, (on) => {
            setSetting('reducedMotion', on);
            document.body.classList.toggle('reduced-motion', on);
        }),
        toggle('Som', 'Cliques e carimbos. A música não muda.', sfx.isEnabled(), (on) => sfx.setEnabled(on))
    ));
}

export default { render };
