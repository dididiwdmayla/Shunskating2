import { useEffect, useReducer } from 'preact/hooks';
import { aoMudar } from '../guardar/chaves';
import { movimentoReduzido } from '../guardar/dados';

/** Redesenha a tela quando um dado guardado muda. */
export function usaDados() {
  const [, redesenha] = useReducer((n: number) => n + 1, 0);
  useEffect(() => aoMudar(() => redesenha(undefined)), []);
}

const doAparelho = matchMedia('(prefers-reduced-motion: reduce)');
/** Movimento reduzido no aparelho ou em Você. */
export const semMovimento = () => doAparelho.matches || movimentoReduzido();
