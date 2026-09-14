import 'server-only';
import { open } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { storagePath } from './storage';
import { AppError } from './errors';

export function parseRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start > end ||
    start >= size ||
    start < 0
  )
    return null;
  return { start, end };
}

export async function serveStoredFile(request: Request, key: string, mime: string) {
  const file = await open(storagePath(key), 'r').catch((error) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      throw new AppError(404, 'Arquivo não disponível.');
    throw error;
  });
  let handedToStream = false;
  try {
    const { size } = await file.stat();
    const headers = new Headers({
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Content-Disposition': `inline; filename="${key}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'",
    });
    const rangeHeader = request.headers.get('range');
    const range = rangeHeader ? parseRange(rangeHeader, size) : { start: 0, end: size - 1 };
    if (!range) {
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Length', String(range.end - range.start + 1));
    if (rangeHeader) headers.set('Content-Range', `bytes ${range.start}-${range.end}/${size}`);
    if (request.method === 'HEAD')
      return new Response(null, { status: rangeHeader ? 206 : 200, headers });
    const stream = file.createReadStream({ start: range.start, end: range.end, autoClose: true });
    handedToStream = true;
    return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
      status: rangeHeader ? 206 : 200,
      headers,
    });
  } finally {
    if (!handedToStream) await file.close();
  }
}
