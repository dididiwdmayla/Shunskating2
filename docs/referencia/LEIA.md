# Referência visual

Aprovada pelo dono em 01/01/2027.

- `prova-telas.webp`: o clima do app novo. Vale o estilo, não os detalhes. Os bichos e os textos de lá são ilustrativos.
- `prototipo/`: a parede com os 26 shapes, a impressão das tintas e as 26 manobras em 3D, com um skatista completo, borda, cano e caixote. Tudo já funciona.

A arte do app está em `public/arte/`, com as fichas em `docs/arte/fichas-arte-v3.md`.

## Abrir o protótipo

O three.js não está no repositório. Na pasta `prototipo/`:

```
npm pack three@0.187.0 && tar xzf three-0.187.0.tgz
cp package/build/three.module.js package/build/three.core.js .
python3 -m http.server 8080
```

Não envie esses dois arquivos no commit.

## O que é cada arquivo

| Arquivo | O que faz |
|---|---|
| `movimento.js` | As manobras em números, sem tela. `pose()` dá a posição do skate, dos pés, do quadril, dos ombros, das mãos e da cabeça em cada instante. `formas()` lista as versões de cada manobra. `instantes()` e `dica()` dão os nomes e as frases |
| `movimento.teste.mjs` | `node movimento.teste.mjs`. Confere as 50 versões: sentidos, lado da borda, distância da chegada, ordem ombro e skate, nenhum salto entre quadros, nenhuma dica faltando |
| `cena.js` | Desenha o que `movimento.js` devolve. Cores chapadas, contorno preto e sombra dura |
| `index.html` | A página de teste |

## Convenções

- Centímetros e graus. x é para onde a pessoa anda, y é para cima, z é o lado dos dedos no regular.
- `giro` positivo é o sentido do BS, horário visto de cima. `flip` positivo é kickflip: a borda do calcanhar desce.
- `lado` 1 é FS, com a borda do lado dos dedos. `lado` -1 é BS, com a borda do lado do calcanhar.
- Goofy é o espelho: troca o sinal de z e dos giros.
- Tênis vermelho é o pé da frente. Amarelo é o de trás. Na vista de cima, a barra verde são os ombros, e a ponta dela é o peito.

## O que o movimento respeita

- **No chão, quem vira é o truck:** o shape inclina, os trucks esterçam e o rumo muda antes da batida.
- **Ordem do giro:** ombro, quadril, skate. Nos 180, o ombro arma para o lado contrário.
- **Entrada paralela e angulada** em toda manobra de borda e cano. A angulada vem de mais longe e chega com parte do ângulo feita.
- **De costas para o caminho,** o ombro fica quase na linha da borda. De frente, o peito abre.
- **Tornozelo:** na batida, o calcanhar sobe. No ollie e no flip, o pé da frente tomba e arrasta a lateral do tênis. No flip, o tornozelo estala para fora no canto do nose. No heelflip, a ponta levanta e o calcanhar solta por último.
- **Pescoço:** no máximo 80 graus em relação ao ombro.
- **Erros comuns,** com queda: quadril do lado do chão no noseslide, toque no meio no nollie late flip, peito dobrado no kickflip e ombro que para no FS 180.
