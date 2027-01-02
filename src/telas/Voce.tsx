import { useRef, useState } from 'preact/hooks';
import { BASES } from '../conteudo/bases';
import catalogo from '../conteudo/catalogo.json';
import { Escolhas } from '../componentes/Escolhas';
import { Icone } from '../componentes/Icone';
import { usaDados } from '../componentes/usaDados';
import { checkBackup, exportAll, importAll } from '../guardar/backup';
import { comSom, mudaMovimentoReduzido, mudaPessoa, mudaSom, mudaTema, movimentoReduzido, pessoa, progresso, tema, type Tema } from '../guardar/dados';
import { contaPorNivel, NIVEIS } from '../nucleo/niveis';
import './Voce.css';

const IDS = catalogo.manobras.map((m) => m.id);
const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'aparelho', nome: 'Como o aparelho' },
  { id: 'dia', nome: 'Dia' },
  { id: 'noite', nome: 'Noite' },
];
const NO_ANTIGO = [
  { nome: 'Metas e linhas', href: '/antigo/#/metas' },
  { nome: 'Skatistas', href: '/antigo/#/skatistas' },
  { nome: 'Som', href: '/antigo/#/music' },
];

const Chave = ({ nome, texto, ligado, aoMudar }: { nome: string; texto: string; ligado: boolean; aoMudar: (v: boolean) => void }) => (
  <button type="button" class="chave" role="switch" aria-checked={ligado} onClick={() => aoMudar(!ligado)}>
    <span>
      <strong>{nome}</strong>
      <small>{texto}</small>
    </span>
    <i aria-hidden="true" />
  </button>
);

function Backup() {
  const campo = useRef<HTMLInputElement>(null);
  const [recado, setRecado] = useState(''), [espera, setEspera] = useState<unknown>(null);
  const baixa = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(exportAll(), null, 2)], { type: 'application/json' })), a = document.createElement('a');
    a.href = url;
    a.download = `shunskating-backup-${new Date().toLocaleDateString('sv')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setRecado('Backup baixado. Os vídeos ficam só no aparelho.');
  };
  const le = async (e: Event & { currentTarget: HTMLInputElement }) => {
    const alvo = e.currentTarget, arquivo = alvo.files?.[0];
    if (!arquivo) return;
    setRecado('');
    try {
      const conteudo: unknown = JSON.parse(await arquivo.text());
      if (!checkBackup(conteudo)) throw new Error('não serve');
      setEspera(conteudo);
    } catch {
      setRecado('Esse arquivo não é um backup do SHUNSKATING. Nada mudou.');
    }
    alvo.value = '';
  };
  return (
    <section class="cartao">
      <h2>Backup</h2>
      <p>Tudo fica só neste aparelho. Baixe o arquivo antes de trocar de celular.</p>
      {espera ? (
        <>
          <p>
            <strong>Trocar os dados daqui pelos do arquivo?</strong>
          </p>
          <div class="dois">
            <button
              class="calmo"
              type="button"
              onClick={() => {
                setRecado(importAll(espera) ? 'Dados restaurados.' : 'Não coube no aparelho. Ficou tudo como estava.');
                setEspera(null);
              }}
            >
              Trocar
            </button>
            <button class="calmo" type="button" onClick={() => setEspera(null)}>
              Deixar
            </button>
          </div>
        </>
      ) : (
        <div class="dois">
          <button class="acao" type="button" onClick={baixa}>
            Baixar
          </button>
          <button class="calmo" type="button" onClick={() => campo.current?.click()}>
            Restaurar
          </button>
        </div>
      )}
      <input ref={campo} type="file" accept="application/json,.json" hidden onChange={le} />
      <p class="miudo" aria-live="polite">
        {recado}
      </p>
    </section>
  );
}

export default function Voce() {
  usaDados();
  const conta = contaPorNivel(progresso(), IDS), maior = Math.max(...conta);
  return (
    <main class="voce">
      <div class="meio">
        <h1>Você</h1>
        <section class="cartao">
          <h2>Seus shapes</h2>
          <ul class="por-nivel">
            {conta
              .map((n, i) => ({ n, i }))
              .reverse()
              .map(({ n, i }) => (
                <li key={i}>
                  <span>{NIVEIS[i]}</span>
                  <i style={{ transform: `scaleX(${n / maior})` }} aria-hidden="true" />
                  <strong class="forte">{n}</strong>
                </li>
              ))}
          </ul>
        </section>
        <section class="cartao">
          <h2>Seu jeito</h2>
          <div>
            <h3>Base</h3>
            <div class="bases" role="group" aria-label="Base">
              {BASES.map((b) => (
                <button key={b.id} type="button" aria-pressed={pessoa().base === b.id} onClick={() => mudaPessoa({ base: b.id })}>
                  <strong>{b.nome}</strong>
                  <small>{b.texto}</small>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3>Tema</h3>
            <Escolhas nome="Tema" opcoes={TEMAS} valor={tema()} aoEscolher={mudaTema} />
          </div>
          <div>
            <Chave nome="Som" texto="Os efeitos do Game" ligado={comSom()} aoMudar={mudaSom} />
            <Chave nome="Menos movimento" texto="Sem animação. O 3D abre parado" ligado={movimentoReduzido()} aoMudar={mudaMovimentoReduzido} />
          </div>
        </section>
        <Backup />
        <section class="cartao atalhos">
          <h2>No app antigo</h2>
          <ul>
            {NO_ANTIGO.map((a) => (
              <li key={a.nome}>
                <a href={a.href}>
                  {a.nome}
                  <Icone nome="abre" tamanho={20} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
