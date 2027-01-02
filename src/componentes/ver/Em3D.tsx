import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { dica, formas, instantes, MANOBRAS, principal, type Lado } from '../../nucleo/movimento';
import type { Cena, Etapa, Modo } from '../cena/cena';
import { Escolhas } from '../Escolhas';
import { Icone } from '../Icone';
import { semMovimento } from '../usaDados';
import { ANGULOS, anguloDeEntrada, type IdDoAngulo } from './angulos';
import { pintaEstampa } from './estampa';
import { parada } from './parada';

const ETAPAS: { id: Etapa; nome: string }[] = [
  { id: 1, nome: 'Skate' },
  { id: 2, nome: 'Pernas' },
  { id: 3, nome: 'Corpo' },
];
const LENTA = 6500, NORMAL = 1700;

/** Quanto do skatista a pessoa pediu para ver. Vale de uma manobra para outra, até fechar o app. */
let pedida: Etapa = 1;

// o modelo do skatista, baixado uma vez só
let modelo: Promise<ArrayBuffer> | null = null;
const trazModelo = () =>
  (modelo ??= fetch('/arte/3d/skatista.glb')
    .then((r) => {
      if (!r.ok) throw new Error(`modelo: ${r.status}`);
      return r.arrayBuffer();
    })
    .catch((erro: unknown) => {
      modelo = null; // tenta de novo na próxima
      throw erro;
    }));

/** O instante em que se está no tempo t. */
function qualInstante(lista: readonly (readonly [number, ...unknown[]])[], t: number) {
  let i = 0;
  while (i + 1 < lista.length && lista[i + 1][0] <= t + 1e-6) i++;
  return i;
}

interface Props {
  id: string;
  lado: Lado;
  goofy: boolean;
  nivel: number;
  nome: string;
}

