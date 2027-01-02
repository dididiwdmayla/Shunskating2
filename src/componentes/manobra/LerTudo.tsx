import { useEffect, useState } from 'preact/hooks';
import type { LadoId, Postura } from '../../conteudo/tipos';

type Textos = { tips?: string; tipsFakie?: string; tipsFS?: string; tipsBS?: string };

/** O texto longo da manobra. É grande, então só baixa quando abre. */
export default function LerTudo({ id, postura, lado }: { id: string; postura: Postura; lado?: LadoId }) {
  const [textos, setTextos] = useState<Textos | null>(null), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    import('../../conteudo/leitura.json').then((m) => setTextos((m.default as Record<string, Textos>)[id] ?? {}), () => setFalhou(true));
  }, [id]);
  if (falhou) return <p>Este texto ainda não está guardado no aparelho. Conecte e abra de novo.</p>;
  if (!textos) return <p class="apagado">Abrindo o texto</p>;
  const noOutroSentido = postura === 'fakie' || postura === 'nollie';
  const html = (noOutroSentido && textos.tipsFakie) || (lado === 'bs' ? textos.tipsBS : lado === 'fs' ? textos.tipsFS : textos.tips) || textos.tips || '';
  return <div class="leitura" dangerouslySetInnerHTML={{ __html: html }} />;
}
