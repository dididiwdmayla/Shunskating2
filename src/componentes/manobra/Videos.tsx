import { useEffect, useRef, useState } from 'preact/hooks';
import { videos, type Variacao, type Video } from '../../guardar/dados';
import { abreVideo, apagaVideo, guardaVideo } from '../../guardar/videos';
import { Escolhas } from '../Escolhas';
import { Icone } from '../Icone';
import { Vazio } from '../Vazio';

const VELOCIDADES = [
  { id: '1', nome: '1×' },
  { id: '0.5', nome: '0,5×' },
  { id: '0.25', nome: '0,25×' },
] as const;
type Velocidade = (typeof VELOCIDADES)[number]['id'];
const QUADRO = 1 / 30;

const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const peso = (b: number) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace('.', ',')} MB`);
const duracao = (s: number | null) => (s && isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '');

const medeDuracao = (arquivo: Blob) =>
  new Promise<number | null>((ok) => {
    const v = document.createElement('video'), url = URL.createObjectURL(arquivo);
    const fim = (s: number | null) => {
      clearTimeout(limite);
      URL.revokeObjectURL(url);
      ok(s !== null && isFinite(s) ? s : null);
    };
    const limite = setTimeout(() => fim(null), 4000);
    v.preload = 'metadata';
    v.onloadedmetadata = () => fim(v.duration);
    v.onerror = () => fim(null);
    v.src = url;
  });

function Tocador({ video, variacao }: { video: Video; variacao: Variacao }) {
  const el = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState(''), [erro, setErro] = useState(''), [velocidade, setVelocidade] = useState<Velocidade>('1');
  const [tocando, setTocando] = useState(false), [certeza, setCerteza] = useState(false);
  useEffect(() => {
    let u = '', vivo = true;
    abreVideo(video.id).then(
      (b) => {
        if (vivo) setUrl((u = URL.createObjectURL(b)));
      },
      () => vivo && setErro('O arquivo deste vídeo não está mais no aparelho.'),
    );
    return () => {
      vivo = false;
      URL.revokeObjectURL(u);
    };
  }, [video.id]);
  useEffect(() => {
    if (el.current) el.current.defaultPlaybackRate = el.current.playbackRate = Number(velocidade);
  }, [velocidade, url]);
  const anda = (q: number) => {
    const v = el.current!;
    v.pause();
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + q * QUADRO));
  };
  const apaga = () => apagaVideo(variacao, video.id).catch(() => setErro('Não deu para apagar. Feche o app e tente de novo.'));
  return (
    <li class="meu-video">
      <p class="miudo">{[dia(video.addedAt), duracao(video.durationSec), peso(video.sizeBytes || 0)].filter(Boolean).join(', ')}</p>
      {url && (
        <>
          <video
            ref={el}
            src={`${url}#t=0.05`}
            controls
            playsInline
            preload="metadata"
            onPlay={() => setTocando(true)}
            onPause={() => setTocando(false)}
            onError={() => setErro('Este vídeo não abre neste navegador.')}
          />
          <Escolhas nome="Velocidade" opcoes={[...VELOCIDADES]} valor={velocidade} aoEscolher={setVelocidade} />
          <div class="escolhas">
            <button type="button" aria-label="Quadro anterior" onClick={() => anda(-1)}>
              <Icone nome="quadroAntes" />
            </button>
            <button type="button" aria-label={tocando ? 'Pausar' : 'Rodar'} onClick={() => (tocando ? el.current!.pause() : void el.current!.play().catch(() => {}))}>
              <Icone nome={tocando ? 'pausar' : 'tocar'} />
            </button>
            <button type="button" aria-label="Próximo quadro" onClick={() => anda(1)}>
              <Icone nome="quadroDepois" />
            </button>
          </div>
        </>
      )}
      {erro && <p class="erro">{erro}</p>}
      {certeza ? (
        <div class="escolhas">
          <button type="button" class="erro" onClick={apaga}>
            Apagar de vez
          </button>
          <button type="button" onClick={() => setCerteza(false)}>
            Deixar
          </button>
        </div>
      ) : (
        <button type="button" class="discreto" onClick={() => setCerteza(true)}>
          Apagar este vídeo
        </button>
      )}
    </li>
  );
}

/** Os vídeos da própria pessoa. Ficam só no aparelho. */
export default function Videos({ variacao }: { variacao: Variacao }) {
  const [guardando, setGuardando] = useState(false), [erro, setErro] = useState('');
  const lista = [...videos(variacao)].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const recebe = async (e: Event & { currentTarget: HTMLInputElement }) => {
    const campo = e.currentTarget, arquivo = campo.files?.[0];
    if (!arquivo) return;
    setErro('');
    setGuardando(true);
    try {
      await guardaVideo(variacao, arquivo, await medeDuracao(arquivo));
      void navigator.storage?.persist?.();
    } catch {
      setErro('O vídeo não coube no aparelho. Apague um antigo ou grave um mais curto.');
    }
    setGuardando(false);
    campo.value = '';
  };
  return (
    <div class="pilha">
      {lista.length ? (
        <ul class="meus-videos">
          {lista.map((v) => (
            <Tocador key={v.id} video={v} variacao={variacao} />
          ))}
        </ul>
      ) : (
        <Vazio cena="sem-video" titulo="Nenhum vídeo ainda" texto="Grave uma tentativa e veja em câmera lenta onde ela escapa. Fica só no seu aparelho." />
      )}
      {erro && <p class="erro">{erro}</p>}
      {guardando && <p aria-live="polite">Guardando o vídeo</p>}
      <div class="dois">
        <label class="calmo">
          <Icone nome="camera" tamanho={20} />
          Gravar
          <input class="so-leitor" type="file" accept="video/*" capture="environment" disabled={guardando} onChange={recebe} />
        </label>
        <label class="calmo">
          Escolher vídeo
          <input class="so-leitor" type="file" accept="video/*" disabled={guardando} onChange={recebe} />
        </label>
      </div>
    </div>
  );
}
