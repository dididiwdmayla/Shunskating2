# Como o skatista foi feito

O dono gerou `sample.glb` no TRELLIS (Hugging Face), com quatro vistas da folha H1. Com ele numa pasta, renomeado para `s.glb`, e a textura extraída em `tex.png`:

1. `malha.py`: escala para 178 cm e classifica as cores da textura.
2. `monta.py`: solda a malha, calcula os pesos dos ossos no Blender (`pip install bpy`), refina, separa as regiões de cor e tira os tênis.
3. `exporta.py`: corta a malha na divisa das cores, põe os olhos e grava `skatista.glb`.
