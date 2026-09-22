import { NextRequest } from 'next/server';
import { getCampanhaData } from '../../../../../lib/server/campaign';
import { campaignStatus } from '../../../../../lib/campaign';
import { isAdminRequest } from '../../../../../lib/adminAuth';
import { serveStoredFile } from '../../../../../lib/server/serveFile';
import { observeRequest, errorResponse } from '../../../../../lib/server/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return observeRequest(
    request,
    '/api/campanha/[id]/regulamento',
    'campaign.regulation',
    async () => {
      try {
        const { id } = await params;
        const data = await getCampanhaData();
        const item = data.campanhas.find((candidate) => candidate.id === id);
        if (
          !item?.regulationKey ||
          (!(data.ativa && campaignStatus(item, Date.now()) === 'active') &&
            !(await isAdminRequest(request)))
        )
          return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
        return await serveStoredFile(request, item.regulationKey, 'application/pdf');
      } catch (error) {
        return errorResponse('campaign.regulation', error);
      }
    },
  );
}
export const HEAD = GET;
