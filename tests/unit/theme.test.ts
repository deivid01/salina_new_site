import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { themeScript } from '../../lib/theme';

for (const saved of [null, 'light', 'dark', 'system', 'invalid']) {
  test(`inicialização antes da hidratação: preferência ${saved}`, () => {
    const document = { documentElement: { dataset: { theme: '' } } };
    runInNewContext(themeScript, {
      document,
      localStorage: {
        getItem: (key: string) => {
          assert.equal(key, 'salina-theme');
          return saved;
        },
      },
      matchMedia: () => {
        throw new Error('Tema não deve consultar o sistema');
      },
    });
    assert.equal(document.documentElement.dataset.theme, saved === 'dark' ? 'dark' : 'light');
  });
}

test('armazenamento indisponível ainda aplica tema claro antes da hidratação', () => {
  const document = { documentElement: { dataset: { theme: '' } } };
  runInNewContext(themeScript, {
    document,
    localStorage: {
      getItem: () => {
        throw new Error('Storage blocked');
      },
    },
  });
  assert.equal(document.documentElement.dataset.theme, 'light');
});
