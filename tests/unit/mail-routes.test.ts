import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import { POST as careers } from '../../app/api/trabalhe-conosco/route';
import { POST as sac } from '../../app/api/sac/route';

const secret = 'smtp-password-private-test';
const candidate = {
  nome: 'Candidata Confidencial QA',
  email: 'candidate-private@example.invalid',
  telefone: '16999998888',
  sobre: 'Mensagem privada de candidatura 123.456.789-00',
};
const cv = Buffer.from('%PDF-1.7\nCURRICULO-CONFIDENCIAL-TESTE\n%%EOF');

function setup(t: TestContext) {
  const env = {
    APP_ORIGIN: 'http://localhost:43127',
    SMTP_HOST: 'smtp.example.invalid',
    SMTP_PORT: '587',
    SMTP_USER: 'site@example.invalid',
    SMTP_PASS: secret,
    RH_EMAIL: 'rh@example.invalid',
    SAC_EMAIL: 'sac@example.invalid',
  };
  for (const [key, value] of Object.entries(env)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  const logs: string[] = [];
  for (const method of ['info', 'warn', 'error'] as const)
    t.mock.method(console, method, (line: string) => logs.push(line));
  t.after(() => {
    const output = logs.join('\n');
    for (const value of [
      ...Object.values(candidate),
      secret,
      cv.toString(),
      'smtp.example.invalid',
      'site@example.invalid',
      'rh@example.invalid',
      'sac@example.invalid',
    ])
      assert.ok(!output.includes(value), `Sensitive log data: ${value}`);
    for (const line of logs) {
      const entry = JSON.parse(line);
      assert.ok(
        entry.timestamp &&
          entry.level &&
          entry.event &&
          entry.requestId &&
          entry.route &&
          entry.method,
      );
    }
  });
  return logs;
}

function request(form = formData(), route = '/api/trabalhe-conosco') {
  return new Request(`http://localhost:43127${route}`, {
    method: 'POST',
    headers: { Origin: 'http://localhost:43127', 'X-Request-Id': candidate.email },
    body: form,
  });
}
function formData() {
  const form = new FormData();
  for (const [key, value] of Object.entries(candidate)) form.set(key, value);
  form.set('loja', '1');
  form.set('curriculo', new File([cv], 'curriculo.pdf', { type: 'application/pdf' }));
  return form;
}

test('candidatura envia anexo em memória e só confirma após aceitação SMTP; TLS 465/587', async (t) => {
  const logs = setup(t);
  let sent: Mail.Options | undefined;
  let options: Record<string, unknown> = {};
  let closed = 0;
  t.mock.method(nodemailer, 'createTransport', (input: Record<string, unknown>) => {
    options = input;
    return {
      sendMail: async (message: Mail.Options) => {
        sent = message;
        return { accepted: [message.to, message.cc], rejected: [] };
      },
      close: () => closed++,
    };
  });
  for (const port of ['587', '465']) {
    process.env.SMTP_PORT = port;
    const response = await careers(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.match(response.headers.get('X-Request-Id')!, /^[0-9a-f-]{36}$/);
    assert.equal(options.secure, port === '465');
    assert.equal(options.requireTLS, port !== '465');
    assert.equal(options.disableFileAccess, true);
    assert.equal(options.disableUrlAccess, true);
    assert.equal(options.logger, false);
    assert.equal(options.debug, false);
    assert.equal(options.tls, undefined);
    assert.equal(sent?.to, 'rh4@salina.com.br');
    assert.equal(sent?.cc, 'rh@salina.com.br');
    assert.equal(sent?.attachments?.[0].filename, 'curriculo.pdf');
    assert.deepEqual(sent?.attachments?.[0].content, cv);
    const correlated = logs
      .map((line) => JSON.parse(line))
      .filter((entry) => entry.requestId === response.headers.get('X-Request-Id'));
    assert.deepEqual(
      correlated.map((entry) => entry.event),
      ['careers.started', 'careers.completed'],
    );
    assert.ok(correlated[1].durationMs >= 0);
  }
  assert.equal(closed, 2);
});

test('configuração ausente/inválida retorna MAIL_NOT_CONFIGURED sem abrir transporte', async (t) => {
  const logs = setup(t);
  const transport = t.mock.method(nodemailer, 'createTransport', () => {
    throw new Error('must not connect');
  });
  for (const [variable, value] of [
    ['SMTP_HOST', ''],
    ['SMTP_USER', ''],
    ['SMTP_PASS', ''],
    ['SMTP_PORT', 'invalid'],
    ['SMTP_PORT', '0'],
    ['SMTP_PORT', '65536'],
    ['SMTP_USER', 'not-an-email'],
  ]) {
    const previous = process.env[variable];
    process.env[variable] = value;
    const response = await careers(request());
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, 'MAIL_NOT_CONFIGURED');
    process.env[variable] = previous;
  }
  assert.equal(transport.mock.callCount(), 0);
  assert.ok(logs.some((line) => JSON.parse(line).event === 'mail.configuration.unavailable'));
});

test('falhas SMTP de conexão, autenticação, rejeição e erros internos são distinguíveis sem vazar mensagens', async (t) => {
  const logs = setup(t);
  let code: string | undefined;
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => {
      throw Object.assign(new Error(`${secret} ${candidate.email}\n${candidate.telefone}`), {
        code,
        responseCode: 535,
        response: candidate.sobre,
        rejected: [candidate.email],
      });
    },
    close() {},
  }));
  for (const [providerCode, expected, status] of [
    ['ECONNECTION', 'SMTP_CONNECTION_FAILED', 503],
    ['ETIMEDOUT', 'SMTP_CONNECTION_FAILED', 503],
    ['EAUTH', 'SMTP_AUTH_FAILED', 503],
    ['EENVELOPE', 'SMTP_SEND_FAILED', 503],
    ['EMESSAGE', 'SMTP_SEND_FAILED', 503],
    [undefined, 'INTERNAL_ERROR', 500],
  ] as const) {
    code = providerCode;
    const response = await careers(request());
    const body = await response.json();
    assert.equal(response.status, status);
    assert.equal(body.code, expected);
    assert.ok(!JSON.stringify(body).includes(secret));
    assert.ok(
      logs.some((line) => {
        const entry = JSON.parse(line);
        return (
          entry.requestId === response.headers.get('X-Request-Id') && entry.errorCode === expected
        );
      }),
    );
  }
});

