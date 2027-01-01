# SHUNSKATING · regras

## Código
- App estático: HTML, CSS e módulos ES. Sem build e sem framework. Biblioteca nova só quando o prompt pedir.
- Antes de começar, ler `docs/ROADMAP.md` e a última rodada em `docs/rodadas/`.
- No fim, criar `docs/rodadas/AAAA-MM-DD-assunto.md`, até 40 linhas: feito, faltou, decisões, pendências.

## Dados do usuário
- `localStorage` só por `js/storage.js`.
- Chave publicada não muda de nome nem de formato sem migração que preserve o progresso.
- Ids de manobra publicados não mudam.

## Texto
- Texto de manobra segue o "Glossário de direções" em `docs/GLOSSARIO.md`.
- Cola: frase até 60 caracteres, português do Brasil, direta, sem palavrório.
- Nenhuma frase atribuída a pessoa real sem link da fonte.

## Segurança
- Nenhum segredo no repositório nem no navegador.

## Tela
- Nada rola para o lado, fora tabela e fileira de filtros.
- Alvo de toque de pelo menos 44 px.
- Respeitar `prefers-reduced-motion`.

## Offline
- Mudou arquivo do app? Suba `VERSION` em `sw.js`. Arquivo novo entra na lista `SHELL`.

## Testes
- `node --test` nos módulos puros e nos dados.
- Capturas em 390 × 844, olhadas de verdade.

## Git e relatório
- Commits em português, dizendo o resultado. Sempre branch e PR.
- Relatório final curto: feito, faltou ou adiado, decisões a conferir, riscos, como ver, próximo passo.
