import { observeRequest, errorResponse } from '../../../../lib/server/errors';
import { currentEdition, mapEdition } from '../../../../lib/server/newspaper';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  return observeRequest(request, '/api/jornal/atual', 'newspaper.current', async () => {
    try {
      const edition = await currentEdition();
      return Response.json(
        { edition: edition ? mapEdition(edition) : null },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    } catch (error) {
      return errorResponse('newspaper.current', error);
    }
  });
}
