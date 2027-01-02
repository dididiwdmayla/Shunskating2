import { temLado, type Lado } from '../../nucleo/movimento';
import type { Modo } from '../cena/cena';

export type IdDoAngulo = 'frente' | 'costas' | 'tras' | 'cima' | 'pes';
export const ANGULOS: { id: IdDoAngulo; nome: string; yaw: number; alto: number; modo: Modo }[] = [
  { id: 'frente', nome: 'Frente', yaw: -24, alto: 12, modo: 'corpo' },
  { id: 'costas', nome: 'Costas', yaw: -204, alto: 16, modo: 'corpo' },
  { id: 'tras', nome: 'Trás', yaw: -97, alto: 14, modo: 'corpo' },
  { id: 'cima', nome: 'Cima', yaw: -14, alto: 80, modo: 'cima' },
  { id: 'pes', nome: 'Pés', yaw: -24, alto: 14, modo: 'pes' },
];

/** Nas de borda, abre pelo lado em que ela não tapa o skate. */
export const anguloDeEntrada = (id: string, lado: Lado): IdDoAngulo => (temLado(id) && lado > 0 ? 'costas' : 'frente');
