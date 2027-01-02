// O endereço atual e a troca de tela, com cada tela num pedaço separado.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { lerRota, type Destino, type Tela } from './nucleo/rotas';
import { semMovimento } from './componentes/usaDados';

type Params = Record<string, string>;
export type PropsDaTela = { params: Params };
type Componente = ComponentType<PropsDaTela>;

const PEDACOS: Record<Tela, () => Promise<{ default: Componente }>> = {
  parede: () => import('./telas/Parede'),
  manobra: () => import('./telas/Manobra'),
  dicas: () => import('./telas/Dicas'),
  voce: () => import('./telas/Voce'),
};

export type Estado = { tela: Tela; params: Params; Componente: Componente | null; falhou?: boolean };

history.scrollRestoration = 'manual';
const alturas = new Map<string, number>();
let onde = location.hash;

/** Só a parede lembra onde a pessoa estava. As outras telas abrem no começo. */
const alturaDe = (tela: Tela, hash: string) => (tela === 'parede' ? (alturas.get(hash) ?? alturas.get('parede') ?? 0) : 0);

export function usaRota(): Estado | null {
  const [estado, muda] = useState<Estado | null>(null);
  useEffect(() => {
    let vez = 0;
    const vai = async () => {
      const minha = ++vez, destino: Destino = lerRota(location.hash), antes = onde;
      if ('antigo' in destino) return location.replace(destino.antigo);
      if (!('antigo' in lerRota(antes)) && antes !== location.hash) {
        alturas.set(antes, scrollY);
        if ((lerRota(antes) as { tela: Tela }).tela === 'parede') alturas.set('parede', scrollY);
      }
      onde = location.hash;
      const { tela, params } = destino;
      let Componente: Componente | null = null, falhou = false;
      const demora = setTimeout(() => minha === vez && muda({ tela, params, Componente: null }), 250);
      try {
        Componente = (await PEDACOS[tela]()).default;
      } catch {
        falhou = true;
      }
      clearTimeout(demora);
      if (minha !== vez) return;
      const troca = () =>
        new Promise<void>((ok) => {
          muda({ tela, params, Componente, falhou });
          setTimeout(() => {
            scrollTo(0, alturaDe(tela, location.hash));
            ok();
          }, 0);
        });
      if (antes === location.hash || semMovimento() || !document.startViewTransition) return void troca();
      document.startViewTransition(troca).finished.catch(() => {});
    };
    void vai();
    addEventListener('hashchange', vai);
    return () => removeEventListener('hashchange', vai);
  }, []);
  return estado;
}
