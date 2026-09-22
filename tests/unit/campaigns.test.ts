import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  campaignItemSchema,
  campaignSchema,
  campaignStatus,
  visibleCampaigns,
} from '../../lib/campaign';
import { STORE_HOURS, STORES } from '../../lib/stores';

const legacy = {
  id: 'legacy',
  titulo: 'Campanha existente',
  imagem: '/imgs/banner-slide2.jpg',
  hidden: false,
};
test('campanhas existentes preservam publicação e visibilidade sem migration', () => {
  const item = campaignItemSchema.parse(legacy);
  assert.equal(campaignStatus(item, Date.now()), 'active');
  assert.equal(item.regulationKey, null);
  assert.equal(item.publication, 'published');
  assert.equal(campaignStatus({ ...item, hidden: true }, Date.now()), 'disabled');
});
test('campanha: início inclusivo, término exclusivo, rascunho e desabilitação', () => {
  const item = campaignItemSchema.parse({
    ...legacy,
    startsAt: '2026-09-22T10:00:00Z',
    endsAt: '2026-09-22T11:00:00Z',
  });
  assert.equal(campaignStatus(item, Date.parse('2026-09-22T09:59:59Z')), 'scheduled');
  assert.equal(campaignStatus(item, Date.parse(item.startsAt!)), 'active');
  assert.equal(campaignStatus(item, Date.parse(item.endsAt!)), 'expired');
  assert.equal(
    campaignStatus({ ...item, publication: 'draft' }, Date.parse(item.startsAt!)),
    'draft',
  );
  assert.equal(campaignStatus({ ...item, hidden: true }, Date.parse(item.startsAt!)), 'disabled');
});
test('datas opcionais, ordem e visibilidade global das campanhas', () => {
  const data = campaignSchema.parse({
    titulo: 'Campanhas',
    subtitulo: 'Existente',
    descricao: 'Apresentação',
    ativa: true,
    campanhas: [
      { ...legacy, displayOrder: 2 },
      { ...legacy, id: 'primeira', displayOrder: 1 },
      { ...legacy, id: 'draft', publication: 'draft' },
    ],
  });
  assert.deepEqual(
    visibleCampaigns(data, Date.now()).map((item) => item.id),
    ['primeira', 'legacy'],
  );
  assert.deepEqual(visibleCampaigns({ ...data, ativa: false }, Date.now()), []);
  assert.equal(
    campaignItemSchema.safeParse({
      ...legacy,
      startsAt: '2026-09-22T11:00:00Z',
      endsAt: '2026-09-22T10:00:00Z',
    }).success,
    false,
  );
  assert.equal(
    campaignItemSchema.safeParse({ ...legacy, regulationKey: '../../private.pdf' }).success,
    false,
  );
});
test('horários por cidade incluem domingos e preservam fonte única', () => {
  for (const store of STORES) {
    assert.equal(
      store.hours,
      store.address.includes('Ibitinga/SP') ? STORE_HOURS.ibitinga : STORE_HOURS.outras,
    );
    assert.equal(store.openingHours, `${store.hours} | ${STORE_HOURS.domingo}`);
  }
});

test('regulamento usa evento de diagnóstico permitido e rota sem identificadores pessoais', async () => {
  const { sanitizeLog } = await import('../../lib/server/logging');
  const result = sanitizeLog({
    level: 'info',
    event: 'campaign.regulation.started',
    route: '/api/campanha/[id]/regulamento',
    method: 'GET',
  });
  assert.equal(result?.event, 'campaign.regulation.started');
  assert.equal(result?.route, '/api/campanha/[id]/regulamento');
});
