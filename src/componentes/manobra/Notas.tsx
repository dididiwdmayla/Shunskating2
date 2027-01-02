import { useEffect, useRef, useState } from 'preact/hooks';
import { mudaNota, nota, type Variacao } from '../../guardar/dados';

/** Guarda sozinho, um instante depois da última letra e ao sair do campo. */
export function Notas({ variacao }: { variacao: Variacao }) {
  const [texto, setTexto] = useState(() => nota(variacao)), [estado, setEstado] = useState('');
  const relogio = useRef(0), pendente = useRef<string | null>(null);
  const guarda = () => {
    clearTimeout(relogio.current);
    if (pendente.current === null) return;
    setEstado(mudaNota(variacao, pendente.current) ? 'Guardado' : 'Não coube no aparelho');
    pendente.current = null;
  };
  useEffect(() => guarda, []);
  return (
    <>
      <textarea
        aria-label="Minhas notas"
        placeholder="O que funcionou, o que testar na próxima"
        value={texto}
        onInput={(e) => {
          const valor = e.currentTarget.value;
          setTexto(valor);
          setEstado('');
          pendente.current = valor;
          clearTimeout(relogio.current);
          relogio.current = window.setTimeout(guarda, 500);
        }}
        onBlur={guarda}
      />
      <p class="miudo" aria-live="polite">
        {estado || 'Cada base e cada lado tem a própria nota.'}
      </p>
    </>
  );
}
