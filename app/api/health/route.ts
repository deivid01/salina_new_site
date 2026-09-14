import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { getPool } from '../../../lib/server/db';
import { logError } from '../../../lib/server/errors';
import { getUploadDir } from '../../../lib/server/storage';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get('ready') !== '1')
    return Response.json({ status: 'ok' });
  try {
    await getPool().query('SELECT id FROM newspaper_editions LIMIT 1');
    await access(getUploadDir(), constants.R_OK | constants.W_OK);
    return Response.json({ status: 'ok', database: 'ok', storage: 'ok' });
  } catch (error) {
    logError('health.readiness', error);
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
