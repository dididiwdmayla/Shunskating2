import dicasJson from '../conteudo/dicas.json';
import type { Secao } from '../conteudo/tipos';
import { Recolhido } from '../componentes/Recolhido';
import './Dicas.css';

const SECOES = dicasJson.sections as Secao[];

export default function Dicas() {
  return (
    <main class="dicas">
      <div class="meio">
        <h1>Dicas</h1>
        {SECOES.map((s) => (
          <section key={s.id} class="dica" aria-labelledby={`dica-${s.id}`}>
            <div class="dica-topo">
              <h2 id={`dica-${s.id}`}>{s.title}</h2>
              <img src={`/arte/dicas/${s.id}.webp`} alt="" width="160" height="160" loading="lazy" />
            </div>
            <ul class="dica-resumo">
              {s.resumo.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <Recolhido titulo="Ler tudo">
              <div class="leitura" dangerouslySetInnerHTML={{ __html: s.content }} />
            </Recolhido>
          </section>
        ))}
      </div>
    </main>
  );
}
