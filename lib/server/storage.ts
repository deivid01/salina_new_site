import 'server-only';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import { z } from 'zod';
import { getPool } from './db';
import { AppError, ConfigurationError, logError } from './errors';

export const MAX_PDF_BYTES = 30 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const keyPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(pdf|jpg|png|webp)$/;

export function getUploadDir() {
  const configured = process.env.UPLOAD_DIR;
  if (!configured && process.env.NODE_ENV === 'production')
    throw new ConfigurationError('UPLOAD_DIR obrigatório.');
  if (configured && !path.isAbsolute(configured))
    throw new ConfigurationError('UPLOAD_DIR deve ser absoluto.');
  // This directory is supplied at runtime and is not part of a deployment bundle.
  const directory = path.resolve(/*turbopackIgnore: true*/ configured || '.data/uploads');
  if (process.env.NODE_ENV === 'production') {
    const relative = path.relative(process.cwd(), directory);
    if (!relative || (!relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))) {
      throw new ConfigurationError('UPLOAD_DIR de produção deve ficar fora do checkout.');
    }
  }
  return directory;
}

export function storagePath(key: string) {
  if (!keyPattern.test(key)) throw new AppError(400, 'Identificador de arquivo inválido.');
  // Runtime uploads live outside the release and must not enter Next.js file tracing.
  return path.join(/*turbopackIgnore: true*/ getUploadDir(), key);
}

export async function storeFile(buffer: Buffer, extension: string) {
  const key = `${randomUUID()}.${extension}`;
  const filePath = storagePath(key);
  await mkdir(getUploadDir(), { recursive: true, mode: 0o750 });
  const file = await open(filePath, 'wx', 0o640);
  try {
    await file.writeFile(buffer);
    await file.sync();
  } finally {
    await file.close();
  }
  return key;
}

export function validatePdf(buffer: Buffer) {
  if (buffer.length === 0 || buffer.length > MAX_PDF_BYTES) {
    throw new AppError(400, 'O PDF deve ter até 30 MB.');
  }
  if (
    !/^%PDF-\d\.\d/.test(buffer.subarray(0, 8).toString('ascii')) ||
    !buffer.subarray(-2048).includes(Buffer.from('%%EOF'))
  ) {
    throw new AppError(400, 'O arquivo enviado não é um PDF válido.');
  }
}

export async function pdfUpload(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) {
    throw new AppError(400, 'Selecione um arquivo .pdf com tipo application/pdf.');
  }
  if (file.size > MAX_PDF_BYTES) throw new AppError(400, 'O PDF deve ter até 30 MB.');
  const buffer = Buffer.from(await file.arrayBuffer());
  validatePdf(buffer);
  return { buffer, originalName: path.basename(file.name.replaceAll('\\', '/')).slice(0, 200) };
}

export async function imageUpload(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    throw new AppError(400, 'Selecione uma imagem de até 5 MB.');
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const formats = [
    {
      type: 'image/png',
      ext: 'png',
      match: /\.png$/i,
      valid: buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    },
    {
      type: 'image/jpeg',
      ext: 'jpg',
      match: /\.jpe?g$/i,
      valid: buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255,
    },
    {
      type: 'image/webp',
      ext: 'webp',
      match: /\.webp$/i,
      valid:
        buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
    },
  ];
  const format = formats.find(
    (format) => format.type === file.type && format.match.test(file.name) && format.valid,
  );
  if (!format) throw new AppError(400, 'A imagem deve ser um JPG, PNG ou WebP válido.');
  return storeFile(buffer, format.ext);
}

export const editionInput = z.object({
  title: z.string().trim().min(1).max(160),
  publicationDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
  published: z.boolean(),
});

export async function cleanStorageGarbage() {
  const { rows } = await getPool().query<{ storage_key: string }>(
    'SELECT storage_key FROM storage_garbage ORDER BY created_at LIMIT 100',
  );
  for (const row of rows) {
    try {
      await unlink(storagePath(row.storage_key)).catch((error) => {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      });
      await getPool().query('DELETE FROM storage_garbage WHERE storage_key = $1', [
        row.storage_key,
      ]);
    } catch (error) {
      logError('storage.cleanup', error);
    }
  }
}
