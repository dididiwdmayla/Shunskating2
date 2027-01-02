import { useEffect, useRef, useState } from 'preact/hooks';
import catalogo from '../conteudo/catalogo.json';
import { BASES } from '../conteudo/bases';
import colaJson from '../conteudo/cola.json';
import type { Cola, Manobra } from '../conteudo/tipos';
import { Escolhas } from '../componentes/Escolhas';
import { Icone } from '../componentes/Icone';
import { Shape } from '../componentes/Shape';
import { usaDados } from '../componentes/usaDados';
import { favoritas, fixaSugestao, hoje, mudaPessoa, pessoa, progresso, temDados } from '../guardar/dados';
import { emOrdem, FAMILIAS, filtra, type Familia } from '../nucleo/catalogo';
import { NIVEIS, nivelMostrado } from '../nucleo/niveis';
import { Abertura } from './Abertura';
import './Parede.css';

const MANOBRAS = catalogo.manobras as Manobra[];
const NA_ORDEM = emOrdem(MANOBRAS);
const COLAS = colaJson.colas as unknown as Record<string, Cola>;

function Hoje() {
  const [s] = useState(() => hoje(MANOBRAS));
  useEffect(() => fixaSugestao(s), []);
  const m = MANOBRAS.find((x) => x.id === s.trickIds[0]);
  const cola = m && (COLAS[m.id] ?? COLAS[`${m.id}|fs`]);
  return (
    <aside class="hoje" aria-label="Hoje">
      <div class="hoje-dentro">
        {m ? (
          <>
            <div>
              <p class="hoje-dia">Hoje</p>
              <p class="forte hoje-nome">{m.curto ?? m.name}</p>
              <p class="hoje-frase">{cola?.frase}</p>
            </div>
            <a class="acao" href={`#/manobra?id=${m.id}`}>
              Treinar
            </a>
          </>
        ) : (
          <div>
            <p class="forte hoje-nome">Tudo consistente</p>
            <p class="hoje-frase">Escolha um shape e leve até o verniz.</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function CartaoDaBase() {
  return (
    <section class="cartao da-base" aria-label="Sua base">
      <p>
        <strong>Qual pé vai na frente?</strong> O skate em 3D passa a andar do seu jeito.
      </p>
      <div class="da-base-opcoes">
        {BASES.map((b) => (
          <button key={b.id} class="calmo" onClick={() => mudaPessoa({ base: b.id, viuAbertura: true })}>
            {b.nome}: {b.id === 'regular' ? 'esquerdo' : 'direito'}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Parede() {
  usaDados();
  const [familia, setFamilia] = useState<Familia | 'todas'>('todas');
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (filtros) campo.current?.focus({ preventScroll: true });
  }, [filtros]);

  const { base, viuAbertura } = pessoa(), comDados = temDados();
  if (!base && !viuAbertura && !comDados) return <Abertura />;

  const p = progresso(), favs = favoritas();
  const achadas = filtra(NA_ORDEM, familia === 'todas' ? null : familia, busca);
  const naParede = [...achadas.filter((m) => favs.includes(m.id)), ...achadas.filter((m) => !favs.includes(m.id))];
  const comTinta = MANOBRAS.filter((m) => nivelMostrado(p, m.id) > 0).length;

  const limpa = () => {
    setFamilia('todas');
    setBusca('');
  };

  return (
    <main class="parede">
      <div class="meio">
        <header class="parede-topo">
          <div>
            <h1>Parede</h1>
            <p class="parede-conta">{comTinta ? `${comTinta} de ${MANOBRAS.length} shapes com tinta` : 'Cada nível imprime uma tinta'}</p>
          </div>
          <button class="calmo" aria-expanded={filtros} onClick={() => (filtros ? (limpa(), setFiltros(false)) : setFiltros(true))}>
            <Icone nome={filtros ? 'fechar' : 'lupa'} tamanho={20} />
            {filtros ? 'Limpar' : 'Buscar'}
          </button>
        </header>
        {filtros && (
          <div class="parede-filtros">
            <input
              ref={campo}
              type="search"
              placeholder="Nome da manobra"
              aria-label="Buscar manobra"
              value={busca}
              onInput={(e) => setBusca(e.currentTarget.value)}
            />
            <Escolhas
              nome="Família"
              classe="rola"
              opcoes={[{ id: 'todas', nome: 'Todas' }, ...FAMILIAS]}
              valor={familia}
              aoEscolher={setFamilia}
            />
          </div>
        )}
        {!base && <CartaoDaBase />}
        {naParede.length ? (
          <ul class="ganchos">
            {naParede.map((m) => {
              const nivel = nivelMostrado(p, m.id);
              return (
                <li key={m.id}>
                  <a href={`#/manobra?id=${m.id}`}>
                    <div class="pendurado">
                      <Shape id={m.id} nome={m.curto ?? m.name} nivel={nivel} preguicoso />
                    </div>
                    <span class="gancho-nome">
                      {m.curto ?? m.name}
                      {favs.includes(m.id) && <Icone nome="estrela" tamanho={14} />}
                    </span>
                    <span class="so-leitor">
                      {favs.includes(m.id) && ', favorita'}, {NIVEIS[nivel]}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <div class="nada">
            <h3>Nenhum shape com esse nome</h3>
            <p>Tente só um pedaço, como “slide” ou “180”.</p>
            <button class="calmo" onClick={limpa}>
              Ver a parede toda
            </button>
          </div>
        )}
      </div>
      <Hoje />
    </main>
  );
}
