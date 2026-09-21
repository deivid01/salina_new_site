import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { SignJWT } from 'jose';
import { fromPromotionLocal, promotionStatus, toPromotionLocal } from '../../lib/promotions';
import { promotionInput, safePromotionUrl } from '../../lib/server/promotions';
import { imageUpload, MAX_IMAGE_BYTES } from '../../lib/server/storage';
import { GET, POST } from '../../app/api/adm/promocoes/route';
import {
  getCredentialVersion,
  getJwtSecretBytes,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '../../lib/adminAuth';

const base = {
  kind: 'banner',
  title: '',
  description: '',
  imageAlt: 'Descrição da promoção',
  ctaLabel: '',
  ctaUrl: '',
  publication: 'published',
  enabled: 'true',
  displayOrder: '0',
  startsAt: '2026-09-21T08:00',
  endsAt: '2026-09-21T20:00',
};
function adminRequest(url: string, init?: RequestInit): NextRequest {
  const request = new Request(url, init);
  return Object.assign(request, {
    nextUrl: new URL(url),
    cookies: {
      get: () => {
        const value = request.headers.get('cookie')?.split('adm_token=')[1];
        return value ? { value } : undefined;
      },
    },
  }) as NextRequest;
}
test('agendamento: início inclusivo, término exclusivo, futuro, expirado, desativado, rascunho e arquivo', () => {
  const item = {
    archived: false,
    enabled: true,
    publication: 'published' as const,
    startsAt: '2026-09-21T11:00:00.000Z',
    endsAt: '2026-09-21T23:00:00.000Z',
  };
  const start = Date.parse(item.startsAt),
    end = Date.parse(item.endsAt);
  assert.equal(promotionStatus(item, start - 1), 'scheduled');
  assert.equal(promotionStatus(item, start), 'active');
  assert.equal(promotionStatus(item, end - 1), 'active');
  assert.equal(promotionStatus(item, end), 'expired');
  assert.equal(promotionStatus({ ...item, enabled: false }, start), 'disabled');
  assert.equal(promotionStatus({ ...item, publication: 'draft' }, start), 'draft');
  assert.equal(promotionStatus({ ...item, archived: true }, start), 'archived');
});
test('horário de Brasília independe do fuso do processo; rejeita datas inexistentes', () => {
  const zone = process.env.TZ;
  try {
    for (const tz of ['UTC', 'Asia/Tokyo', 'America/Los_Angeles']) {
      process.env.TZ = tz;
      assert.equal(fromPromotionLocal(base.startsAt), '2026-09-21T11:00:00.000Z');
      assert.equal(toPromotionLocal('2026-09-21T11:00:00Z'), base.startsAt);
    }
    for (const input of [
      '2026-02-30T08:00',
      '2026-13-01T08:00',
      '2026-09-21T24:00',
      'invalid',
      '2018-11-04T00:30',
    ])
      assert.equal(fromPromotionLocal(input), null, input);
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
test('validação administrativa exige validade na publicação e aceita rascunho sem datas', () => {
  assert.equal(promotionInput.safeParse(base).success, true);
  assert.equal(promotionInput.safeParse({ ...base, title: '  Oferta  ' }).data?.title, 'Oferta');
  assert.equal(
    promotionInput.safeParse({ ...base, publication: 'draft', startsAt: '', endsAt: '' }).success,
    true,
  );
  for (const changes of [
    { startsAt: '' },
    { endsAt: '' },
    { endsAt: base.startsAt },
    { endsAt: '2026-09-20T20:00' },
    { imageAlt: '  ' },
    { enabled: 'yes' },
    { displayOrder: '-1' },
    { displayOrder: '1.5' },
    { kind: 'unknown' },
    { ctaUrl: '/ofertas' },
    { ctaLabel: 'Ofertas' },
    { kind: 'offer', ctaLabel: 'Ir', ctaUrl: '/ofertas' },
  ])
    assert.equal(
      promotionInput.safeParse({ ...base, ...changes }).success,
      false,
      JSON.stringify(changes),
    );
});
test('CTA rejeita protocolos executáveis, URLs ambíguas e credenciais', () => {
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,x',
    '//evil.example',
    '/\\evil.example',
    'https://user:secret@example.com',
    '/foo\nbar',
  ])
    assert.equal(safePromotionUrl(url), false, url);
  for (const url of ['', '/ofertas', '/jornal?origem=home', 'https://example.com/ofertas'])
    assert.equal(safePromotionUrl(url), true, url);
});
test('API administrativa nega sessão ausente/inválida e Origin estrangeira antes de ler uploads', async () => {
  process.env.APP_ORIGIN = 'http://localhost:43128';
  process.env.ADM_USERS = 'QA';
  const salt = randomBytes(16);
  process.env.ADM_PASSWORD_HASH = `scrypt:${salt.toString('hex')}:${scryptSync(randomBytes(24), salt, 64).toString('hex')}`;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  for (const handler of [GET, POST]) {
    assert.equal(
      (await handler(adminRequest('http://localhost:43128/api/adm/promocoes'))).status,
      401,
    );
    assert.equal(
      (
        await handler(
          adminRequest('http://localhost:43128/api/adm/promocoes', {
            headers: { Cookie: 'adm_token=invalid' },
          }),
        )
      ).status,
      401,
    );
  }
  const token = await new SignJWT({ credentialVersion: getCredentialVersion() })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('QA')
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(getJwtSecretBytes());
  for (const origin of ['', 'https://foreign.example']) {
    const response = await POST(
      adminRequest('http://localhost:43128/api/adm/promocoes', {
        method: 'POST',
        headers: { Cookie: `adm_token=${token}`, Origin: origin },
      }),
    );
    assert.equal(response.status, 403);
  }
});
test('upload de promoções valida tamanho, MIME, extensão e assinatura; nome é gerado no servidor', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'salina-promotion-images-'));
  const previous = process.env.UPLOAD_DIR;
  process.env.UPLOAD_DIR = directory;
  try {
    const jpeg = await readFile('public/imgs/banner-slide3.jpg');
    for (const file of [
      new File([jpeg], 'image.png', { type: 'image/png' }),
      new File([jpeg], 'image.jpg', { type: 'text/html' }),
      new File(['<svg/>'], 'image.svg', { type: 'image/svg+xml' }),
      new File(['<html/>'], 'image.jpg', { type: 'image/jpeg' }),
      new File([], 'image.jpg', { type: 'image/jpeg' }),
      new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'image.jpg', { type: 'image/jpeg' }),
    ])
      await assert.rejects(imageUpload(file));
    assert.deepEqual(await readdir(directory), []);
    const key = await imageUpload(new File([jpeg], '../../oferta.jpg', { type: 'image/jpeg' }));
    assert.match(key, /^[a-f0-9-]{36}\.jpg$/);
    assert.deepEqual(await readFile(path.join(directory, key)), jpeg);
  } finally {
    if (previous === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});
