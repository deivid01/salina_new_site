import { test } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { contactEmail, contactField, mailOptions } from '../../lib/server/mailer';

test('montagem MIME mantém destinatário configurado e anexo em memória sem enviar e-mail', async () => {
  process.env.SMTP_USER = 'site@example.invalid';
  process.env.RH_EMAIL = 'rh@example.invalid';
  const transport = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const result = await transport.sendMail(
    mailOptions(
      { careerStoreId: '1' },
      {
        to: 'ignored@example.invalid',
        cc: 'ignored@example.invalid',
        bcc: 'ignored@example.invalid',
        from: 'ignored@example.invalid',
        replyTo: 'ignored@example.invalid',
        envelope: { from: 'ignored@example.invalid', to: 'ignored@example.invalid' },
        subject: 'Currículo QA',
        text: 'Teste local de formulário.',
        attachments: [{ filename: 'curriculo.pdf', content: Buffer.from('%PDF-1.7\n%%EOF') }],
      },
    ),
  );
  const message = result.message.toString();
  assert.match(message, /To: rh4@salina.com.br/);
  assert.match(message, /Cc: rh@salina.com.br/);
  assert.deepEqual(result.envelope.to, ['rh4@salina.com.br', 'rh@salina.com.br']);
  assert.match(message, /filename=curriculo.pdf/);
  assert.doesNotMatch(message, /ignored@example.invalid/);
  transport.close();
});

test('validação rejeita e-mail e campos inválidos antes de SMTP', () => {
  const form = new FormData();
  form.set('email', 'invalid');
  assert.throws(() => contactEmail(form));
  form.set('email', 'pessoa@example.invalid');
  assert.equal(contactEmail(form), 'pessoa@example.invalid');
  form.set('nome', 'a'.repeat(201));
  assert.throws(() => contactField(form, 'nome'));
});
