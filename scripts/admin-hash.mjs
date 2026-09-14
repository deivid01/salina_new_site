import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

async function passwordPrompt(label) {
  if (!process.stdin.isTTY) throw new Error('Execute em um terminal interativo.');
  process.stdout.write(label);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding('utf8');
  return new Promise((resolve, reject) => {
    let value = '';
    const done = () => {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
    };
    const onData = (data) => {
      for (const character of data) {
        if (character === '\u0003') {
          done();
          reject(new Error('Cancelado.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          done();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') value = value.slice(0, -1);
        else if (character >= ' ') value += character;
      }
    };
    process.stdin.on('data', onData);
  });
}

try {
  const password = await passwordPrompt(
    'Nova senha administrativa (mínimo 12 caracteres, entrada oculta): ',
  );
  const confirmation = await passwordPrompt('Repita a senha: ');
  if (password.length < 12 || password.length > 1024 || password !== confirmation)
    throw new Error('Senha fora do limite ou confirmação diferente.');
  const salt = randomBytes(16);
  const hash = await promisify(scrypt)(password, salt, 64);
  console.log(`ADM_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${hash.toString('hex')}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
