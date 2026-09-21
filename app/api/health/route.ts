import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { getPool } from '../../../lib/server/db';
import { observeRequest, logError } from '../../../lib/server/errors';
import { getUploadDir } from '../../../lib/server/storage';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  return observeRequest(request, '/api/health', 'health', async () => {
    if (new URL(request.url).searchParams.get('ready') !== '1')
      return Response.json({ status: 'ok' });
    try {
      await getPool().query('SELECT id FROM newspaper_editions LIMIT 1');
      await getPool().query('SELECT id FROM promotions LIMIT 1');
    } catch (error) {
      logError('health.database', error);
      return Response.json({ status: 'unavailable' }, { status: 503 });
    }
    try {
      await access(getUploadDir(), constants.R_OK | constants.W_OK);
    } catch (error) {
      logError('health.storage', error);
      return Response.json({ status: 'unavailable' }, { status: 503 });
    }
    return Response.json({ status: 'ok', database: 'ok', storage: 'ok' });
  });
}
