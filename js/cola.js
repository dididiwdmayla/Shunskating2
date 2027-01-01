/**
 * cola.js — a Cola: frase, erro, conserto e treino por manobra (e lado).
 * Chaves de data/cola.json: `id` ou `id|fs` / `id|bs`.
 */
import { fetchJson } from './utils.js';

export const STANCE_NOTES = {
    fakie:  'Mesmos pés, mesma batida, skate andando pra trás.',
    nollie: 'O pé da frente bate o nose, e o de trás faz o papel do da frente.'
};

let colaData = null;

export async function loadCola() {
    if (colaData) return colaData;
    try {
        colaData = await fetchJson('data/cola.json');
    } catch (err) {
        console.error('[cola] falha ao carregar cola.json', err);
        return { colas: {} };
    }
    return colaData;
}

/** Cola de uma manobra. Em manobra com lados, `side` é 'fs' ou 'bs'. */
export function colaFor(data, trickId, side) {
    const colas = (data && data.colas) || {};
    return (side && colas[`${trickId}|${side}`]) || colas[trickId] || null;
}

/** Frases de todas as colas, com o nome da manobra (e o lado). */
export function allPhrases(data, tricks) {
    return Object.entries((data && data.colas) || {}).map(([key, c]) => {
        const [id, side] = key.split('|');
        const trick = tricks.find((t) => t.id === id);
        const name = trick ? trick.name : id;
        return { text: c.frase, from: side ? `${side.toUpperCase()} ${name}` : name };
    });
}
