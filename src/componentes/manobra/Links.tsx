import { useState } from 'preact/hooks';
import type { Manobra } from '../../conteudo/tipos';
import { links, poeLink, tiraLink, type Variacao } from '../../guardar/dados';
import { Icone } from '../Icone';

const nomeDoSite = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};
/** Aceita o endereço sem https e recusa o que não for página. */
const endereco = (texto: string) => {
  try {
    const u = new URL(/^[a-z]+:/i.test(texto) ? texto : `https://${texto}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch {
    return null;
  }
};

export function Links({ manobra: m, variacao }: { manobra: Manobra; variacao: Variacao }) {
  const [url, setUrl] = useState(''), [titulo, setTitulo] = useState(''), [erro, setErro] = useState('');
  const meus = links(variacao);
  // com os dois lados no catálogo, o primeiro é o BS e o outro é o FS
  const tutorial = m.hasSides && m.tutorialUrlAlt && variacao.lado === 'fs' ? m.tutorialUrlAlt : m.tutorialUrl;
  const poe = (e: Event) => {
    e.preventDefault();
    const certo = endereco(url.trim());
    if (!certo) return setErro('Isso não parece um link. Cole o endereço inteiro.');
    if (!poeLink(variacao, certo, titulo.trim())) return;
    setUrl('');
    setTitulo('');
    setErro('');
  };
  return (
    <div class="pilha">
      <ul class="links">
        {tutorial && (
          <li>
            <a href={tutorial} target="_blank" rel="noreferrer">
              <strong>Tutorial em vídeo</strong>
              <span>{nomeDoSite(tutorial)}</span>
            </a>
          </li>
        )}
        {meus.map((l) => (
          <li key={l.id ?? l.url}>
            {/* um backup pode trazer qualquer coisa aqui: só abre se for página */}
            <a href={endereco(l.url) ?? undefined} target="_blank" rel="noreferrer">
              <strong>{l.title === l.url ? nomeDoSite(l.url) : l.title}</strong>
              <span>{nomeDoSite(l.url)}</span>
            </a>
            <button type="button" aria-label={`Tirar o link ${l.title}`} onClick={() => tiraLink(variacao, l)}>
              <Icone nome="fechar" tamanho={18} />
            </button>
          </li>
        ))}
      </ul>
      <form class="pilha" onSubmit={poe} noValidate>
        <input type="url" aria-label="Endereço" placeholder="Cole um link" value={url} onInput={(e) => setUrl(e.currentTarget.value)} />
        {url && <input type="text" aria-label="Nome do link" placeholder="Nome, se quiser" value={titulo} onInput={(e) => setTitulo(e.currentTarget.value)} />}
        {erro && <p class="erro">{erro}</p>}
        {url && (
          <button class="calmo" type="submit">
            Guardar link
          </button>
        )}
      </form>
    </div>
  );
}
