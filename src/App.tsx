import { useEffect, useState } from 'preact/hooks';
import { aoTerVersaoNova } from './atualizacao';
import { Icone, type NomeDoIcone } from './componentes/Icone';
import { RecorteDoShape } from './componentes/Shape';
import { Vazio } from './componentes/Vazio';
import { aoAvisar } from './guardar/chaves';
import type { Tela } from './nucleo/rotas';
import { usaRota } from './rota';
import './App.css';

const BARRA: { nome: string; icone: NomeDoIcone; href: string; telas: Tela[] }[] = [
  { nome: 'Parede', icone: 'parede', href: '#/parede', telas: ['parede', 'manobra'] },
  { nome: 'Game', icone: 'game', href: '/antigo/#/game', telas: [] },
  { nome: 'Dicas', icone: 'dicas', href: '#/dicas', telas: ['dicas'] },
  { nome: 'Você', icone: 'voce', href: '#/voce', telas: ['voce'] },
];

export function App() {
  const estado = usaRota();
  const [aviso, setAviso] = useState('');
  const [atualiza, setAtualiza] = useState<(() => void) | null>(null);

  useEffect(() => aoTerVersaoNova((f) => setAtualiza(() => f)), []);
  useEffect(() => {
    let relogio = 0;
    const para = aoAvisar((texto) => {
      setAviso(texto);
      clearTimeout(relogio);
      relogio = window.setTimeout(() => setAviso(''), 6000);
    });
    return () => {
      clearTimeout(relogio);
      para();
    };
  }, []);

  return (
    <>
      <RecorteDoShape />
      {estado?.Componente ? (
        <estado.Componente key={estado.tela} params={estado.params} />
      ) : estado?.falhou ? (
        <main class="meio espera">
          <Vazio cena="sem-internet" titulo="Esta tela não abriu" texto="Ela ainda não estava guardada no aparelho. Conecte e tente de novo.">
            <button class="acao" onClick={() => location.reload()}>
              Tentar de novo
            </button>
          </Vazio>
        </main>
      ) : (
        <main class="meio espera">{estado && <p class="forte abrindo">Abrindo</p>}</main>
      )}
      <nav class="barra" aria-label="Principal">
        {BARRA.map((b) => (
          <a key={b.nome} href={b.href} aria-current={estado && b.telas.includes(estado.tela) ? 'page' : undefined}>
            <Icone nome={b.icone} tamanho={26} />
            {b.nome}
          </a>
        ))}
      </nav>
      <div class="recados" aria-live="polite">
        {aviso && <p class="recado">{aviso}</p>}
        {atualiza && (
          <button class="recado" onClick={atualiza}>
            Versão nova. Toque para atualizar
          </button>
        )}
      </div>
    </>
  );
}
