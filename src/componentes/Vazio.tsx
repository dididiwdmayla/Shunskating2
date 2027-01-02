import type { ComponentChildren } from 'preact';
import './Vazio.css';

interface Props {
  cena: 'sem-internet' | 'sem-video';
  titulo: string;
  texto: string;
  children?: ComponentChildren;
}
/** Estado vazio ou de erro: uma cena, o que houve e o que fazer. */
export const Vazio = ({ cena, titulo, texto, children }: Props) => (
  <div class="vazio">
    <img src={`/arte/vazios/${cena}.webp`} alt="" width="220" height="214" loading="lazy" />
    <h3>{titulo}</h3>
    <p>{texto}</p>
    {children}
  </div>
);
