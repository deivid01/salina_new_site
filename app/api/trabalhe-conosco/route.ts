import { assertSameOrigin, limitedFormData } from '../../../lib/server/adminRequest';
import { observeRequest, errorResponse, AppError } from '../../../lib/server/errors';
import { sendContactMail, contactField, contactEmail } from '../../../lib/server/mailer';
import { careerRouting } from '../../../lib/server/careerRouting';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  return observeRequest(req, '/api/trabalhe-conosco', 'careers', async () => {
    try {
      assertSameOrigin(req);
      const form = await limitedFormData(req, 5 * 1024 * 1024 + 64 * 1024);
      const nome = contactField(form, 'nome', 200, true);
      const email = contactEmail(form);
      const telefone = contactField(form, 'telefone', 200, false);
      if (form.getAll('loja').length !== 1) {
        throw new AppError(400, 'Selecione uma unidade válida.', 'INVALID_STORE');
      }
      const loja = careerRouting(form.get('loja'));
      const cep = contactField(form, 'cep', 200, false);
      const setor = contactField(form, 'setor', 200, false);
      const escolaridade = contactField(form, 'escolaridade', 200, false);
      const nascimento = contactField(form, 'nascimento', 200, false);
      const primeiroEmprego = contactField(form, 'primeiroEmprego', 200, false);
      const pcd = contactField(form, 'pcd', 200, false);
      const sobre = contactField(form, 'sobre', 10000, true);
      const termos = contactField(form, 'termos', 200, false);
      const autorizacaoDados = contactField(form, 'autorizacaoDados', 200, false);
      const curriculo = form.get('curriculo');

      const attachments: { filename: string; content: Buffer }[] = [];
      if (curriculo !== null && !(curriculo instanceof File)) {
        throw new AppError(400, 'Envie um PDF, DOC ou DOCX de até 5 MB.', 'INVALID_ATTACHMENT');
      }
      if (curriculo instanceof File && curriculo.size > 0) {
        const allowed = new Map([
          ['application/pdf', /\.pdf$/i],
          ['application/msword', /\.doc$/i],
          ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', /\.docx$/i],
        ]);
        if (
          curriculo.size > 5 * 1024 * 1024 ||
          !allowed.get(curriculo.type)?.test(curriculo.name)
        ) {
          throw new AppError(400, 'Envie um PDF, DOC ou DOCX de até 5 MB.', 'INVALID_ATTACHMENT');
        }
        const arrayBuffer = await curriculo.arrayBuffer();
        attachments.push({
          filename: curriculo.name.replaceAll('\\', '/').split('/').pop()!.slice(0, 200),
          content: Buffer.from(arrayBuffer),
        });
      }

      const subjectName = nome
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      await sendContactMail(
        { careerStoreId: loja.id },
        {
          subject: `Currículo - ${subjectName} - Loja ${loja.id} - Site`,
          text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nCEP: ${cep}\nNascimento: ${nascimento}\nLoja: ${loja.label}\nSetor: ${setor}\nEscolaridade: ${escolaridade}\nPrimeiro Emprego: ${primeiroEmprego}\nPCD: ${pcd}\nTermos: ${termos}\nAutorização: ${autorizacaoDados}\n\nSobre:\n${sobre}`,
          attachments,
        },
      );

      return Response.json({ ok: true });
    } catch (e) {
      return errorResponse('careers.send', e);
    }
  });
}
