import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
export const MAX_PASSWORD_LENGTH = 1024;

export function validatePassword(password, confirmation) {
  if (password.length < 12 || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('A senha deve ter entre 12 e 1024 caracteres.');
  }
  if (password !== confirmation) throw new Error('As senhas não conferem.');
}

export async function generatePasswordHash(password, confirmation) {
  validatePassword(password, confirmation);
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

// Uma única sessão preserva o LF de CRLF e entradas coladas entre os dois prompts.
export function readPasswordPair(input, write) {
  return new Promise((resolve, reject) => {
    const values = ['', ''];
    const oversized = [false, false];
    let index = 0;
    let afterCR = false;
    let finished = false;
    const finish = (error) => {
      if (finished) return;
      finished = true;
      input.pause();
      input.removeListener('data', onData);
      input.removeListener('error', onError);
      input.removeListener('end', onEnd);
      input.removeListener('close', onEnd);
      if (error) {
        values.fill('');
        reject(error);
      } else resolve(values);
    };
    const onError = () => finish(new Error('Falha ao ler o terminal.'));
    const onEnd = () => finish(new Error('Entrada encerrada antes da confirmação.'));
    const onData = (data) => {
      try {
        for (const character of data) {
          if (afterCR && character === '\n') {
            afterCR = false;
            continue;
          }
          afterCR = character === '\r';
          if (character === '\r' || character === '\n') {
            write('\n');
            if (index === 1) {
              finish(
                oversized.some(Boolean)
                  ? new Error('A senha deve ter entre 12 e 1024 caracteres.')
                  : undefined,
              );
              return;
            }
            index = 1;
            write('Repita a senha: ');
          } else if (['\u0003', '\u0004', '\u001a'].includes(character)) {
            finish(new Error('Cancelado.'));
            return;
          } else if (character === '\u007f' || character === '\b') {
            values[index] = Array.from(values[index]).slice(0, -1).join('');
          } else if (character === '\u0015') {
            values[index] = '';
            oversized[index] = false;
          } else if (character < ' ' || /[\u0080-\u009f]/u.test(character)) {
            finish(new Error('Caractere de controle não permitido. Digite a senha novamente.'));
            return;
          } else {
            // Consome as duas linhas antes de restaurar o eco, mesmo se exceder o limite.
            if (!oversized[index]) {
              if (values[index].length + character.length > MAX_PASSWORD_LENGTH) {
                oversized[index] = true;
              } else values[index] += character;
            }
          }
        }
      } catch {
        onError();
      }
    };
    input.setEncoding('utf8');
    input.on('data', onData);
    input.once('error', onError);
    input.once('end', onEnd);
    input.once('close', onEnd);
    try {
      write('Nova senha administrativa (mínimo 12 caracteres, entrada oculta): ');
      input.resume();
    } catch {
      onError();
    }
  });
}
