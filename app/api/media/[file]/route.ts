import { observeRequest, errorResponse } from '../../../../lib/server/errors';
import { serveStoredFile } from '../../../../lib/server/serveFile';
import { NextRequest } from 'next/server';
import { isAdminRequest } from '../../../../lib/adminAuth';
import { campaignMediaAccess } from '../../../../lib/server/campaign';
import { promotionMediaAccess } from '../../../../lib/server/promotions';

export const runtime = 'nodejs';
export async function GET(request: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  return observeRequest(request, '/api/media/[file]', 'media.serve', async () => {
    try {
      const { file } = await params;
      const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[
        file.split('.').pop() || ''
      ];
      if (!mime) return new Response(null, { status: 404 });
      const access = (await promotionMediaAccess(file)) ?? (await campaignMediaAccess(file));
      if (access !== true && !(await isAdminRequest(request)))
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
      return await serveStoredFile(request, file, mime);
    } catch (error) {
      return errorResponse('media.serve', error);
    }
  });
}
export const HEAD = GET;
