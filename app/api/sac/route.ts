import { assertSameOrigin, limitedFormData } from '../../../lib/server/adminRequest';
import { observeRequest, errorResponse } from '../../../lib/server/errors';
import { sendContactMail, contactField, contactEmail } from '../../../lib/server/mailer';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  return observeRequest(req, '/api/sac', 'sac', async () => {
    try {
      assertSameOrigin(req);
      const form = await limitedFormData(req, 64 * 1024);
      const nome = contactField(form, 'nome', 200, true);
      const email = contactEmail(form);
      const telefone = contactField(form, 'telefone', 200, false);
      const assunto = contactField(form, 'assunto', 200, false);
      const mensagem = contactField(form, 'mensagem', 10000, true);

      await sendContactMail('SAC_EMAIL', {
        subject: `SAC - ${assunto}`,
        replyTo: email,
        text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nAssunto: ${assunto}\n\nMensagem:\n${mensagem}`,
      });

      return Response.json({ ok: true });
    } catch (e) {
      return errorResponse('sac.send', e);
    }
  });
}
