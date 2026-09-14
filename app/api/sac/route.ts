import { NextRequest, NextResponse } from 'next/server';
import { assertSameOrigin, limitedFormData } from '../../../lib/server/adminRequest';
import { errorResponse } from '../../../lib/server/errors';
import {
  createMailTransport,
  mailOptions,
  contactField,
  contactEmail,
} from '../../../lib/server/mailer';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const form = await limitedFormData(req, 64 * 1024);
    const nome = contactField(form, 'nome', 200, true);
    const email = contactEmail(form);
    const telefone = contactField(form, 'telefone', 200, false);
    const assunto = contactField(form, 'assunto', 200, false);
    const mensagem = contactField(form, 'mensagem', 10000, true);

    const transporter = createMailTransport();

    await transporter.sendMail(
      mailOptions('SAC_EMAIL', {
        subject: `SAC - ${assunto}`,
        replyTo: email,
        text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nAssunto: ${assunto}\n\nMensagem:\n${mensagem}`,
      }),
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse('sac.send', e);
  }
}
