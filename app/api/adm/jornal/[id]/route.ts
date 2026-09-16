import { NextRequest } from 'next/server';
import { z } from 'zod';
import { limitedJson, requireAdmin } from '../../../../../lib/server/adminRequest';
import { observeRequest, AppError, errorResponse } from '../../../../../lib/server/errors';
import { deleteEdition, updateEdition } from '../../../../../lib/server/newspaper';

type Context = { params: Promise<{ id: string }> };
async function editionId(context: Context) {
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) throw new AppError(400, 'Edição inválida.');
  return id;
}
export async function PATCH(request: NextRequest, context: Context) {
  return observeRequest(request, '/api/adm/jornal/[id]', 'newspaper.update', async () => {
    try {
      await requireAdmin(request, true);
      return Response.json({
        ok: true,
        edition: await updateEdition(await editionId(context), await limitedJson(request)),
      });
    } catch (error) {
      return errorResponse('newspaper.update', error);
    }
  });
}
export async function DELETE(request: NextRequest, context: Context) {
  return observeRequest(request, '/api/adm/jornal/[id]', 'newspaper.delete', async () => {
    try {
      await requireAdmin(request, true);
      await deleteEdition(await editionId(context));
      return Response.json({ ok: true });
    } catch (error) {
      return errorResponse('newspaper.delete', error);
    }
  });
}
