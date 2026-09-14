import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { access } from 'node:fs/promises';
import type { PoolClient } from 'pg';
import type { NewspaperEdition } from '../newspaper';
import { getPool, transaction } from './db';
import { AppError, logError } from './errors';
import { cleanStorageGarbage, editionInput, storagePath, storeFile, validatePdf } from './storage';

export type EditionRow = {
  id: string;
  title: string;
  publication_date: string;
  original_name: string;
  storage_key: string;
  byte_size: number;
  sha256: string;
  published: boolean;
  created_at: Date;
  updated_at: Date;
};
const columns =
  'id, title, publication_date::text, original_name, storage_key, byte_size, sha256, published, created_at, updated_at';

export function mapEdition(row: EditionRow): NewspaperEdition {
  return {
    id: row.id,
    title: row.title,
    publicationDate: row.publication_date,
    originalName: row.original_name,
    byteSize: row.byte_size,
    published: row.published,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    pdfUrl: `/api/jornal/${row.id}/pdf`,
  };
}

export async function currentEdition() {
  const { rows } = await getPool().query<EditionRow>(
    `SELECT ${columns} FROM newspaper_editions WHERE published`,
  );
  return rows[0] || null;
}

export async function findEdition(id: string) {
  const { rows } = await getPool().query<EditionRow>(
    `SELECT ${columns} FROM newspaper_editions WHERE id = $1`,
    [id],
  );
  return rows[0] || null;
}

export async function listEditions(page = 1) {
  const { rows } = await getPool().query<EditionRow>(
    `SELECT ${columns} FROM newspaper_editions ORDER BY created_at DESC, id LIMIT 21 OFFSET $1`,
    [(page - 1) * 20],
  );
  return { editions: rows.slice(0, 20).map(mapEdition), hasMore: rows.length > 20 };
}

async function lockEditions(client: PoolClient) {
  await client.query('SELECT pg_advisory_xact_lock(43127, 1)');
}

export async function createEdition(input: unknown, buffer: Buffer, originalName: string) {
  const parsed = editionInput.safeParse(input);
  if (!parsed.success)
    throw new AppError(400, 'Informe título, data válida e estado de publicação.');
  validatePdf(buffer);
  const { title, publicationDate, published } = parsed.data;
  // An unreferenced file after an interrupted commit is safer than deleting a possibly committed PDF.
  const storageKey = await storeFile(buffer, 'pdf');
  return transaction(async (client) => {
    await lockEditions(client);
    if (published)
      await client.query(
        'UPDATE newspaper_editions SET published = false, updated_at = now() WHERE published',
      );
    const { rows } = await client.query<EditionRow>(
      `INSERT INTO newspaper_editions
      (id, title, publication_date, original_name, storage_key, byte_size, sha256, published)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${columns}`,
      [
        randomUUID(),
        title,
        publicationDate,
        originalName,
        storageKey,
        buffer.length,
        createHash('sha256').update(buffer).digest('hex'),
        published,
      ],
    );
    return mapEdition(rows[0]);
  });
}

export async function updateEdition(id: string, input: unknown) {
  const parsed = editionInput.safeParse(input);
  if (!parsed.success)
    throw new AppError(400, 'Informe título, data válida e estado de publicação.');
  return transaction(async (client) => {
    await lockEditions(client);
    const { rows: existing } = await client.query<EditionRow>(
      `SELECT ${columns} FROM newspaper_editions WHERE id = $1 FOR UPDATE`,
      [id],
    );
    if (!existing[0]) throw new AppError(404, 'Edição não encontrada.');
    if (parsed.data.published) {
      await access(storagePath(existing[0].storage_key));
      await client.query(
        'UPDATE newspaper_editions SET published = false, updated_at = now() WHERE published AND id <> $1',
        [id],
      );
    }
    const { rows } = await client.query<EditionRow>(
      `UPDATE newspaper_editions SET title=$2, publication_date=$3, published=$4, updated_at=now() WHERE id=$1 RETURNING ${columns}`,
      [id, parsed.data.title, parsed.data.publicationDate, parsed.data.published],
    );
    return mapEdition(rows[0]);
  });
}

export async function deleteEdition(id: string) {
  await transaction(async (client) => {
    await lockEditions(client);
    const { rows } = await client.query<EditionRow>(
      `SELECT ${columns} FROM newspaper_editions WHERE id=$1 FOR UPDATE`,
      [id],
    );
    if (!rows[0]) throw new AppError(404, 'Edição não encontrada.');
    if (rows[0].published) throw new AppError(409, 'Despublique a edição antes de excluí-la.');
    await client.query('INSERT INTO storage_garbage (storage_key) VALUES ($1)', [
      rows[0].storage_key,
    ]);
    await client.query('DELETE FROM newspaper_editions WHERE id=$1', [id]);
  });
  await cleanStorageGarbage().catch((error) => logError('storage.cleanup.afterDelete', error));
}
