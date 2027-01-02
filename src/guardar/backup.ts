// O arquivo de backup: o mesmo do app antigo, mais as chaves novas. Um abre o do outro.
import { CHAVES, cru, gravaCru, le, mudou, NOMES, tipoDe, type Nome } from './chaves';

const VERSAO = 'shun_v2';
export interface Backup {
  version: string;
  exportedAt?: string;
  data: Partial<Record<Nome, unknown>>;
}

/** Junta tudo o que está preenchido. */
export function exportAll(): Backup {
  const data: Backup['data'] = {};
  for (const nome of NOMES) {
    const valor = le<unknown>(nome, null);
    if (valor !== null) data[nome] = valor;
  }
  return { version: VERSAO, exportedAt: new Date().toISOString(), data };
}

/** Nomes das chaves que o arquivo vai trocar, ou null se ele não serve. */
export function checkBackup(arquivo: unknown): Nome[] | null {
  const b = arquivo as Backup | null;
  if (!b || b.version !== VERSAO || tipoDe(b.data) !== 'object') return null;
  const nomes = NOMES.filter((n) => b.data[n] !== undefined && b.data[n] !== null);
  if (!nomes.length || nomes.some((n) => tipoDe(b.data[n]) !== CHAVES[n][1])) return null;
  return nomes;
}

/** Troca os dados pelos do arquivo. O que não está nele fica. Se faltar espaço no meio, desfaz tudo. */
export function importAll(arquivo: unknown): boolean {
  const nomes = checkBackup(arquivo);
  if (!nomes) return false;
  const { data } = arquivo as Backup, antes = nomes.map((n) => [CHAVES[n][0], cru(CHAVES[n][0])] as const);
  const ok = nomes.every((n) => gravaCru(CHAVES[n][0], JSON.stringify(data[n])));
  if (!ok) {
    // esvazia primeiro: assim o que já cabia antes cabe de novo
    for (const [chave] of antes) gravaCru(chave, null);
    for (const [chave, texto] of antes) gravaCru(chave, texto);
  }
  mudou();
  return ok;
}
