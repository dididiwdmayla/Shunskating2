import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Icone } from './Icone';
import './Recolhido.css';

interface Props {
  titulo: string;
  /** Uma palavra ao lado do título: quantos há, por exemplo. */
  extra?: string;
  aberto?: boolean;
  children: ComponentChildren;
}
/** Uma parte da página que abre com um toque. O conteúdo só nasce quando abre. */
export function Recolhido({ titulo, extra, aberto = false, children }: Props) {
  const [jaAbriu, setJaAbriu] = useState(aberto);
  return (
    <details class="recolhido" open={aberto} onToggle={(e) => e.currentTarget.open && setJaAbriu(true)}>
      <summary>
        <h3>{titulo}</h3>
        {extra && <span>{extra}</span>}
        <Icone nome="abre" />
      </summary>
      {jaAbriu && <div class="recolhido-dentro">{children}</div>}
    </details>
  );
}
