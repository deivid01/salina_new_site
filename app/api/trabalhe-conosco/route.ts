import { NextRequest, NextResponse } from 'next/server';
import { assertSameOrigin, limitedFormData } from '../../../lib/server/adminRequest';
import { errorResponse, AppError } from '../../../lib/server/errors';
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
    const form = await limitedFormData(req, 5 * 1024 * 1024 + 64 * 1024);
    const nome = contactField(form, 'nome', 200, true);
    const email = contactEmail(form);
    const telefone = contactField(form, 'telefone', 200, false);
    const loja = contactField(form, 'loja', 200, false);
    const setor = contactField(form, 'setor', 200, false);
    const escolaridade = contactField(form, 'escolaridade', 200, false);
    const nascimento = contactField(form, 'nascimento', 200, false);
    const primeiroEmprego = contactField(form, 'primeiroEmprego', 200, false);
    const pcd = contactField(form, 'pcd', 200, false);
    const sobre = contactField(form, 'sobre', 10000, true);
    const termos = contactField(form, 'termos', 200, false);
    const autorizacaoDados = contactField(form, 'autorizacaoDados', 200, false);
    const curriculo = form.get('curriculo');

    const transporter = createMailTransport();

    const attachments: { filename: string; content: Buffer }[] = [];
    if (curriculo instanceof File && curriculo.size > 0) {
      const allowed = new Map([
        ['application/pdf', /\.pdf$/i],
        ['application/msword', /\.doc$/i],
        ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', /\.docx$/i],
      ]);
      if (curriculo.size > 5 * 1024 * 1024 || !allowed.get(curriculo.type)?.test(curriculo.name)) {
        throw new AppError(400, 'Envie um PDF, DOC ou DOCX de até 5 MB.');
      }
      const arrayBuffer = await curriculo.arrayBuffer();
      attachments.push({
        filename: curriculo.name.replaceAll('\\', '/').split('/').pop()!.slice(0, 200),
        content: Buffer.from(arrayBuffer),
      });
    }

    await transporter.sendMail(
      mailOptions('RH_EMAIL', {
        subject: `Trabalhe Conosco - ${nome}`,
        text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nNascimento: ${nascimento}\nLoja: ${loja}\nSetor: ${setor}\nEscolaridade: ${escolaridade}\nPrimeiro Emprego: ${primeiroEmprego}\nPCD: ${pcd}\nTermos: ${termos}\nAutorização: ${autorizacaoDados}\n\nSobre:\n${sobre}`,
        attachments,
      }),
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse('careers.send', e);
  }
}
