import 'server-only';
import { randomUUID } from 'node:crypto';
import {
  campaignSchema,
  campaignItemSchema,
  visibleCampaigns,
  type CampanhaData,
} from '../campaign';
import { fromPromotionLocal } from '../promotions';
import { getPool, transaction } from './db';
import { AppError, logError } from './errors';
import { cleanStorageGarbage, imageUpload, pdfUpload, storeFile } from './storage';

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
    } else {
      const existing = data.campanhas.find((item) => item.id === form.get('itemId'));
      if (action !== 'create-item' && !existing)
        throw new AppError(404, 'Campanha não encontrada.');
      if (action === 'delete-item' && existing) existing.hidden = true;
      else {
        const candidate = existing
          ? { ...existing }
          : {
              id: randomUUID(),
              titulo: '',
              imagem: '/imgs/pending.webp',
              hidden: false,
              publication: 'draft' as const,
            };
        const values: Record<string, unknown> = { ...candidate };
        for (const [field, key] of [
          ['itemTitulo', 'titulo'],
          ['descricao', 'descricao'],
          ['imageAlt', 'imageAlt'],
          ['publication', 'publication'],
        ] as const)
          if (form.has(field)) values[key] = String(form.get(field));
        if (form.has('hidden')) {
          if (!['true', 'false'].includes(String(form.get('hidden'))))
            throw new AppError(400, 'Visibilidade inválida.');
          values.hidden = form.get('hidden') === 'true';
        }
        if (form.has('displayOrder')) values.displayOrder = Number(form.get('displayOrder'));
        for (const key of ['startsAt', 'endsAt'] as const) {
          if (!form.has(key)) continue;
          const value = String(form.get(key));
          values[key] = value ? fromPromotionLocal(value) : null;
          if (value && !values[key])
            throw new AppError(400, 'Data inválida. Use o horário de Brasília.');
        }
        const parsed = campaignItemSchema.safeParse(values);
        if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);
        const item = parsed.data;
        const image = form.get('imagem');
        const regulation = form.get('regulamento');
        for (const file of [image, regulation])
          if (file instanceof File && file.name && !file.size)
            throw new AppError(400, 'O arquivo selecionado está vazio.');
        // Validate the attachment before storing files or changing the saved content.
        const pdf =
          regulation instanceof File && regulation.size > 0 ? await pdfUpload(regulation) : null;
        if (image instanceof File && image.size > 0)
          item.imagem = `/api/media/${await imageUpload(image)}`;
        else if (!existing) throw new AppError(400, 'Selecione a imagem da campanha.');
        if (form.get('removeRegulation') === 'true') item.regulationKey = null;
        if (pdf) item.regulationKey = await storeFile(pdf.buffer, 'pdf');
        if (existing) data.campanhas[data.campanhas.indexOf(existing)] = item;
        else data.campanhas.push(item);
        for (const key of [
          existing?.imagem.startsWith('/api/media/')
            ? existing.imagem.slice('/api/media/'.length)
            : null,
          existing?.regulationKey,
        ]) {
          if (
            key &&
            !data.campanhas.some(
              (other) => other.imagem === `/api/media/${key}` || other.regulationKey === key,
            )
          )
            await client.query(
              'INSERT INTO storage_garbage (storage_key) VALUES ($1) ON CONFLICT DO NOTHING',
              [key],
            );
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

export async function campaignMediaAccess(key: string) {
  const data = await getCampanhaData();
  const referenced = data.campanhas.some((item) => item.imagem === `/api/media/${key}`);
  return referenced
    ? visibleCampaigns(data, Date.now()).some((item) => item.imagem === `/api/media/${key}`)
    : null;
}

export function currentCampaigns(data: CampanhaData) {
  return visibleCampaigns(data, Date.now());
}
