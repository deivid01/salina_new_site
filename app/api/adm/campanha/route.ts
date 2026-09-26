import { NextRequest, NextResponse } from 'next/server';
import { limitedFormData, requireAdmin } from '../../../../lib/server/adminRequest';
import { getCampanhaData, mutateCampaign } from '../../../../lib/server/campaign';
import { observeRequest, errorResponse } from '../../../../lib/server/errors';
import { MAX_IMAGE_BYTES, MAX_PDF_BYTES } from '../../../../lib/server/storage';
import { revalidateEditorial } from '../../../../lib/server/editorialCache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return observeRequest(request, '/api/adm/campanha', 'campaign.read', async () => {
    try {
      await requireAdmin(request);
      return NextResponse.json(await getCampanhaData(), {
        headers: { 'Cache-Control': 'no-store' },
      });
    } catch (error) {
      return errorResponse('campaign.read', error);
    }
  });
}
export async function POST(request: NextRequest) {
  return observeRequest(request, '/api/adm/campanha', 'campaign.update', async () => {
    try {
      await requireAdmin(request, true);
      const form = await limitedFormData(request, MAX_IMAGE_BYTES + MAX_PDF_BYTES + 64 * 1024);
      const data = await mutateCampaign(form);
      await revalidateEditorial('campaign');
      return NextResponse.json({ ok: true, data });
    } catch (error) {
      return errorResponse('campaign.update', error);
    }
  });
}
