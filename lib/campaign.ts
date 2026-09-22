import { z } from 'zod';

const imagePath = z.string().regex(/^\/(?:imgs\/[^?#]+|api\/media\/[a-f0-9-]+\.(?:jpg|png|webp))$/);
export const campaignItemSchema = z
  .object({
    id: z.string().min(1).max(100),
    titulo: z.string().trim().min(1).max(160),
    imagem: imagePath,
    hidden: z.boolean(),
    descricao: z.string().trim().max(5000).default(''),
    imageAlt: z.string().trim().max(1000).default(''),
    publication: z.enum(['draft', 'published']).default('published'),
    startsAt: z.string().datetime().nullable().default(null),
    endsAt: z.string().datetime().nullable().default(null),
    displayOrder: z.number().int().min(0).max(9999).default(0),
    regulationKey: z
      .string()
      .regex(/^[a-f0-9-]{36}\.pdf$/)
      .nullable()
      .default(null),
  })
  .refine(
    (item) => !item.startsAt || !item.endsAt || Date.parse(item.endsAt) > Date.parse(item.startsAt),
    {
      message: 'O término deve ser posterior ao início.',
    },
  );
export const campaignSchema = z.object({
  titulo: z.string().trim().min(1).max(160),
  subtitulo: z.string().trim().min(1).max(160),
  descricao: z.string().trim().min(1).max(5000),
  ativa: z.boolean(),
  campanhas: z.array(campaignItemSchema),
});
export type CampanhaData = z.infer<typeof campaignSchema>;
export type CampanhaItem = CampanhaData['campanhas'][number];

export function campaignStatus(item: CampanhaItem, now: number) {
  if (item.publication === 'draft') return 'draft';
  if (item.hidden) return 'disabled';
  if (item.endsAt && now >= Date.parse(item.endsAt)) return 'expired';
  if (item.startsAt && now < Date.parse(item.startsAt)) return 'scheduled';
  return 'active';
}

export function visibleCampaigns(data: CampanhaData, now: number) {
  return data.ativa
    ? data.campanhas
        .filter((item) => campaignStatus(item, now) === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder)
    : [];
}

export function normalizeLegacyCampaign(raw: Record<string, unknown>): CampanhaData {
  const campanhas = Array.isArray(raw.campanhas)
    ? raw.campanhas
    : [raw.imagem1, raw.imagem2]
        .filter((imagem): imagem is string => typeof imagem === 'string' && Boolean(imagem))
        .map((imagem, index) => ({
          id: `campanha-${index + 1}`,
          titulo: `Campanha ${index + 1}`,
          imagem,
          hidden: false,
        }));
  return campaignSchema.parse({ ...raw, campanhas });
}
