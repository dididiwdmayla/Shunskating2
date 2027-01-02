import { render } from 'preact';
import './tema/tokens.css';
import './tema/base.css';
import { App } from './App';
import { ligaOffline } from './atualizacao';
import { aoMudar, mudou } from './guardar/chaves';
import { movimentoReduzido, tema } from './guardar/dados';

const noite = matchMedia('(prefers-color-scheme: dark)');
function vesteATela() {
  const raiz = document.documentElement, escolhido = tema();
  raiz.dataset.tema = escolhido === 'noite' || (escolhido !== 'dia' && noite.matches) ? 'noite' : 'dia';
  raiz.classList.toggle('movimento-reduzido', movimentoReduzido());
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(raiz).getPropertyValue('--fundo').trim());
}
vesteATela();
aoMudar(vesteATela);
noite.addEventListener('change', vesteATela);
// o app antigo grava nas mesmas chaves: confere ao voltar dele, na mesma aba ou em outra
addEventListener('storage', mudou);
addEventListener('pageshow', (e) => e.persisted && mudou());

render(<App />, document.getElementById('app')!);
ligaOffline();
