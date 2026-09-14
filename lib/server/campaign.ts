import 'server-only';
import { randomUUID } from 'node:crypto';
import { campaignSchema, type CampanhaData } from '../campaign';
import { getPool, transaction } from './db';
import { AppError, logError } from './errors';
import { cleanStorageGarbage, imageUpload } from './storage';

export async function getCampanhaData(): Promise<CampanhaData> {
  const { rows } = await getPool().query<{ data: unknown }>(
    "SELECT data FROM site_content WHERE key = 'campaign'",
  );
  if (!rows[0]) throw new Error('Execute as migrations para importar a campanha.');
  return campaignSchema.parse(rows[0].data);
}

export async function mutateCampaign(form: FormData) {
  const action = String(form.get('action') || 'update-meta');
  if (!['update-meta', 'create-item', 'update-item', 'delete-item'].includes(action))
    throw new AppError(400, 'Ação inválida.');
  const data = await transaction(async (client) => {
    const { rows } = await client.query<{ data: unknown }>(
      "SELECT data FROM site_content WHERE key = 'campaign' FOR UPDATE",
    );
    if (!rows[0]) throw new Error('Campanha não inicializada.');
    const data = campaignSchema.parse(rows[0].data);
    if (action === 'update-meta') {
      for (const key of ['titulo', 'subtitulo', 'descricao'] as const) {
        if (form.has(key)) data[key] = String(form.get(key));
      }
      if (form.has('ativa')) data.ativa = form.get('ativa') === 'true';
    } else if (action === 'create-item') {
      const titulo = String(form.get('itemTitulo') || '').trim();
      if (!titulo || titulo.length > 160)
        throw new AppError(400, 'Informe um título de até 160 caracteres.');
      const key = await imageUpload(form.get('imagem'));
      data.campanhas.push({ id: randomUUID(), titulo, imagem: `/api/media/${key}`, hidden: false });
    } else {
      const item = data.campanhas.find((item) => item.id === form.get('itemId'));
      if (!item) throw new AppError(404, 'Campanha não encontrada.');
      if (action === 'delete-item') item.hidden = true;
      else {
        if (form.has('itemTitulo')) item.titulo = String(form.get('itemTitulo'));
        if (form.has('hidden')) item.hidden = form.get('hidden') === 'true';
        const file = form.get('imagem');
        if (file instanceof File && file.size > 0) {
          const key = await imageUpload(file);
          if (
            item.imagem.startsWith('/api/media/') &&
            !data.campanhas.some((other) => other !== item && other.imagem === item.imagem)
          ) {
            await client.query(
              'INSERT INTO storage_garbage (storage_key) VALUES ($1) ON CONFLICT DO NOTHING',
              [item.imagem.slice('/api/media/'.length)],
            );
          }
          item.imagem = `/api/media/${key}`;
        }
      }
    }
    const parsed = campaignSchema.safeParse(data);
    if (!parsed.success)
      throw new AppError(
        400,
        'Confira os textos da campanha. Títulos são obrigatórios e devem ter até 160 caracteres.',
      );
    await client.query("UPDATE site_content SET data=$1, updated_at=now() WHERE key='campaign'", [
      JSON.stringify(parsed.data),
    ]);
    return parsed.data;
  });
  await cleanStorageGarbage().catch((error) => logError('storage.cleanup.afterCampaign', error));
  return data;
}
