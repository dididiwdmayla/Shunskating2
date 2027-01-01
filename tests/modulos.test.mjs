import test from 'node:test';
import assert from 'node:assert/strict';

const disk = new Map();
globalThis.localStorage = {
    getItem: (k) => (disk.has(k) ? disk.get(k) : null),
    setItem: (k, v) => disk.set(k, String(v)),
    removeItem: (k) => disk.delete(k)
};

const storage = await import('../js/storage.js');
const { countStarted } = await import('../js/stats.js');
const { locate } = await import('../js/highlights.js');

test('em progresso conta stance com lado (slides e grinds)', () => {
    assert.equal(countStarted({
        ollie: { regular: 2 },
        noseslide: { 'regular|fs': 1 },
        '50-50': { 'switch|bs': 3 },
        manual: { regular: 0 }
    }), 3);
});

test('exportar e importar devolve os mesmos dados', () => {
    disk.clear();
    storage.setProgress('noseslide', 'regular', 2, 'fs');
    storage.setNote('ollie', 'regular', 'joelho');
    storage.toggleFavorite('kickflip');
    storage.setHighlights('ollie', 'regular', [{ start: 0, end: 4, color: 'yellow', text: 'Bate' }]);
    storage.set(storage.STORAGE_KEYS.dicasExpanded, { medo: true });
    storage.set(storage.STORAGE_KEYS.sfx, 0);
    const before = Object.fromEntries(disk);

    const file = JSON.parse(JSON.stringify(storage.exportAll()));
    disk.clear();
    assert.equal(storage.importAll(file), true);
    assert.deepEqual(Object.fromEntries(disk), before);
});

test('arquivo que não é backup não muda nada', () => {
    disk.clear();
    storage.toggleFavorite('ollie');
    const before = Object.fromEntries(disk);
    for (const bad of [null, {}, { version: 'x', data: {} }, { version: 'shun_v2', data: {} },
        { version: 'shun_v2', data: { favorites: 'ollie' } }]) {
        assert.equal(storage.importAll(bad), false);
    }
    assert.deepEqual(Object.fromEntries(disk), before);
});

test('trecho marcado acompanha o texto que andou', () => {
    const hl = { start: 0, end: 4, text: 'tail' };
    assert.deepEqual(locate('tail bate', hl), { start: 0, end: 4 });
    assert.deepEqual(locate('Bate o tail.', hl), { start: 7, end: 11 });
    assert.equal(locate('sumiu', hl), null);
});
