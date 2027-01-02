import { useEffect, useRef, useState } from 'preact/hooks';
import { camadas } from '../nucleo/niveis';
import { arquivo, coresDe, temTintas, trazTintas } from './tintas';
import './Shape.css';

const CONTORNO = 'M0 128C0 48 42 0 120 0S240 48 240 128V802C240 882 198 930 120 930S0 882 0 802Z';
const FUROS = [98, 142].flatMap((x) => [172, 224, 706, 758].map((y) => [x, y]));

/** O recorte, usado por todos os shapes. Fica uma vez só na página. */
export const RecorteDoShape = () => (
  <svg class="so-leitor" width="0" height="0" aria-hidden="true">
    <defs>
      <clipPath id="recorte" clipPathUnits="objectBoundingBox">
        <path d={CONTORNO} transform="scale(.0041666667 .0010752688)" />
      </clipPath>
      <path id="shape" d={CONTORNO} />
      <g id="veios" fill="none" stroke="var(--veio)" stroke-width="3">
        <path d="M34 0C22 260 52 420 36 930M78 0C92 210 62 520 82 930M128 0C112 300 142 560 120 930M170 0C186 240 158 620 176 930M212 0C200 330 224 610 206 930" />
      </g>
      <g id="furos" fill="var(--preto)">
        {FUROS.map(([cx, cy]) => (
          <circle cx={cx} cy={cy} r="4.500" />
        ))}
      </g>
    </defs>
  </svg>
);

function Tintas({ id, nivel }: { id: string; nivel: number }) {
  return (
    <>
      {nivel >= 5 && <div class="shape-fundo" style={{ background: `var(--${coresDe(id).fundo})` }} />}
      {camadas(nivel).map((t) => (
        <img key={t} src={arquivo(id, t)} alt="" draggable={false} />
      ))}
      {nivel >= 5 && (
        <svg viewBox="0 0 240 930">
          <path d="M30 0H110L0 420V120ZM150 0H175L0 640V540Z" fill="var(--branco)" opacity=".22" />
        </svg>
      )}
    </>
  );
}

interface Props {
  id: string;
  nome: string;
  nivel: number;
  /** Só baixa as tintas quando o shape chega perto da tela. */
  preguicoso?: boolean;
  /** Nível de antes: o rodo desce e imprime a tinta nova. */
  imprimeDe?: number | null;
  aoImprimir?: () => void;
}

/** O shape de uma manobra, com as tintas do nível dela. */
export function Shape({ id, nome, nivel, preguicoso, imprimeDe = null, aoImprimir }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [, chegou] = useState(0);
  const [falhou, setFalhou] = useState(false);
  const pronto = temTintas(id, nivel);

  useEffect(() => {
    setFalhou(false);
    if (temTintas(id, nivel)) return;
    let vivo = true;
    const traz = () => trazTintas(id, nivel).then(() => vivo && chegou((n) => n + 1), () => vivo && setFalhou(true));
    if (!preguicoso || !caixa.current) {
      void traz();
      return () => void (vivo = false);
    }
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olho.disconnect();
      void traz();
    }, { rootMargin: '500px' });
    olho.observe(caixa.current);
    return () => {
      vivo = false;
      olho.disconnect();
    };
  }, [id, nivel, preguicoso]);

  const imprimindo = imprimeDe !== null && pronto;
  return (
    <div class={`shape${pronto || falhou ? '' : ' shape-espera'}`} ref={caixa} aria-hidden="true">
      <svg class="shape-sombra" viewBox="0 0 240 930">
        <use href="#shape" />
      </svg>
      <div class="shape-corpo">
        <svg viewBox="0 0 240 930">
          <use href="#veios" />
        </svg>
        {falhou && !pronto ? (
          <span class="shape-nome forte">{nome}</span>
        ) : imprimindo ? (
          <>
            <Tintas id={id} nivel={imprimeDe} />
            <div class="shape-passa">
              <div class="shape-madeira" />
              <svg viewBox="0 0 240 930">
                <use href="#veios" />
              </svg>
              <Tintas id={id} nivel={nivel} />
            </div>
            <div class="shape-rodo" onAnimationEnd={aoImprimir} />
          </>
        ) : (
          pronto && <Tintas id={id} nivel={nivel} />
        )}
        <svg viewBox="0 0 240 930">
          <use href="#furos" />
        </svg>
      </div>
    </div>
  );
}
