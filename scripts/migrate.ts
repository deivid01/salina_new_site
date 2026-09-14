import './env';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { getPool, transaction } from '../lib/server/db';
import { getUploadDir } from '../lib/server/storage';
import { normalizeLegacyCampaign } from '../lib/campaign';
import { logError } from '../lib/server/errors';

async function migrate() {
  await transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(43127, 0)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    const files = (await readdir('migrations')).filter((name) => /^\d+.*\.sql$/.test(name)).sort();
    for (const name of files) {
      const sql = await readFile(path.join('migrations', name), 'utf8');
      const checksum = createHash('sha256').update(sql.replaceAll('\r\n', '\n')).digest('hex');
      const { rows } = await client.query<{ checksum: string }>(
        'SELECT checksum FROM schema_migrations WHERE name=$1',
        [name],
      );
      if (rows[0]) {
        if (rows[0].checksum !== checksum)
          throw new Error(`Migration já aplicada foi alterada: ${name}`);
        console.log(`${name}: já aplicada.`);
      } else {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1,$2)', [
          name,
          checksum,
        ]);
        console.log(`${name}: aplicada.`);
      }
    }
    const data = normalizeLegacyCampaign(JSON.parse(await readFile('data/campanha.json', 'utf8')));
    await client.query(
      "INSERT INTO site_content (key, data) VALUES ('campaign', $1) ON CONFLICT DO NOTHING",
      [JSON.stringify(data)],
    );
  });
  await mkdir(getUploadDir(), { recursive: true, mode: 0o750 });
}
migrate()
  .catch((error) => {
    logError('migrations', error);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
