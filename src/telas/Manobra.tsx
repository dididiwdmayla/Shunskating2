import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import catalogo from '../conteudo/catalogo.json';
import colaJson from '../conteudo/cola.json';
import posturasJson from '../conteudo/posturas.json';
import type { Cola, LadoId, Manobra as TipoManobra, Postura } from '../conteudo/tipos';
import { Escolhas } from '../componentes/Escolhas';
import { Icone } from '../componentes/Icone';
import { Links } from '../componentes/manobra/Links';
import { Notas } from '../componentes/manobra/Notas';
import { Recolhido } from '../componentes/Recolhido';
import { Shape } from '../componentes/Shape';
import { trazTintas } from '../componentes/tintas';
import { semMovimento, usaDados } from '../componentes/usaDados';
import { LADOS, VerManobra } from '../componentes/ver/VerManobra';
import { alternaFavorita, chaveInteira, favoritas, links, mudaNivel, nivelDe, nota, pessoa, progresso, videos, type Variacao } from '../guardar/dados';
import { vizinhas } from '../nucleo/catalogo';
import { chaveDaVariacao, comoNivel, NIVEIS, TINTAS, type Nivel } from '../nucleo/niveis';
import type { PropsDaTela } from '../rota';
import './Manobra.css';

const MANOBRAS = catalogo.manobras as TipoManobra[];
const COLAS = colaJson.colas as unknown as Record<string, Cola>;
const POSTURAS = posturasJson as Record<Postura, { nome: string; nota?: string }>;
const ORDEM = Object.keys(POSTURAS) as Postura[];

/** Uma parte que só é baixada quando abre. */
function SobDemanda<P extends object>({ traz, ...props }: { traz: () => Promise<{ default: ComponentType<P> }> } & P) {
  const [Peca, setPeca] = useState<ComponentType<any> | null>(null), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    traz().then((m) => setPeca(() => m.default), () => setFalhou(true));
  }, []);
  if (falhou) return <p>Isto ainda não está guardado no aparelho. Conecte e abra de novo.</p>;
  return Peca ? <Peca {...props} /> : <p class="apagado">Abrindo</p>;
}

/** Largura aproximada de uma palavra no título, em relação ao tamanho da letra. */
const largura = (palavra: string) => [...palavra].reduce((s, l) => s + (/[il]/.test(l) ? 0.24 : /[tf-]/.test(l) ? 0.3 : /[mw]/i.test(l) ? 0.62 : 0.44), 0.06);

/** Abre no lado em que a pessoa está mais longe. Sem nada marcado, no FS. */
function ladoDeEntrada(id: string): LadoId {
  const p = progresso()[id] ?? {}, maior = (l: LadoId) => Math.max(0, ...ORDEM.map((o) => comoNivel(p[chaveDaVariacao(o, l)])));
  return maior('bs') > maior('fs') ? 'bs' : 'fs';
}

function Nivelador({ nivel, aoMudar }: { nivel: Nivel; aoMudar: (n: Nivel) => void }) {
  const [corrige, setCorrige] = useState(false);
  return (
    <div class="nivelador">
      {nivel < 5 && (
        <button class="acao" type="button" onClick={() => aoMudar((nivel + 1) as Nivel)}>
          Subir de nível
        </button>
      )}
      {nivel > 0 &&
        (corrige ? (
          <div class="escolhas">
            <button
              type="button"
              onClick={() => {
                aoMudar((nivel - 1) as Nivel);
                setCorrige(false);
              }}
            >
              Descer para “{NIVEIS[nivel - 1]}”
            </button>
            <button type="button" onClick={() => setCorrige(false)}>
              Deixar
            </button>
          </div>
        ) : (
          <button class="discreto" type="button" onClick={() => setCorrige(true)}>
            Corrigir o nível
          </button>
        ))}
    </div>
  );
}

