import './env';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getPool } from '../lib/server/db';
import { createEdition } from '../lib/server/newspaper';
import { logError } from '../lib/server/errors';

async function run() {
  const [file, publicationDate, title] = process.argv.slice(2);
  if (!file || !publicationDate || !title) {
    throw new Error('Uso: npm run db:import-journal -- caminho.pdf AAAA-MM-DD "Título da edição"');
  }
  const edition = await createEdition(
    { title, publicationDate, published: false },
    await readFile(file),
    path.basename(file),
  );
  console.log(`Rascunho importado: ${edition.id}. Revise e publique em /adm/dashboard.`);
}
run()
  .catch((error) => {
    logError('newspaper.import', error);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
