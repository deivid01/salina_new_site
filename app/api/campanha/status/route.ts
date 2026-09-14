import { getCampanhaData } from '../../../../lib/server/campaign';
import { errorResponse } from '../../../../lib/server/errors';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { ativa } = await getCampanhaData();
    return Response.json({ visible: ativa }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse('campaign.status', error);
  }
}
