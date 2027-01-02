interface Props<T extends string> {
  nome: string;
  opcoes: { id: T; nome: string; classe?: string }[];
  valor: T;
  aoEscolher: (id: T) => void;
  classe?: string;
}
/** Uma fila de botões em que só um fica ligado. */
export const Escolhas = <T extends string>({ nome, opcoes, valor, aoEscolher, classe = '' }: Props<T>) => (
  <div class={`escolhas ${classe}`} role="group" aria-label={nome}>
    {opcoes.map((o) => (
      <button key={o.id} type="button" class={o.classe} aria-pressed={o.id === valor} onClick={() => aoEscolher(o.id)}>
        {o.nome}
      </button>
    ))}
  </div>
);
