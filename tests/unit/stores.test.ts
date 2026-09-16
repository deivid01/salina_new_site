import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORES } from '../../lib/stores';

test('mapas usam posições distintas e links preservam o endereço completo das quatro lojas', () => {
  assert.deepEqual(
    STORES.map((store) => store.name),
    ['América', 'Perimetral', 'Boraceia', 'Borborema'],
  );
  for (const store of STORES) {
    const embed = new URL(store.embed);
    const link = new URL(store.map);
    assert.equal(embed.origin, 'https://www.google.com');
    assert.equal(embed.searchParams.get('output'), 'embed');
    assert.equal(embed.searchParams.get('q'), store.coordinates);
    assert.equal(embed.searchParams.get('z'), '16');
    assert.equal(link.searchParams.get('query'), store.address);
    assert.ok(!embed.searchParams.has('key'));
  }
  assert.equal(new Set(STORES.map((store) => store.coordinates)).size, 4);
});
