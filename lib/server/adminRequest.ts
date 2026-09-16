import 'server-only';
import type { NextRequest } from 'next/server';
import { getAppOrigin, isAdminRequest } from '../adminAuth';
import { AppError } from './errors';

export function assertSameOrigin(request: Request) {
  if (
    request.headers.get('origin') !== getAppOrigin() ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  ) {
    throw new AppError(403, 'Origem da solicitação não autorizada.');
  }
}

export async function requireAdmin(request: NextRequest, mutation = false) {
  if (!(await isAdminRequest(request))) throw new AppError(401, 'Não autorizado.');
  if (mutation) assertSameOrigin(request);
}

export async function limitedFormData(request: Request, limit: number) {
  return (await limitedRequest(request, limit)).formData().catch(() => {
    throw new AppError(400, 'Formulário inválido.', 'INVALID_FORM');
  });
}

export async function limitedJson(request: Request, limit = 8192): Promise<unknown> {
  return (await limitedRequest(request, limit)).json().catch(() => {
    throw new AppError(400, 'JSON inválido.');
  });
}

async function limitedRequest(request: Request, limit: number) {
  if (Number(request.headers.get('content-length')) > limit)
    throw new AppError(413, 'Arquivo ou formulário excede o limite permitido.');
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, 'Corpo da solicitação ausente.');
  const parts: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new AppError(413, 'Arquivo ou formulário excede o limite permitido.');
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(Buffer.concat(parts), {
    headers: { 'Content-Type': request.headers.get('content-type') || '' },
  });
}
