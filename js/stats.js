/** Contagens puras sobre o progresso salvo. */

/** Manobras com qualquer stance/lado acima de zero. */
export function countStarted(progress) {
    return Object.values(progress || {})
        .filter((t) => t && Object.values(t).some((v) => v > 0))
        .length;
}
