import type { ComponentType } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Base, Cola, LadoId, Manobra } from '../../conteudo/tipos';
import { Escolhas } from '../Escolhas';
import type PecaEm3D from './Em3D';
import { parada } from './parada';
import './ver.css';

export const LADOS: { id: LadoId; nome: string }[] = [
  { id: 'fs', nome: 'FS' },
  { id: 'bs', nome: 'BS' },
];
type Peca = ComponentType<Parameters<typeof PecaEm3D>[0]>;

interface Props {
  manobra: Manobra;
  cola?: Cola;
  lado: LadoId;
  aoMudarLado: (l: LadoId) => void;
  base: Base;
  nivel: number;
}

/** A manobra em movimento. O 3D só é baixado quando a pessoa chega aqui. */
export function VerManobra({ manobra: m, cola, lado, aoMudarLado, base, nivel }: Props) {
  const secao = useRef<HTMLElement>(null);
  const [Em3D, setEm3D] = useState<Peca | null>(null), [falhou, setFalhou] = useState(false);
  const nome = `${m.hasSides ? `${lado.toUpperCase()} ` : ''}${m.curto ?? m.name}`, sinal = m.hasSides && lado === 'bs' ? -1 : 1, goofy = base === 'goofy';

  const traz = () => {
    setFalhou(false);
    import('./Em3D').then((x) => setEm3D(() => x.default), () => setFalhou(true));
  };
  useEffect(() => {
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olho.disconnect();
      traz();
    }, { rootMargin: '0px 0px -160px' }); // a pontinha que aparece embaixo da capa não conta como chegar
    olho.observe(secao.current!);
    return () => olho.disconnect();
  }, []);

  return (
    <section class="ver" ref={secao} aria-labelledby="ver-titulo">
      <div class="meio">
        <h2 id="ver-titulo">{nome}</h2>
        {cola && (
          <>
            <p class="ver-frase">{cola.frase}</p>
            <p class="ver-erro">
              <strong>Erro comum:</strong> {cola.erro}
            </p>
          </>
        )}
        {m.hasSides && <Escolhas nome="Lado da borda" classe="lados" opcoes={LADOS} valor={lado} aoEscolher={aoMudarLado} />}
        {Em3D ? (
          <Em3D id={m.id} lado={sinal} goofy={goofy} nivel={nivel} nome={nome} />
        ) : (
          <>
            <div class="palco">
              <img class={goofy ? 'espelho' : ''} src={parada(m.id, sinal)} alt={`${nome}, parado no instante principal`} loading="lazy" />
            </div>
            {falhou && (
              <div class="ver-falhou">
                <p>O 3D ainda não está guardado no aparelho. Conecte e tente de novo.</p>
                <button class="ver-tocar" type="button" onClick={traz}>
                  Tentar de novo
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
