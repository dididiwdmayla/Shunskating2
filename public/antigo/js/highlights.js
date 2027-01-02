/**
 * highlights.js — onde reaplicar um trecho marcado quando o texto mudou.
 * Puro: recebe o texto corrido e o trecho salvo.
 */

/** Retorna { start, end } no texto atual, ou null se o trecho sumiu. */
export function locate(text, hl) {
    if (!hl || !text) return null;
    if (!hl.text) {
        return hl.end <= text.length ? { start: hl.start, end: hl.end } : null;
    }
    if (text.slice(hl.start, hl.end) === hl.text) return { start: hl.start, end: hl.end };
    // o texto andou: pega a ocorrência mais perto da posição antiga
    let best = -1;
    for (let i = text.indexOf(hl.text); i !== -1; i = text.indexOf(hl.text, i + 1)) {
        if (best === -1 || Math.abs(i - hl.start) < Math.abs(best - hl.start)) best = i;
    }
    return best === -1 ? null : { start: best, end: best + hl.text.length };
}
