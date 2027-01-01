# Referência visual

Aprovada pelo dono em 01/01/2027.

- `prova-telas.webp`: o clima do app novo. Vale o estilo, não os detalhes. Os bichos e os textos de lá são ilustrativos.
- `prototipo/`: a impressão das tintas e as 26 manobras em 3D, com pernas, borda, cano e caixote. Tudo já funciona.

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
| `movimento.js` | As manobras em números, sem tela: posição do skate, dos pés e do quadril em cada instante. Base do núcleo do app |
| `movimento.teste.mjs` | `node movimento.teste.mjs`. Confere sentidos, lado da borda e queda |
| `cena.js` | Desenha o que `movimento.js` devolve. Cores chapadas, contorno preto e sombra dura |
| `index.html` | A página de teste |

## Convenções

- Centímetros. x é para onde a pessoa anda, y é para cima, z é o lado dos dedos no regular.
- `giro` positivo é o sentido do BS, horário visto de cima. `flip` positivo é kickflip: a borda do calcanhar desce.
- `lado` 1 é FS, com a borda do lado dos dedos. `lado` -1 é BS, com a borda do lado do calcanhar.
- Goofy é o espelho: troca o sinal de z, do giro e do flip.
- Tênis vermelho é o pé da frente. Amarelo é o de trás.
