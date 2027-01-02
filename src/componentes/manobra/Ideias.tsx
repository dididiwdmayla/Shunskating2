import { useEffect, useRef, useState } from 'preact/hooks';
import type { Ideia, Manobra } from '../../conteudo/tipos';
import { alternaIdeia, ideiasUteis } from '../../guardar/dados';
import { sorteiaIdeias } from '../../nucleo/ideias';
import { Icone } from '../Icone';

/** Três ideias por vez para destravar a manobra. As que ajudaram ficam guardadas. */
export default function Ideias({ manobra: m }: { manobra: Manobra }) {
  const [todas, setTodas] = useState<Ideia[] | null>(null), [agora, setAgora] = useState<Ideia[]>([]), [falhou, setFalhou] = useState(false);
  const vistas = useRef(new Set<string>());
  const sorteia = (lista: Ideia[]) => {
    const novas = sorteiaIdeias(lista, vistas.current);
    for (const i of novas) vistas.current.add(i.text);
    setAgora(novas);
  };
  useEffect(() => {
    import('../../conteudo/ideias.json').then(
      ({ default: d }) => {
        const lista = [...((d.porManobra as Record<string, Ideia[]>)[m.id] ?? []), ...((d.porCategoria as Record<string, Ideia[]>)[m.category] ?? [])];
        setTodas(lista);
        sorteia(lista);
      },
      () => setFalhou(true),
    );
  }, [m.id]);
  if (falhou) return <p>As ideias ainda não estão guardadas no aparelho. Conecte e abra de novo.</p>;
  if (!todas) return <p class="apagado">Abrindo as ideias</p>;
  const uteis = ideiasUteis(m.id), linha = (texto: string) => (
    <li key={texto}>
      <p>{texto}</p>
      <button type="button" aria-pressed={uteis.includes(texto)} onClick={() => alternaIdeia(m.id, texto)}>
        <Icone nome="estrela" tamanho={18} />
        {uteis.includes(texto) ? 'Ajudou' : 'Me ajudou?'}
      </button>
    </li>
  );
  const outras = uteis.filter((u) => !agora.some((i) => i.text === u));
  return (
    <div class="pilha">
      <ul class="ideias">{agora.map((i) => linha(i.text))}</ul>
      <button class="calmo" type="button" onClick={() => sorteia(todas)}>
        Outras três
      </button>
      {outras.length > 0 && (
        <>
          <h4 class="forte">As que te ajudaram</h4>
          <ul class="ideias">{outras.map(linha)}</ul>
        </>
      )}
    </div>
  );
}
