import { observeRequest } from '../../../lib/server/errors';
import { publicPromotions } from '../../../lib/server/promotions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  return observeRequest(request, '/api/promocoes', 'promotions.public', async () =>
    Response.json(await publicPromotions(), { headers: { 'Cache-Control': 'no-store' } }),
  );
}
