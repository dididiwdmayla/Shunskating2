// Os vídeos gravados pela pessoa, no mesmo IndexedDB do app antigo.
import { CHAVE_DOS_VIDEOS, gravaChave } from './chaves';
import { chaveInteira, novoId, todosOsVideos, videos, type Variacao, type Video } from './dados';

let banco: Promise<IDBDatabase> | null = null;
function abre() {
  banco ??= new Promise<IDBDatabase>((ok, falhou) => {
    const pedido = indexedDB.open('shunskating_v2_media', 1);
    pedido.onupgradeneeded = () => {
      if (!pedido.result.objectStoreNames.contains('videos')) pedido.result.createObjectStore('videos', { keyPath: 'id' });
    };
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falhou(pedido.error);
  }).catch((erro: unknown) => {
    banco = null;
    throw erro;
  });
  return banco;
}

async function naLoja<T>(modo: IDBTransactionMode, faz: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abre();
  return new Promise((ok, falhou) => {
    const t = db.transaction('videos', modo), pedido = faz(t.objectStore('videos'));
    t.oncomplete = () => ok(pedido.result);
    t.onerror = t.onabort = () => falhou(t.error);
  });
}

export async function guardaVideo(v: Variacao, arquivo: Blob, segundos: number | null) {
  const id = novoId('vid');
  await naLoja('readwrite', (l) => l.put({ id, blob: arquivo }));
  const video: Video = {
    id, trickId: v.id, stance: v.postura, side: v.lado ?? null,
    sizeBytes: arquivo.size, mimeType: arquivo.type || 'video/mp4', durationSec: segundos, addedAt: new Date().toISOString(),
  };
  if (gravaChave(CHAVE_DOS_VIDEOS, { ...todosOsVideos(), [chaveInteira(v)]: [...videos(v), video] })) return;
  // sem a linha na lista, o arquivo ficaria perdido ocupando espaço
  await naLoja('readwrite', (l) => l.delete(id));
  throw new Error('sem espaço para a lista de vídeos');
}

export async function abreVideo(id: string): Promise<Blob> {
  const achado = await naLoja<{ blob: Blob } | undefined>('readonly', (l) => l.get(id));
  if (!achado) throw new Error('vídeo não está no aparelho');
  return achado.blob;
}

export async function apagaVideo(v: Variacao, id: string) {
  await naLoja('readwrite', (l) => l.delete(id));
  const tudo = todosOsVideos(), chave = chaveInteira(v);
  tudo[chave] = (tudo[chave] ?? []).filter((x) => x.id !== id);
  if (!tudo[chave].length) delete tudo[chave];
  gravaChave(CHAVE_DOS_VIDEOS, tudo);
}
