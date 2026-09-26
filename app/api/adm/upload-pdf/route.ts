import { NextRequest, NextResponse } from 'next/server';
import { limitedFormData, requireAdmin } from '../../../../lib/server/adminRequest';
import { observeRequest, errorResponse } from '../../../../lib/server/errors';
import { createEdition } from '../../../../lib/server/newspaper';
import { MAX_PDF_BYTES, pdfUpload } from '../../../../lib/server/storage';
import { revalidateEditorial } from '../../../../lib/server/editorialCache';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return observeRequest(req, '/api/adm/upload-pdf', 'newspaper.upload', async () => {
    try {
      await requireAdmin(req, true);
      const form = await limitedFormData(req, MAX_PDF_BYTES + 64 * 1024);
      const { buffer, originalName } = await pdfUpload(form.get('pdf'));
      const edition = await createEdition(
        {
          title: form.get('title'),
          publicationDate: form.get('publicationDate'),
          published: form.get('published') === 'true',
        },
        buffer,
        originalName,
      );
      await revalidateEditorial('newspaper');
      return NextResponse.json({ ok: true, edition, path: edition.pdfUrl }, { status: 201 });
    } catch (error) {
      return errorResponse('newspaper.upload', error);
    }
  });
}