test('SMTP sem destinatário aceito nunca retorna sucesso', async (t) => {
  setup(t);
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => ({ accepted: [], rejected: [candidate.email] }),
    close() {},
  }));
  const response = await careers(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'SMTP_SEND_FAILED');
});

test('encerramento SMTP sem código do Nodemailer é falha de conexão', async (t) => {
  setup(t);
  let message = 'Connection closed';
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => {
      throw new Error(message);
    },
    close() {},
  }));
  for (const value of ['Connection closed', 'Unexpected socket close']) {
    message = value;
    const response = await careers(request());
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, 'SMTP_CONNECTION_FAILED');
  }
});

test('valida formulário e currículo antes de consultar configuração SMTP', async (t) => {
  setup(t);
  delete process.env.SMTP_HOST;
  const transport = t.mock.method(nodemailer, 'createTransport', () => {
    throw new Error('must not connect');
  });
  for (const file of [
    new File(['invalid'], 'curriculo.exe', { type: 'application/octet-stream' }),
    new File([cv], 'curriculo.doc', { type: 'application/pdf' }),
    new File([Buffer.alloc(5 * 1024 * 1024 + 1)], 'curriculo.pdf', { type: 'application/pdf' }),
    'invalid',
  ]) {
    const form = formData();
    form.set('curriculo', file);
    const response = await careers(request(form));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, 'INVALID_ATTACHMENT');
  }
  const form = formData();
  form.set('email', 'invalid');
  const response = await careers(request(form));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, 'INVALID_FORM');
  const oversized = formData();
  oversized.set(
    'curriculo',
    new File([Buffer.alloc(6 * 1024 * 1024)], 'curriculo.pdf', { type: 'application/pdf' }),
  );
  assert.equal((await careers(request(oversized))).status, 413);
  assert.equal(transport.mock.callCount(), 0);
});

test('SAC usa o mesmo contrato seguro de falha SMTP', async (t) => {
  const logs = setup(t);
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => {
      throw Object.assign(new Error(secret), { code: 'EAUTH' });
    },
    close() {},
  }));
  const form = formData();
  form.delete('curriculo');
  form.set('mensagem', candidate.sobre);
  const response = await sac(request(form, '/api/sac'));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'SMTP_AUTH_FAILED');
  assert.ok(logs.some((line) => JSON.parse(line).event === 'sac.send'));
});

