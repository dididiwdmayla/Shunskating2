# Fichas da arte, v3

Gerada pelo dono no ChatGPT em 01/01/2027 (30 folhas) e recortada pela coordenação. Tudo em `public/arte/`. Cores acertadas para a paleta do app. Nenhum arquivo tem texto.

## Shapes: `shapes/<id>/{preto,vermelho,cor,branco}.svg`

- **Quadro:** 240 x 930, igual nos quatro, com o nose no alto. Empilhe sem ajustar posição.
- **Ordem, de baixo para cima:** madeira `#DFB98A`, fundo (só no nível 5), branco, cor, vermelho, preto. Cada tinta entra um pouco por baixo das de cima, sem fresta.
- **`shapes.json`:** família, cor da quarta tinta e cor do fundo do nível 5.
- O recorte, os furos, a sombra dura e o verniz são do app.
- **Peso:** os 120 arquivos somam uns 770 KB, 300 KB compactados.

| Id | Desenho | Quarta tinta |
|---|---|---|
| `ollie` | sapo saltando | amarelo |
| `shove-it` | arraia com a cauda em espiral | amarelo |
| `varial` | caranguejo com uma garra enorme | amarelo |
| `fs-180` | águia girando | amarelo |
| `bs-180` | morcego de olhos fechados | amarelo |
| `kickflip` | jacaré torcido | amarelo |
| `heelflip` | burro dando coice para cima | amarelo |
| `varial-kickflip` | jacaré com garras de caranguejo | amarelo |
| `varial-heelflip` | burro em cima da arraia | amarelo |
| `tre-flip` | polvo em espiral | amarelo |
| `hardflip` | tigre no aro de fogo | amarelo |
| `bs-flip` | jacaré com asas de morcego | amarelo |
| `bs-heelflip` | burro com asa de morcego | amarelo |
| `bigspin` | dois peixes em redemoinho | amarelo |
| `double-kickflip` | jacaré de duas cabeças | amarelo |
| `double-heelflip` | dois burros espelhados | amarelo |
| `nollie-late-flip` | coruja e as fases da lua | amarelo |
| `noseslide` | cachorro com o focinho na borda | azul |
| `boardslide` | preguiça pendurada no cano | azul |
| `tailslide` | raposa com a cauda no alto | azul |
| `noseblunt` | tamanduá por cima da borda | azul |
| `50-50` | bonde em dois trilhos | verde |
| `nosegrind` | rinoceronte com o chifre no trilho | verde |
| `manual` | flamingo numa perna só | rosa |
| `ollie-manual` | sapo numa perna em cima do caixote | rosa |
| `ollie-nose-manual` | foca com a bola no focinho, no caixote | rosa |
| `casa` | olho com raio. Não é manobra: marca do app | amarelo |
| `gap` | gato saltando entre telhados. Para a escada do Gap | azul |
| `amigo` | dois cachorros e uma guia. Para amizades | verde |
| `novato` | pintinho de capacete. Para quem está começando | amarelo |

Ajustes feitos no recorte: os pés do flamingo e o caixote do sapo passaram para o vermelho; o capacete do pintinho também; a foca perdeu uma cauda solta que veio em cima da bola.

## Lugares: `lugares/*.webp`, 1024 x 1536

O quarto de cima é calmo, para o título. `bairro`, `pico-gap`, `pico-giro`, `pico-noseslide`, `pico-late-flip`, `pico-caixote`, `pico-estilo`, `abertura`.

No `bairro`, os seis pontos, em porcentagem da largura e da altura, de baixo para cima: rua lisa 30, 88; quadra 37, 71; pátio do caixote 75, 58; borda da praça 43, 48; estacionamento 69, 34; escadaria 85, 27.

O `pico-gap` é uma praça em perspectiva, com três escadas e canteiros. Serve de fundo. Os degraus do treino são desenhados pelo app, por cima.

## Peças com fundo transparente, em 2x

- **`oponentes/`:** `rookie`, `amador`, `tecnico`, `estiloso`, `durao`, `lendario`, `guh`, `peh`, `feh`, `wih`, com `-1` (espera) e `-2` (reage). Altura de uns 1900 px. `lendario-1` está sentado e é mais baixo: alinhe pela base, na mesma escala.
- **`objetos/`:** `caixote`, `borda`, `corrimao`, `escada-de-tres`, `rampa`, `meio-fio`, `cone`, `banco`, `truck`, `roda`, `rolamento`, `parafusos`, `lixa`, `chave`, `amortecedores`, `parafina`, `garrafa`, `celular-no-tripe`, `trena`, `capacete`, `joelheiras`, `gelo`, `vassoura`, `mochila`. Os de cimento têm a cor da parede: use sobre cartão branco ou cor.
- **`adesivos/`:** recorte branco em volta. `primeira-sessao`, `primeira-queda`, `dez-tentativas`, `pedagio-pago`, `pacto-cumprido`, `tres-seguidas`, `medo-medido`, `medo-baixou`, `degrau-novo`, `escada-completa`, `descanso`, `volta`, `gap`, `giro`, `noseslide`, `late-flip`, `caixote`, `estilo`, `amigo`, `role`, `testemunha`, `game-ganho`, `game-perdido`, `video`.
- **`dicas/`:** uma por seção, com o id da seção: `universais`, `hacks-mentais`, `manuais`, `late-tricks`, `gaps`, `medo`, `quedas`, `cuidados`. `avisos` (megafone) sobra.
- **`vazios/`:** `sem-amigos`, `sem-mensagens`, `sem-role`, `sem-internet`, `sem-video`, `fim-da-sessao`.
- **`marcas/`:** `ralado-nose`, `ralado-meio`, `ralado-tail`, `respingo`, `rodo`, `poeira`, `fita`, `alfinete`.

## Capas dos rolês: `roles/*.webp`, 820 x 616

`rua`, `pista`, `bowl`, `noite`, `campeonato`, `filmagem`. Ficam do lado direito do cartão. O nome do rolê vai do lado esquerdo, em fundo liso.

## Ícone: `icone/*.png`

`icone-32`, `icone-192`, `icone-512`, `icone-maskable-512` (com margem de segurança) e `icone-apple-180`.

## Skatista em 3D: `3d/skatista.glb`

Ver "O skatista" em `docs/referencia/LEIA.md`.