/** A manobra em 3D: só o skate, com as pernas ou com o corpo todo. Baixado quando a pessoa chega na seção. */
export default function Em3D({ id, lado, goofy, nivel, nome }: Props) {
  const tela = useRef<HTMLCanvasElement>(null), palco = useRef<HTMLDivElement>(null), barra = useRef<HTMLInputElement>(null);
  const cena = useRef<Cena | null>(null), t = useRef(0);
  const opcoes = useMemo(() => formas(id), [id]);
  const [escolhida, setForma] = useState<string>(opcoes[0].id);
  const forma = opcoes.find((f) => f.id === escolhida) ?? opcoes[0];
  const [estado, setEstado] = useState<'vindo' | 'pronto' | 'sem'>('vindo');
  const [atual, setAtual] = useState(0), [tocando, setTocando] = useState(!semMovimento()), [lenta, setLenta] = useState(true);
  const [etapa, setEtapa] = useState<Etapa>(pedida);
  const deCara = anguloDeEntrada(id, lado);
  const [angulo, setAngulo] = useState<IdDoAngulo | null>(deCara);
  const [modo, setModo] = useState<Modo>('corpo');

  const lista = useMemo(() => instantes(id, forma.id).map(([q, n]) => [q, n, dica(id, n, lado, forma.id)] as const), [id, lado, forma.id]);

  // o que o laço precisa saber, sem recomeçar a cada mudança
  const agora = useRef({ id, lado, goofy, forma: forma.id, lista, tocando, lenta });
  agora.current = { id, lado, goofy, forma: forma.id, lista, tocando, lenta };
  const desenha = () => {
    const a = agora.current, k = Math.min(1, t.current);
    cena.current?.desenha(a.id, k, a.lado, a.goofy, a.forma);
    setAtual(qualInstante(a.lista, k));
    if (barra.current) barra.current.value = String(k * 1000);
  };

  // nasce uma vez e roda só quando está visível
  useEffect(() => {
    let vivo = true, quadro = 0, antes = 0, visivel = false, mudava = false;
    const anda = (h: number) => {
      const passou = antes ? Math.min(60, h - antes) : 0, a = agora.current, muda = cena.current!.mudando();
      antes = h;
      if (a.tocando) {
        t.current += passou / (a.lenta ? LENTA : NORMAL);
        if (t.current > 1.1) t.current = 0;
      }
      // parada, só redesenha enquanto troca de etapa, e uma vez mais para assentar
      if (a.tocando || muda || mudava) desenha();
      mudava = muda;
      quadro = requestAnimationFrame(anda);
    };
    const liga = () => {
      cancelAnimationFrame(quadro);
      antes = 0;
      if (cena.current && visivel && !document.hidden) quadro = requestAnimationFrame(anda);
    };
    const olho = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      liga();
    });
    const medida = new ResizeObserver(([e]) => {
      if (!e.contentRect.width) return;
      cena.current?.tamanho(e.contentRect.width, e.contentRect.height);
      desenha();
    });
    const caiu = (e: Event) => {
      e.preventDefault();
      if (vivo) setEstado('sem');
    };
    const canvas = tela.current!;
    canvas.addEventListener('webglcontextlost', caiu);
    document.addEventListener('visibilitychange', liga);
    import('../cena/cena')
      .then((m) => {
        if (!vivo) return;
        const c = m.criaCena(canvas);
        cena.current = c;
        setEstado('pronto');
        medida.observe(palco.current!);
        olho.observe(palco.current!);
        // o modelo só vem depois que o skate já está na tela. Até lá, o corpo é o feito em código
        requestAnimationFrame(() =>
          setTimeout(() => {
            if (!vivo) return;
            trazModelo().then(
              (glb) => {
                if (!vivo) return;
                c.modelo(glb);
                desenha();
              },
              (e: unknown) => console.warn('[3d] ficou o corpo feito em código', e),
            );
          }, 0),
        );
      })
      .catch((e: unknown) => {
        console.warn('[3d] ficou na imagem parada', e);
        if (vivo) setEstado('sem');
      });
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
      olho.disconnect();
      medida.disconnect();
      canvas.removeEventListener('webglcontextlost', caiu);
      document.removeEventListener('visibilitychange', liga);
      cena.current?.solta();
      cena.current = null;
    };
  }, []);

  const mostra = (e: Etapa) => setEtapa(e);
  const pede = (e: Etapa) => {
    pedida = e;
    mostra(e);
  };
  const jaMostrada = useRef(false);
  useEffect(() => {
    if (!cena.current) return;
    cena.current.etapa(etapa, !jaMostrada.current || semMovimento());
    jaMostrada.current = true;
    if (!agora.current.tocando) desenha();
  }, [etapa, estado]);

  const olhaDe = (a: IdDoAngulo) => {
    setAngulo(a);
    if (a === 'cima' || a === 'pes') setEtapa((e) => (e === 1 ? 2 : e));
  };
  // outra manobra ou outro lado: volta ao ângulo de abertura e à etapa que a pessoa pediu
  useEffect(() => {
    setAngulo(deCara);
    setEtapa(forma.erro ? 3 : pedida);
  }, [id, deCara]);
  useEffect(() => {
    t.current = semMovimento() ? principal(id, forma.id) : 0;
  }, [id, lado, forma.id]);
  useEffect(() => {
    if (!cena.current || !angulo) return;
    const a = ANGULOS.find((x) => x.id === angulo)!, { vista } = cena.current;
    // no kickflip e nos parecidos, o pé da frente trabalha do lado do calcanhar
    const yaw = angulo === 'pes' && (MANOBRAS[id].flip ?? 0) > 0 ? 158 : a.yaw;
    // goofy é o espelho: de lado, a câmera passa para o outro lado
    vista.yaw = goofy && angulo !== 'tras' && angulo !== 'cima' ? -yaw : yaw;
    vista.alto = a.alto;
    vista.modo = a.modo;
    setModo(a.modo);
  }, [angulo, goofy, estado, id]);
  useEffect(desenha, [id, lado, goofy, forma.id, angulo, estado]);
  useEffect(() => {
    let vale = true;
    const c = cena.current;
    if (c) void pintaEstampa(c, id, Math.max(1, nivel), () => vale).then(() => vale && desenha());
    return () => void (vale = false);
  }, [id, nivel, estado]);

  const vaiPara = (q: number) => {
    t.current = q;
    setTocando(false);
    agora.current.tocando = false;
    desenha();
  };

  // arrastar olha de outro lado; um toque curto passa para a próxima etapa
  const dedo = useRef<{ x: number; y: number; deX: number; deY: number; quando: number } | null>(null);
  const arrasta = (e: PointerEvent) => {
    const c = cena.current, d = dedo.current;
    if (!d || !c) return;
    // o tremor de um toque não gira a câmera
    if (Math.hypot(e.clientX - d.deX, e.clientY - d.deY) <= 9 && d.x === d.deX && d.y === d.deY) return;
    c.vista.yaw -= (e.clientX - d.x) * 0.5;
    c.vista.alto = Math.max(-4, Math.min(86, c.vista.alto + (e.clientY - d.y) * 0.35));
    d.x = e.clientX;
    d.y = e.clientY;
    if (angulo) setAngulo(null);
    if (!agora.current.tocando) desenha();
  };
  const solta = (e: PointerEvent) => {
    const d = dedo.current;
    dedo.current = null;
    if (d && e.timeStamp - d.quando <= 350 && d.x === d.deX && d.y === d.deY && Math.hypot(e.clientX - d.deX, e.clientY - d.deY) <= 9)
      pede(((etapa % 3) + 1) as Etapa);
  };

  const escolheForma = opcoes.length > 1 && (
    <Escolhas
      nome="Forma de mandar"
      classe="ver-formas"
      opcoes={opcoes.map((f) => ({ id: f.id as string, nome: f.nome, classe: f.erro ? 'da-errado' : '' }))}
      valor={forma.id}
      aoEscolher={(f) => {
        setForma(f);
        if (opcoes.find((x) => x.id === f)?.erro) mostra(3);
        setTocando(!semMovimento());
      }}
    />
  );

  if (estado === 'sem')
    return (
      <>
        <div class="palco">
          <img class={goofy ? 'espelho' : ''} src={parada(id, lado)} alt={nome} />
        </div>
        {escolheForma}
        <p class="ver-aviso">Este aparelho não abriu o 3D. Os instantes ficam em texto.</p>
        <ol class="ver-lista">
          {lista.map(([, n, d]) => (
            <li key={n}>
              <strong class="forte">{n}</strong>
              {d}
            </li>
          ))}
        </ol>
      </>
    );

  const [, instante, texto] = lista[atual] ?? lista[0];
  return (
    <>
      <div class="palco">
        <div
          ref={palco}
          class="palco-3d"
          data-etapa={etapa}
          data-pronto={estado === 'pronto' || undefined}
          onPointerDown={(e) => {
            dedo.current = { x: e.clientX, y: e.clientY, deX: e.clientX, deY: e.clientY, quando: e.timeStamp };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={arrasta}
          onPointerUp={solta}
          onPointerCancel={() => (dedo.current = null)}
        >
          <canvas ref={tela} role="img" aria-label={`${nome} em 3D. Arraste para olhar de outro lado. Toque para mostrar as pernas e depois o corpo todo.`} />
          {estado === 'vindo' && <img class={goofy ? 'espelho' : ''} src={parada(id, lado)} alt="" />}
        </div>
        <p class="palco-instante forte">{instante}</p>
        {etapa > 1 && (
          <p class="palco-legenda">
            <span class="pe-da-frente">Pé da frente</span>
            <span class="pe-de-tras">Pé de trás</span>
            {modo === 'cima' && etapa === 3 && <span class="ombros">Ombros</span>}
          </p>
        )}
        <div class="palco-etapas" role="group" aria-label="Quanto do skatista aparece">
          {ETAPAS.map((e) => (
            <button key={e.id} type="button" aria-pressed={e.id === etapa} onClick={() => pede(e.id)}>
              {e.nome}
            </button>
          ))}
        </div>
      </div>
      {escolheForma}
      <p class="ver-dica">{texto}</p>
      <div class="ver-instantes" role="group" aria-label="Instantes">
        {lista.map(([q, n], i) => (
          <button key={n} type="button" aria-current={i === atual ? 'step' : undefined} onClick={() => vaiPara(Math.min(1, q + 0.03))}>
            {n}
          </button>
        ))}
      </div>
      <input
        ref={barra}
        type="range"
        min="0"
        max="1000"
        step="1"
        defaultValue="0"
        aria-label="Momento da manobra"
        onInput={(e) => vaiPara(Number(e.currentTarget.value) / 1000)}
      />
      <div class="ver-controles">
        <button
          class="ver-tocar"
          type="button"
          onClick={() => {
            if (!tocando && t.current >= 1) t.current = 0;
            setTocando(!tocando);
          }}
        >
          <Icone nome={tocando ? 'pausar' : 'tocar'} tamanho={20} />
          {tocando ? 'Pausar' : 'Rodar'}
        </button>
        <button class="ver-lenta" type="button" aria-pressed={lenta} onClick={() => setLenta(!lenta)}>
          Câmera lenta
        </button>
      </div>
      <Escolhas<IdDoAngulo | ''>
        nome="De onde olhar"
        classe="ver-angulos"
        opcoes={ANGULOS}
        valor={angulo ?? ''}
        aoEscolher={(a) => a && olhaDe(a)}
      />
    </>
  );
}
