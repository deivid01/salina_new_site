import { openSync, closeSync, writeSync } from 'node:fs';
import { ReadStream, isatty } from 'node:tty';
import { spawnSync } from 'node:child_process';

export function openHiddenTerminal() {
  if (process.platform === 'win32') {
    if (!process.stdin.isTTY) throw new Error('Execute em um terminal interativo.');
    const wasRaw = process.stdin.isRaw;
    process.stdin.setRawMode(true);
    return {
      input: process.stdin,
      write: (text) => process.stderr.write(text),
      restore: () => {
        process.stdin.setRawMode(wasRaw);
        process.stdin.pause();
      },
      close: () => {},
    };
  }

  let fd;
  try {
    fd = openSync('/dev/tty', 'r+');
  } catch {
    throw new Error('Execute em um terminal interativo (SSH com TTY).');
  }
  let input;
  let saved;
  const stty = (args) => {
    const result = spawnSync('/bin/stty', args, {
      stdio: [fd, 'pipe', 'pipe'],
      encoding: 'utf8',
      timeout: 5000,
    });
    if (result.error || result.status !== 0) {
      throw new Error('Não foi possível configurar/restaurar o terminal com stty.');
    }
    return result.stdout.trim();
  };
  try {
    if (!isatty(fd)) throw new Error('Execute em um terminal interativo.');
    saved = stty(['-g']);
    // Mantém sinais POSIX; só a leitura/edição passa a ser controlada pela sessão Node.
    stty([
      '-echo',
      '-echonl',
      '-icanon',
      '-icrnl',
      '-inlcr',
      '-igncr',
      '-ixon',
      '-iexten',
      'isig',
      'min',
      '1',
      'time',
      '0',
    ]);
    input = new ReadStream(fd);
    return {
      input,
      write: (text) => writeSync(fd, text),
      restore: () => stty([saved]),
      close: () => input.destroy(),
    };
  } catch (error) {
    try {
      if (saved) stty([saved]);
    } finally {
      if (input) input.destroy();
      else closeSync(fd);
    }
    throw error;
  }
}
