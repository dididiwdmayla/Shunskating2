# SHUNSKATING · regras

## Antes e depois
- Antes de começar, ler `docs/ROADMAP.md` e a última rodada em `docs/rodadas/`.
- No fim, criar `docs/rodadas/AAAA-MM-DD-assunto.md`, com até 40 linhas: feito, faltou, decisões, pendências.

## Código
- Vite, TypeScript estrito e Preact. Única biblioteca visual: `three`. Nenhuma de componentes, ícones ou animação.
- `src/nucleo/` é puro e testado. `src/conteudo/` só tem dado. Tela não fala com `localStorage` direto: só `src/guardar/`.
- Cada tela é um pedaço carregado só quando abre. O 3D e o modelo ficam fora da primeira visita.
- `public/antigo/` é o app anterior. Só recebe conserto, até cada tela ganhar versão nova.

## Dados do usuário
- Ids de manobra e chaves `shun_v2.*` não mudam de nome nem de formato. Dado novo entra em `shun_v3.*`.
- Nenhum segredo no repositório nem no navegador.

## Texto
- Texto de manobra segue `docs/GLOSSARIO.md`. Frase da Cola até 60 caracteres.
- Nenhuma frase atribuída a pessoa real sem fonte.

## Imagem e movimento
- Movimento de manobra é desenhado pelo app. Imagem ou vídeo gerado nunca ensina movimento.
- Nenhum texto, marca ou pessoa real dentro de imagem.
- Zero emoji. Ícone é SVG próprio.
- Cor literal só em `src/tema/tokens.css` e nos SVG da arte.
- Animar só `transform`, `opacity` e recorte. Respeitar movimento reduzido.

## Tela
- Uma ação principal por tela. Nada rola para o lado, fora tabela e fileira de filtros.
- Toque de 44 px ou mais. Letra de leitura com 16 px ou mais, nada abaixo de 13 px.

## Testes
- `npm test` (núcleo, dados, memória) e `npm run e2e` (percurso, offline, larguras, contraste, pés).
- A medida dos pés não passa de 43. Capturas em 390 × 844, olhadas de verdade.

## Git e relatório
- Sempre branch e PR. Commits em português, dizendo o resultado.
- Relatório final curto: feito, faltou ou adiado, decisões a conferir, riscos, como ver, próximo passo.
