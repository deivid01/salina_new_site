import 'server-only';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { fromPromotionLocal, type Promotion, type PromotionFeed } from '../promotions';
import { getPool, transaction } from './db';
import { AppError, logError } from './errors';
import { cleanStorageGarbage, imageUpload } from './storage';

const dateInput = z.string().transform((value, context) => {
  if (!value) return null;
  const parsed = fromPromotionLocal(value);
  if (!parsed) context.addIssue({ code: 'custom', message: 'Informe uma data e hora válidas.' });
  return parsed;
});
export function safePromotionUrl(value: string) {
  if (!value) return true;
  if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}
export const promotionInput = z
  .object({
    kind: z.enum(['banner', 'offer']),
    title: z.string().trim().max(160),
    description: z.string().trim().max(500),
    imageAlt: z.string().trim().min(1, 'Descreva o conteúdo da imagem.').max(1000),
    ctaLabel: z.string().trim().max(60),
    ctaUrl: z
      .string()
      .trim()
      .max(2048)
      .refine(safePromotionUrl, 'Use um caminho do site ou URL HTTP(S) válida.'),
    publication: z.enum(['draft', 'published']),
    enabled: z.enum(['true', 'false']).transform((value) => value === 'true'),
    displayOrder: z
      .string()
      .regex(/^\d{1,4}$/)
      .transform(Number),
    startsAt: dateInput,
    endsAt: dateInput,
  })
  .superRefine((input, context) => {
    const issue = (message: string) => context.addIssue({ code: 'custom', message });
    if (input.publication === 'published' && (!input.startsAt || !input.endsAt))
      issue('Defina início e término antes de publicar.');
    if (input.startsAt && input.endsAt && input.endsAt <= input.startsAt)
      issue('O término deve ser posterior ao início.');
    if (Boolean(input.ctaLabel) !== Boolean(input.ctaUrl))
      issue('Preencha o texto e o destino do botão juntos.');
    if (input.kind === 'offer' && (input.ctaLabel || input.ctaUrl))
      issue('Botões de destino são exclusivos de banners.');
  });

type Row = {
  id: string;
  kind: Promotion['kind'];
  title: string;
  description: string;
  image_alt: string;
  storage_key: string;
  cta_label: string;
  cta_url: string;
  publication: Promotion['publication'];
  enabled: boolean;
  archived: boolean;
  display_order: number;
  starts_at: Date | null;
  ends_at: Date | null;
};
function mapPromotion(row: Row): Promotion {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    imageAlt: row.image_alt,
    imageUrl: `/api/media/${row.storage_key}`,
    ctaLabel: row.cta_label,
    ctaUrl: row.cta_url,
    publication: row.publication,
    enabled: row.enabled,
    archived: row.archived,
    displayOrder: row.display_order,
    startsAt: row.starts_at?.toISOString() ?? null,
    endsAt: row.ends_at?.toISOString() ?? null,
  };
}
const eligible = "publication = 'published' AND enabled AND NOT archived";
export const ACTIVE_PROMOTION_SQL = `${eligible} AND starts_at <= statement_timestamp() AND ends_at > statement_timestamp()`;

export async function publicPromotions(): Promise<PromotionFeed> {
  // One statement gives the feed and its next boundary the same database clock/snapshot.
  const { rows } = await getPool().query<{
    items: Row[];
    server_time: Date;
    next_at: Date | null;
  }>(`
    SELECT statement_timestamp() AS server_time,
      (SELECT min(boundary) FROM (
        SELECT starts_at AS boundary FROM promotions WHERE ${eligible} AND starts_at > statement_timestamp()
        UNION ALL SELECT ends_at FROM promotions WHERE ${eligible} AND ends_at > statement_timestamp()
      ) boundaries) AS next_at,
      COALESCE((SELECT json_agg(p ORDER BY display_order, created_at DESC, id)
        FROM promotions p WHERE ${ACTIVE_PROMOTION_SQL}), '[]'::json) AS items`);
  return {
    items: rows[0].items.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      description: row.description,
      imageAlt: row.image_alt,
      imageUrl: `/api/media/${row.storage_key}`,
      ctaLabel: row.cta_label,
      ctaUrl: row.cta_url,
      endsAt: new Date(row.ends_at!).toISOString(),
    })),
    serverTime: rows[0].server_time.toISOString(),
    nextTransitionAt: rows[0].next_at?.toISOString() ?? null,
  };
}

