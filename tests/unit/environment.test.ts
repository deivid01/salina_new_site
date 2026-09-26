import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAppEnvironment } from '../../lib/server/environment';

test('ambiente explícito distingue produção de homologação mesmo com NODE_ENV=production', () => {
  for (const APP_ENV of ['production', 'homologation', 'development'] as const)
    assert.equal(getAppEnvironment({ APP_ENV, NODE_ENV: 'production' }), APP_ENV);
  assert.equal(getAppEnvironment({ APP_ENV: ' homologation ' }), 'homologation');
});

test('origem só identifica desenvolvimento local; domínio desconhecido não presume produção', () => {
  for (const APP_ORIGIN of ['http://localhost:3000', 'http://127.0.0.1:43128', 'http://[::1]:3000'])
    assert.equal(getAppEnvironment({ APP_ORIGIN, NODE_ENV: 'production' }), 'development');
  for (const APP_ORIGIN of [
    undefined,
    '',
    'inválido',
    'https://example.com',
    'https://homolog.example.com',
    'https://localhost.evil.test',
  ])
    assert.equal(getAppEnvironment({ APP_ORIGIN, NODE_ENV: 'production' }), 'unknown');
  assert.equal(getAppEnvironment({ APP_ENV: 'prod', APP_ORIGIN: 'http://localhost' }), 'unknown');
});
