import { BASES } from '../conteudo/bases';
import { mudaPessoa } from '../guardar/dados';
import './Abertura.css';

/** Só na primeira vez de quem ainda não tem nada guardado. */
export const Abertura = () => (
  <main class="abertura">
    <img src="/arte/lugares/abertura.webp" alt="" width="1024" height="1536" fetchpriority="high" />
    <div class="abertura-ceu">
      <h1>Shunskating</h1>
      <p>Aprenda manobra por manobra. Cada nível imprime uma tinta no seu shape.</p>
    </div>
    <div class="abertura-base" role="group" aria-labelledby="qual-pe">
      <h2 id="qual-pe">Qual pé vai na frente?</h2>
      {BASES.map((b) => (
        <button key={b.id} onClick={() => mudaPessoa({ base: b.id, viuAbertura: true })}>
          <strong class="forte">{b.nome}</strong>
          <span>{b.texto}</span>
        </button>
      ))}
    </div>
  </main>
);