test('todas as lojas enviam uma mensagem com cópia central, campos e currículo, sem depender de RH_EMAIL', async (t) => {
  setup(t);
  const sent: Mail.Options[] = [];
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async (message: Mail.Options) => {
      sent.push(message);
      return { accepted: [message.to, message.cc], rejected: [] };
    },
    close() {},
  }));
  const fields = {
    cep: '14940000',
    nascimento: '2000-01-01',
    setor: 'Caixa',
    escolaridade: 'Ensino médio',
    primeiroEmprego: 'on',
    pcd: 'on',
    termos: 'on',
    autorizacaoDados: 'on',
  };
  const stores = [
    ['1', 'Loja 1 - Jardim América - Ibitinga', 'rh4@salina.com.br'],
    ['4', 'Loja 4 - Perimetral - Ibitinga', 'rh4@salina.com.br'],
    ['3', 'Loja 3 - Boracéia', 'rh2@salina.com.br'],
    ['5', 'Loja 5 - Borborema', 'rh2@salina.com.br'],
    ['7', 'Loja 7 - Centenário - Ibitinga', 'rh7@salina.com.br'],
  ];
  for (const legacy of [undefined, '', 'invalid', 'override@example.invalid']) {
    if (legacy === undefined) delete process.env.RH_EMAIL;
    else process.env.RH_EMAIL = legacy;
    for (const [id, label, recipient] of stores) {
      const form = formData();
      form.set('loja', id);
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      for (const key of ['to', 'cc', 'bcc', 'from', 'replyTo', 'recipient', 'RH_EMAIL'])
        form.set(key, 'override@example.invalid');
      const before = sent.length;
      assert.equal((await careers(request(form))).status, 200);
      assert.equal(sent.length, before + 1);
      const message = sent.at(-1)!;
      assert.equal(message.to, recipient);
      assert.equal(message.cc, 'rh@salina.com.br');
      assert.equal(message.bcc, undefined);
      assert.equal(message.replyTo, undefined);
      assert.deepEqual(message.from, { name: 'Site Salina', address: 'site@example.invalid' });
      assert.equal(message.subject, `Currículo - ${candidate.nome} - Loja ${id} - Site`);
      assert.ok(String(message.text).includes(`Loja: ${label}`));
      for (const value of [...Object.values(candidate), ...Object.values(fields)])
        assert.ok(String(message.text).includes(value));
      assert.equal(message.attachments?.[0].filename, 'curriculo.pdf');
      assert.deepEqual(message.attachments?.[0].content, cv);
      assert.ok(!JSON.stringify(message).includes('override@example.invalid'));
    }
  }
});

test('lojas ausentes, desconhecidas, duplicadas ou manipuladas não abrem transporte', async (t) => {
  setup(t);
  const transport = t.mock.method(nodemailer, 'createTransport', () => {
    throw new Error('must not connect');
  });
  for (const id of [
    null,
    '',
    '2',
    '01',
    '1 ',
    'Loja América',
    '__proto__',
    'constructor',
    'rh4@salina.com.br',
    '1\r\nBcc: injected@example.invalid',
    new File(['1'], 'loja.txt'),
  ]) {
    const form = formData();
    if (id === null) form.delete('loja');
    else form.set('loja', id);
    const response = await careers(request(form));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, 'INVALID_STORE');
  }
  const form = formData();
  form.append('loja', '7');
  assert.equal((await careers(request(form))).status, 400);
  assert.equal(transport.mock.callCount(), 0);
});

test('nome no assunto não permite controles ou quebras de cabeçalho', async (t) => {
  setup(t);
  let sent: Mail.Options | undefined;
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async (message: Mail.Options) => {
      sent = message;
      return { accepted: [message.to, message.cc], rejected: [] };
    },
    close() {},
  }));
  const form = formData();
  form.set('nome', 'João\r\nBcc: injected@example.invalid\u0000\u2028\u202e Silva');
  assert.equal((await careers(request(form))).status, 200);
  assert.equal(
    sent?.subject,
    'Currículo - João Bcc: injected@example.invalid Silva - Loja 1 - Site',
  );
  assert.doesNotMatch(sent!.subject!, /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u);
  assert.equal(sent?.to, 'rh4@salina.com.br');
  assert.equal(sent?.cc, 'rh@salina.com.br');
  assert.equal(sent?.bcc, undefined);
});

test('rejeição da cópia central não confirma sucesso e origem externa não abre SMTP', async (t) => {
  setup(t);
  const transport = t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => ({ accepted: ['rh4@salina.com.br'], rejected: ['rh@salina.com.br'] }),
    close() {},
  }));
  const response = await careers(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'SMTP_SEND_FAILED');
  const crossOrigin = request();
  crossOrigin.headers.set('Origin', 'https://external.example.invalid');
  assert.equal((await careers(crossOrigin)).status, 403);
  assert.equal(transport.mock.callCount(), 1);
});

test('SAC mantém destinatário de ambiente e Reply-To validado', async (t) => {
  setup(t);
  let sent: Mail.Options | undefined;
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async (message: Mail.Options) => {
      sent = message;
      return { accepted: [message.to], rejected: [] };
    },
    close() {},
  }));
  const form = formData();
  form.set('mensagem', candidate.sobre);
  assert.equal((await sac(request(form, '/api/sac'))).status, 200);
  assert.equal(sent?.to, 'sac@example.invalid');
  assert.equal(sent?.cc, undefined);
  assert.equal(sent?.replyTo, candidate.email);
  delete process.env.SAC_EMAIL;
  assert.equal((await sac(request(form, '/api/sac'))).status, 503);
});