export async function listPromotions(kind: string, archived: boolean, page: number) {
  const { rows } = await getPool().query<Row>(
    'SELECT * FROM promotions WHERE kind=$1 AND archived=$2 ORDER BY display_order, created_at DESC, id LIMIT 21 OFFSET $3',
    [kind, archived, (page - 1) * 20],
  );
  return {
    items: rows.slice(0, 20).map(mapPromotion),
    hasMore: rows.length > 20,
    serverTime: new Date().toISOString(),
  };
}

export async function mutatePromotion(form: FormData) {
  const action = z.enum(['save', 'toggle', 'archive', 'restore']).safeParse(form.get('action'));
  if (!action.success) throw new AppError(400, 'Ação inválida.');
  const id = form.get('id');
  if ((id || action.data !== 'save') && !z.string().uuid().safeParse(id).success)
    throw new AppError(400, 'Identificador inválido.');
  const parsed = action.data === 'save' ? promotionInput.safeParse(Object.fromEntries(form)) : null;
  if (parsed && !parsed.success) throw new AppError(400, parsed.error.issues[0].message);
  if (action.data === 'toggle' && !['true', 'false'].includes(String(form.get('enabled'))))
    throw new AppError(400, 'Estado de ativação inválido.');

  const item = await transaction(async (client) => {
    const existing = id
      ? (await client.query<Row>('SELECT * FROM promotions WHERE id=$1 FOR UPDATE', [id])).rows[0]
      : null;
    if (id && !existing) throw new AppError(404, 'Promoção não encontrada.');
    if (action.data !== 'save') {
      // Restore as disabled so restoring an archive never silently publishes it.
      const { rows } = await client.query<Row>(
        `UPDATE promotions SET
          enabled=CASE WHEN $2='toggle' THEN $3 ELSE false END,
          archived=CASE WHEN $2='archive' THEN true WHEN $2='restore' THEN false ELSE archived END,
          updated_at=now() WHERE id=$1 RETURNING *`,
        [id, action.data, form.get('enabled') === 'true'],
      );
      return mapPromotion(rows[0]);
    }
    if (!parsed?.success) throw new AppError(400, 'Formulário inválido.');
    const input = parsed.data;
    if (existing?.archived) throw new AppError(409, 'Restaure o item antes de editar.');
    if (existing && input.kind !== existing.kind)
      throw new AppError(400, 'O tipo da promoção não pode ser alterado.');
    const file = form.get('image');
    let key = existing?.storage_key;
    if (file instanceof File && file.size > 0) key = await imageUpload(file);
    else if (file instanceof File && file.name) throw new AppError(400, 'A imagem está vazia.');
    if (!key) throw new AppError(400, 'Selecione uma imagem.');
    // Keep an orphan rather than risk removing a committed file if COMMIT loses its connection.
    const { rows } = await client.query<Row>(
      `
      INSERT INTO promotions (id,kind,title,description,image_alt,storage_key,cta_label,cta_url,publication,enabled,display_order,starts_at,ends_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (id) DO UPDATE SET title=$3,description=$4,image_alt=$5,storage_key=$6,cta_label=$7,cta_url=$8,
        publication=$9,enabled=$10,display_order=$11,starts_at=$12,ends_at=$13,updated_at=now() RETURNING *`,
      [
        id || randomUUID(),
        input.kind,
        input.title,
        input.description,
        input.imageAlt,
        key,
        input.ctaLabel,
        input.ctaUrl,
        input.publication,
        input.enabled,
        input.displayOrder,
        input.startsAt,
        input.endsAt,
      ],
    );
    if (existing && existing.storage_key !== key)
      await client.query(
        'INSERT INTO storage_garbage (storage_key) VALUES ($1) ON CONFLICT DO NOTHING',
        [existing.storage_key],
      );
    return mapPromotion(rows[0]);
  });
  await cleanStorageGarbage().catch((error) => logError('storage.cleanup.afterPromotion', error));
  return item;
}

export async function promotionMediaAccess(key: string) {
  const { rows } = await getPool().query<{ active: boolean }>(
    `SELECT (${ACTIVE_PROMOTION_SQL}) AS active FROM promotions WHERE storage_key=$1`,
    [key],
  );
  return rows[0] ? rows[0].active === true : null;
}
