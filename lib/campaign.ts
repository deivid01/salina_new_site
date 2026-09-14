import { z } from 'zod';

const imagePath = z.string().regex(/^\/(?:imgs\/[^?#]+|api\/media\/[a-f0-9-]+\.(?:jpg|png|webp))$/);
export const campaignSchema = z.object({
  titulo: z.string().trim().min(1).max(160),
  subtitulo: z.string().trim().min(1).max(160),
  descricao: z.string().trim().min(1).max(5000),
  ativa: z.boolean(),
  campanhas: z.array(
    z.object({
      id: z.string().min(1).max(100),
      titulo: z.string().trim().min(1).max(160),
      imagem: imagePath,
      hidden: z.boolean(),
    }),
  ),
});
export type CampanhaData = z.infer<typeof campaignSchema>;
export type CampanhaItem = CampanhaData['campanhas'][number];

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
