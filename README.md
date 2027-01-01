# SHUNSKATING

> 瞬 · Diário de manobras em formato de zine. PWA em https://shunskatingoff.vercel.app

## Rodar

HTML, CSS e módulos ES, sem build e sem dependências. Sirva a pasta por HTTP (`file://` não funciona):

```bash
python3 -m http.server 8080
```

Testes (Node 22): `node --test`

## O que tem

- Catálogo com busca, filtros, favoritas e a frase da Cola em cada cartão.
- Tela da manobra: Cola primeiro (frase, erro, conserto, treino), lados FS/BS, stances Regular, Switch, Fakie e Nollie, progresso, anotações, marca-texto, links e vídeos próprios.
- Bomba de ideias, manobras históricas, Dicas.
- Game of S.K.A.T.E. contra bots.
- Metas diária, semanal e mensal, e sugestão do dia.
- Música com arquivos do aparelho.
- Skatistas: carimbo, QR e crews.
- Ajustes: backup, reduzir movimento e som.
- Funciona sem rede depois da primeira visita.

Próximos passos em `docs/ROADMAP.md`.

## Estrutura

```
index.html      casca
manifest.json   PWA
sw.js           offline (suba VERSION ao mudar o app)
css/            tokens, componentes e uma folha por tela
js/             app, roteador, storage, módulos
js/screens/     uma tela por arquivo
data/           manobras, Cola, dicas, bots (arquivo/ guarda textos antigos)
assets/         ícones, adesivos e texturas
tests/          node --test
```

## Dados

Tudo fica no aparelho: `localStorage` (só por `js/storage.js`) e IndexedDB para vídeos e músicas. O backup em Ajustes não leva vídeos nem músicas.

## Manobra nova

1. `data/tricks.json`: `id` (não muda depois de publicado), `name`, `category` (`flatground`, `slides`, `grinds`, `manuals`, `connected`), `difficulty` (1 a 5), `prerequisites`, `tags`.
2. `data/cola.json`: `"id"`, ou `"id|fs"` e `"id|bs"`, com `frase` (até 60 caracteres), `erro`, `conserto`, `treino`.
3. Rode `node --test` e suba `VERSION` em `sw.js`.

Direções (FS/BS, fakie, nollie): `docs/GLOSSARIO.md`.

---

*Feito por Pikyl · 2026 · 瞬*
