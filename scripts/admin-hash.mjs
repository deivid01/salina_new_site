import { generatePasswordHash, readPasswordPair } from './admin-password.mjs';
import { openHiddenTerminal } from './admin-terminal.mjs';

let terminal;
const restore = () => {
  if (!terminal) return;
  try {
    terminal.restore();
  } finally {
    terminal.close();
    terminal = undefined;
  }
};
const onExit = () => {
  try {
    restore();
  } catch {
    process.stderr.write('\nFalha ao restaurar o terminal. Execute stty sane.\n');
  }
};
const signals = { SIGHUP: 129, SIGINT: 130, SIGQUIT: 131, SIGTERM: 143, SIGTSTP: 148 };
for (const [signal, code] of Object.entries(signals)) {
  process.on(signal, () => {
    process.stderr.write('\nCancelado.\n');
    process.exit(code);
  });
}
process.once('exit', onExit);

try {
  if (process.argv.length !== 2) {
    throw new Error('Não passe a senha por argumentos. Execute npm run admin:hash.');
  }
  terminal = openHiddenTerminal();
  const [password, confirmation] = await readPasswordPair(terminal.input, terminal.write);
  restore();
  const hash = await generatePasswordHash(password, confirmation);
  process.stdout.write(`ADM_PASSWORD_HASH=${hash}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
} finally {
  onExit();
}
