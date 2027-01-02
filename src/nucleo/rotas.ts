// Do endereço para a tela. Os links do app antigo continuam valendo.
export type Tela = 'parede' | 'manobra' | 'dicas' | 'voce';
export type Destino = { tela: Tela; params: Record<string, string> } | { antigo: string };

const TELAS: Record<string, Tela> = {
  '': 'parede', parede: 'parede', home: 'parede', tricks: 'parede',
  manobra: 'manobra', trickDetail: 'manobra',
  dicas: 'dicas',
  voce: 'voce', ajustes: 'voce',
};
const SO_NO_ANTIGO = ['game', 'metas', 'skatistas', 'music', 'historicTricks'];

export function lerRota(hash: string): Destino {
  const [caminho, busca = ''] = hash.replace(/^#?\/?/, '').split('?');
  if (SO_NO_ANTIGO.includes(caminho)) return { antigo: `/antigo/#/${caminho}${busca && `?${busca}`}` };
  return { tela: TELAS[caminho] ?? 'parede', params: Object.fromEntries(new URLSearchParams(busca)) };
}
