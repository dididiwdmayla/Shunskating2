# SHUNSKATING

Treino de skate em português do Brasil. Cada manobra é um shape na parede, que ganha tinta conforme você evolui.
No ar em https://shunskatingoff.vercel.app

## Rodar

Node 22.

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # confere os tipos e gera dist/
npm run preview   # serve dist/, com o offline
npm test          # Vitest: núcleo, dados e memória
npm run e2e       # Playwright: percurso, offline, larguras, contraste e pés
```

## Pastas

```
src/nucleo/       regras puras: níveis, tintas, rota, hoje, movimento
src/conteudo/     só dados: catálogo, Cola, textos, ideias, dicas
src/guardar/      única porta para localStorage e IndexedDB
src/telas/        Abertura, Parede, Manobra, Dicas, Você
src/componentes/  shape, ícones, cena 3D
src/tema/         cores e letras
src/sw.ts         offline
public/arte/      shapes, lugares, modelo 3D e imagens paradas
public/antigo/    o app anterior: Game, Metas, Linhas, Skatistas e Som
ferramentas/      geram arquivos da arte
tests/            unitários, e2e e apoio
```

## Dados

Tudo fica no aparelho. O app novo e o antigo leem e gravam as mesmas chaves `shun_v2.*`. O novo acrescenta `shun_v3.pessoa` e `shun_v3.tema`. O backup, em Você, não leva vídeos nem músicas.

## Manobra nova

1. `src/conteudo/catalogo.json` e `cola.json`. O `id` não muda depois de publicado.
2. Arte em `public/arte/shapes/<id>/`, com as medidas de `docs/arte/fichas-arte-v3.md`.
3. Movimento em `src/nucleo/movimento.ts`. Depois, `node ferramentas/paradas.mjs` refaz as imagens paradas.
4. `npm test` e `npm run e2e`.

Direções (FS/BS, fakie, nollie): `docs/GLOSSARIO.md`. Próximos passos: `docs/ROADMAP.md`.

---

*Feito por Pikyl · 2026 · 瞬*
