import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { colaFor } from '../js/cola.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));

const tricks = json('data/tricks.json').tricks;
const game = json('data/game-tricks.json').tricks;
const cola = json('data/cola.json');
const byId = new Map(tricks.map((t) => [t.id, t]));

test('toda Cola aponta pra manobra e lado do catálogo', () => {
    for (const key of Object.keys(cola.colas)) {
        const [id, side] = key.split('|');
        const trick = byId.get(id);
        assert.ok(trick, `${key}: manobra não existe`);
        assert.ok(trick.hasSides ? side === 'fs' || side === 'bs' : !side, `${key}: lado errado`);
    }
});

test('toda manobra do catálogo tem Cola em cada lado', () => {
    for (const t of tricks) {
        for (const side of t.hasSides ? ['fs', 'bs'] : [undefined]) {
            const c = colaFor(cola, t.id, side);
            assert.ok(c, `${t.id} ${side || ''} sem Cola`);
            assert.ok(c.frase && c.erro && c.conserto && c.treino, `${t.id}: Cola incompleta`);
        }
    }
});

test('frase da Cola tem até 60 caracteres', () => {
    for (const [key, c] of Object.entries(cola.colas)) {
        assert.ok([...c.frase].length <= 60, `${key}: ${[...c.frase].length}`);
    }
});

test('pré-requisitos existem no catálogo', () => {
    for (const t of tricks) {
        for (const p of t.prerequisites || []) assert.ok(byId.has(p), `${t.id} → ${p}`);
    }
});

test('nenhum id repetido entre catálogo e game', () => {
    const ids = [...tricks, ...game].map((t) => t.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('toda manobra de bot existe', () => {
    const all = new Set([...tricks, ...game].map((t) => t.id));
    for (const bot of json('data/bots.json').bots) {
        const used = [...(bot.pool || []), ...(bot.preferredTricks || []), bot.alwaysFirstTrick]
            .filter((id) => typeof id === 'string');
        for (const id of used) assert.ok(all.has(id), `${bot.id}: ${id}`);
    }
});

test('sem frases atribuídas a skatistas nas dicas nem na capa', () => {
    const text = read('data/dicas.json') + read('data/tricks.json') + read('js/screens/home.js');
    assert.doesNotMatch(text, /Chris Cole|Nyjah|Rodney Mullen|Luan Oliveira|Silas Baxter|citacoes|QUOTES/);
});

test('o service worker guarda todos os arquivos do app', () => {
    const shell = new Set([...read('sw.js').match(/const SHELL = \[([\s\S]*?)\];/)[1]
        .matchAll(/'([^']+)'/g)].map((m) => m[1]));
    for (const p of shell) {
        if (p !== './') assert.ok(existsSync(new URL(p, root)), `SHELL aponta pra ${p}`);
    }
    const files = ['css', 'js', 'data', 'assets'].flatMap((dir) =>
        readdirSync(new URL(dir, root), { recursive: true, withFileTypes: true })
            .filter((e) => e.isFile())
            .map((e) => `${e.parentPath}/${e.name}`.split(new RegExp(`/(?=${dir}/)`)).pop()));
    const needed = files.filter((f) => !f.startsWith('data/arquivo/') &&
        /\.(js|css|json|webp|png)$|favicon\.svg$/.test(f));
    assert.deepEqual(needed.filter((f) => !shell.has(f)), []);
});
