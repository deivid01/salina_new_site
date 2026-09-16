import { observeRequest, errorResponse } from '../../../../lib/server/errors';
import { serveStoredFile } from '../../../../lib/server/serveFile';

export const runtime = 'nodejs';
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  return observeRequest(request, '/api/media/[file]', 'media.serve', async () => {
    try {
      const { file } = await params;
      const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[
        file.split('.').pop() || ''
      ];
      if (!mime) return new Response(null, { status: 404 });
      return await serveStoredFile(request, file, mime);
    } catch (error) {
      return errorResponse('media.serve', error);
    }
  });
}
export const HEAD = GET;
