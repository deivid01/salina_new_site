import { NextRequest, NextResponse } from 'next/server';
import { limitedFormData, requireAdmin } from '../../../../lib/server/adminRequest';
import { getCampanhaData, mutateCampaign } from '../../../../lib/server/campaign';
import { errorResponse } from '../../../../lib/server/errors';
import { MAX_IMAGE_BYTES } from '../../../../lib/server/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return NextResponse.json(await getCampanhaData(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse('campaign.read', error);
  }
}
export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request, true);
    const form = await limitedFormData(request, MAX_IMAGE_BYTES + 64 * 1024);
    return NextResponse.json({ ok: true, data: await mutateCampaign(form) });
  } catch (error) {
    return errorResponse('campaign.update', error);
  }
}
