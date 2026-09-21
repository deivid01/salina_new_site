export const PROMOTION_TIME_ZONE = 'America/Sao_Paulo';
export type PromotionKind = 'banner' | 'offer';
export type PromotionStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'expired'
  | 'disabled'
  | 'archived';
export const PROMOTION_STATUS_LABELS: Record<PromotionStatus, string> = {
  draft: 'Rascunho',
  scheduled: 'Agendado',
  active: 'Ativo',
  expired: 'Expirado',
  disabled: 'Desativado',
  archived: 'Arquivado',
};
export type Promotion = {
  id: string;
  kind: PromotionKind;
  title: string;
  description: string;
  imageAlt: string;
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  publication: 'draft' | 'published';
  enabled: boolean;
  archived: boolean;
  displayOrder: number;
  startsAt: string | null;
  endsAt: string | null;
};
export type PublicPromotion = Pick<
  Promotion,
  | 'id'
  | 'kind'
  | 'title'
  | 'description'
  | 'imageAlt'
  | 'imageUrl'
  | 'ctaLabel'
  | 'ctaUrl'
  | 'endsAt'
>;
export type PromotionFeed = {
  items: PublicPromotion[];
  serverTime: string;
  nextTransitionAt: string | null;
};

export function promotionStatus(
  item: Pick<Promotion, 'archived' | 'enabled' | 'publication' | 'startsAt' | 'endsAt'>,
  now: number,
): PromotionStatus {
  if (item.archived) return 'archived';
  if (item.publication === 'draft') return 'draft';
  if (!item.enabled) return 'disabled';
  if (!item.startsAt || !item.endsAt) return 'draft';
  if (now >= Date.parse(item.endsAt)) return 'expired';
  if (now < Date.parse(item.startsAt)) return 'scheduled';
  return 'active';
}

const localFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PROMOTION_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function toPromotionLocal(iso: string | null) {
  return iso ? localFormatter.format(new Date(iso)).replace(' ', 'T') : '';
}

// Resolve the IANA zone rather than using the browser/server's local timezone.
// Round-trip validation also rejects invalid calendar dates and DST gaps.
export function fromPromotionLocal(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const wall = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(wall)) return null;
  let instant = wall;
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = toPromotionLocal(new Date(instant).toISOString());
    if (local === value) return new Date(instant).toISOString();
    instant += wall - Date.parse(`${local}:00Z`);
  }
  return null;
}

export function promotionDateLabel(iso: string | null) {
  return iso
    ? new Intl.DateTimeFormat('pt-BR', {
        timeZone: PROMOTION_TIME_ZONE,
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(iso))
    : 'Não definido';
}