function UmaManobra({ m }: { m: TipoManobra }) {
  usaDados();
  const [lado, setLado] = useState<LadoId>(() => ladoDeEntrada(m.id));
  const [postura, setPostura] = useState<Postura>('regular'), [escolhendo, setEscolhendo] = useState(false);
  const [imprimeDe, setImprimeDe] = useState<number | null>(null);
  const v: Variacao = { id: m.id, postura, lado: m.hasSides ? lado : undefined }, chave = chaveInteira(v);
  const nivel = nivelDe(v), cola = COLAS[m.hasSides ? `${m.id}|${lado}` : m.id], favorita = favoritas().includes(m.id);
  const nome = m.curto ?? m.name, maior = Math.max(...nome.split(' ').map(largura));
  const { anterior, proxima } = vizinhas(MANOBRAS, m.id);

  // outra variação é outro shape: troca sem rodo
  useEffect(() => setImprimeDe(null), [chave]);
  // a próxima tinta já fica no aparelho, para o rodo descer na hora do toque
  useEffect(() => void trazTintas(m.id, Math.min(5, nivel + 1)).catch(() => {}), [m.id, nivel]);

  const muda = async (para: Nivel) => {
    const de = nivel;
    if (para > de && !semMovimento()) await Promise.race([trazTintas(m.id, para).catch(() => {}), new Promise((ok) => setTimeout(ok, 600))]);
    if (mudaNivel(v, para)) setImprimeDe(para > de && !semMovimento() ? de : null);
  };
  const nNota = nota(v), nVideos = videos(v).length, nLinks = links(v).length;

  return (
    <main class="manobra">
      <section class="meio capa">
        <header class="capa-topo">
          <a class="redondo" href="#/parede" aria-label="Voltar para a parede">
            <Icone nome="voltar" />
          </a>
          <button
            class={`redondo${favorita ? ' ligado' : ''}`}
            type="button"
            aria-pressed={favorita}
            aria-label="Favorita"
            onClick={() => alternaFavorita(m.id)}
          >
            <Icone nome="estrela" />
          </button>
        </header>
        <div class="capa-texto">
          <h1 style={{ '--largura': maior }}>{nome}</h1>
          <p class="capa-frase">{cola?.frase}</p>
          {m.hasSides && <Escolhas nome="Lado" classe="lados" opcoes={LADOS} valor={lado} aoEscolher={setLado} />}
          {!m.noStanceVariations && !escolhendo && (
            <button class="capa-base" type="button" aria-expanded="false" onClick={() => setEscolhendo(true)}>
              Base: {POSTURAS[postura].nome}
              <Icone nome="abre" tamanho={18} />
            </button>
          )}
          <div class="capa-nivel">
            <p class="forte">{NIVEIS[nivel]}</p>
            <ol class="tintas" aria-label={`Nível ${nivel} de 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <li key={n} class={n <= nivel ? 'cheia' : ''} />
              ))}
            </ol>
            <p class="miudo">{nivel < 5 ? `Próxima tinta: ${TINTAS[nivel + 1]}` : 'Todas as tintas no shape'}</p>
          </div>
        </div>
        <div class="capa-shape">
          <Shape
            id={m.id}
            nome={nome}
            nivel={nivel}
            imprimeDe={imprimeDe}
            aoImprimir={() => {
              setImprimeDe(null);
              navigator.vibrate?.(18);
            }}
          />
        </div>
        {escolhendo && (
          <div class="capa-bases">
            <Escolhas
              nome="Base"
              opcoes={ORDEM.map((o) => ({ id: o, nome: POSTURAS[o].nome }))}
              valor={postura}
              aoEscolher={(o) => {
                setPostura(o);
                setEscolhendo(false);
              }}
            />
          </div>
        )}
        {POSTURAS[postura].nota && !escolhendo && <p class="capa-nota miudo">{POSTURAS[postura].nota}</p>}
        <Nivelador key={chave} nivel={nivel} aoMudar={muda} />
      </section>

      <VerManobra key={m.id} manobra={m} cola={cola} lado={lado} aoMudarLado={setLado} base={pessoa().base ?? 'regular'} nivel={nivel} />

      <div class="meio manobra-texto">
        {cola && (
          <>
            <dl class="cola">
              <div>
                <dt class="forte">Erro</dt>
                <dd>{cola.erro}</dd>
              </div>
              <div>
                <dt class="forte">Conserto</dt>
                <dd>{cola.conserto}</dd>
              </div>
              <div>
                <dt class="forte">Treino</dt>
                <dd>{cola.treino}</dd>
              </div>
            </dl>
            {cola.sintomas && (
              <section>
                <h2>Se acontecer isto</h2>
                <ul class="sintomas">
                  {cola.sintomas.map(([se, faz]) => (
                    <li key={se}>
                      <strong>{se}</strong>
                      <p>{faz}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {cola.passos && (
              <section>
                <h2>Passo a passo</h2>
                <ol class="passos">
                  {cola.passos.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ol>
              </section>
            )}
          </>
        )}
        <div class="recolhidos" key={chave}>
          {m.leitura && (
            <Recolhido titulo="Ler tudo">
              <SobDemanda traz={() => import('../componentes/manobra/LerTudo')} id={m.id} postura={postura} lado={v.lado} />
            </Recolhido>
          )}
          <Recolhido titulo="Minhas notas" extra={nNota ? 'tem nota' : undefined}>
            <Notas variacao={v} />
          </Recolhido>
          <Recolhido titulo="Meus vídeos" extra={nVideos ? String(nVideos) : undefined}>
            <SobDemanda traz={() => import('../componentes/manobra/Videos')} variacao={v} />
          </Recolhido>
          <Recolhido titulo="Links" extra={nLinks ? String(nLinks) : undefined}>
            <Links manobra={m} variacao={v} />
          </Recolhido>
          <Recolhido titulo="Ideias">
            <SobDemanda traz={() => import('../componentes/manobra/Ideias')} manobra={m} />
          </Recolhido>
        </div>
        {anterior && proxima && (
          <nav class="vizinhas" aria-label="Outras da mesma família">
            {[
              { q: 'Anterior', x: anterior },
              { q: 'Próxima', x: proxima },
            ].map(({ q, x }) => (
              <a key={q} href={`#/manobra?id=${x.id}`}>
                <span>{q}</span>
                <strong class="forte">{x.curto ?? x.name}</strong>
              </a>
            ))}
          </nav>
        )}
      </div>
    </main>
  );
}

export default function Manobra({ params }: PropsDaTela) {
  const m = MANOBRAS.find((x) => x.id === params.id);
  if (!m)
    return (
      <main class="meio espera">
        <div class="nao-achou">
          <h1>Essa manobra não existe</h1>
          <p>O endereço pode estar incompleto. Procure pelo nome na parede.</p>
          <a class="acao" href="#/parede">
            Ver a parede
          </a>
        </div>
      </main>
    );
  return <UmaManobra key={m.id} m={m} />;
}
