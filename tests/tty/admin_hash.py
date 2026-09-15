"""Regressões em terminal Linux real; senhas e hashes ficam somente em memória."""
import fcntl
import json
import os
import pty
import re
import secrets
import select
import signal
import subprocess
import termios
import time


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def run_case(mode):
    master, slave = pty.openpty()
    original = termios.tcgetattr(slave)

    def attach_terminal():
        os.setsid()
        fcntl.ioctl(0, termios.TIOCSCTTY, 0)

    # Nos casos de sinal, o gerador deve restaurar o TTY antes de seu líder encerrar.
    # Um npm criado como líder da sessão fecharia o TTY antes de o Node tratar o sinal.
    signal_case = mode in ['ctrl-c', 'cancel-confirmation', 'sigterm', 'sighup', 'sigtstp']
    command = (['node', 'scripts/admin-hash.mjs'] if signal_case
               else ['npm', 'run', '--silent', 'admin:hash'])
    child = subprocess.Popen(
        command,
        stdin=slave, stdout=slave, stderr=slave, preexec_fn=attach_terminal,
    )
    output = b''
    password = secrets.token_hex(16).encode()

    def read_until(marker):
        nonlocal output
        deadline = time.monotonic() + 10
        while marker not in output and time.monotonic() < deadline:
            if select.select([master], [], [], 0.1)[0]:
                output += os.read(master, 65536)
            if child.poll() is not None:
                break
        check(marker in output, 'Prompt não recebido: ' + mode)

    try:
        read_until(b'entrada oculta): ')
        check(not termios.tcgetattr(slave)[3] & termios.ECHO, 'Eco habilitado na leitura.')
        if mode in ['ctrl-c', 'sigterm', 'sighup', 'sigtstp']:
            os.write(master, password)
            if mode == 'ctrl-c':
                os.write(master, b'\x03')
            else:
                os.killpg(child.pid, {'sigterm': signal.SIGTERM, 'sighup': signal.SIGHUP,
                                     'sigtstp': signal.SIGTSTP}[mode])
        elif mode == 'pasted-crlf':
            os.write(master, password + b'\r\n' + password + b'\r\n')
        else:
            if mode == 'max':
                password = secrets.token_hex(512).encode()
            elif mode == 'too-long':
                password = secrets.token_hex(513).encode()
            elif mode == 'short':
                password = secrets.token_hex(5).encode()
            os.write(master, password + b'\r')
            read_until(b'Repita a senha: ')
            check(not termios.tcgetattr(slave)[3] & termios.ECHO, 'Eco na confirmação.')
            if mode == 'split-crlf':
                os.write(master, b'\n')
            if mode == 'cancel-confirmation':
                os.write(master, b'\x03')
            else:
                confirmation = password + b'x' if mode == 'mismatch' else password
                os.write(master, confirmation + b'\r\n')
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            if select.select([master], [], [], 0.1)[0]:
                output += os.read(master, 65536)
            if child.poll() is not None:
                while select.select([master], [], [], 0)[0]:
                    output += os.read(master, 65536)
                break
        check(child.poll() is not None, 'CLI não encerrou: ' + mode)
        check(termios.tcgetattr(slave) == original, 'Estado do terminal não restaurado: ' + mode)
        check(password not in output, 'Senha exposta no terminal: ' + mode)
        match = re.search(rb'ADM_PASSWORD_HASH=(scrypt:[a-f0-9]{32}:[a-f0-9]{128})', output)
        if mode in ['valid', 'pasted-crlf', 'split-crlf', 'max']:
            check(child.returncode == 0 and match is not None, 'Hash não gerado: ' + mode)
            # O valor passa por stdin privado, nunca por argumentos, ambiente ou logs.
            verifier = subprocess.run([
                'node', '--conditions=react-server', '--import', 'tsx', '--input-type=module', '-e',
                "import {verifyAdminPassword} from './lib/adminAuth.ts';"
                "let text=''; for await (const chunk of process.stdin) text+=chunk;"
                "const data=JSON.parse(text); process.env.ADM_PASSWORD_HASH=data.hash;"
                "process.exit(await verifyAdminPassword(data.password)?0:1);",
            ], input=json.dumps({'password': password.decode(), 'hash': match[1].decode()}),
                text=True, capture_output=True)
            check(verifier.returncode == 0, 'Verificador real rejeitou o hash.')
        else:
            check(child.returncode != 0 and match is None, 'Falha gerou hash: ' + mode)
    finally:
        if child.poll() is None:
            os.killpg(child.pid, signal.SIGTERM)
            child.wait(timeout=10)
        termios.tcsetattr(slave, termios.TCSANOW, original)
        os.close(master)
        os.close(slave)


for case in ['valid', 'pasted-crlf', 'split-crlf', 'max', 'short', 'too-long', 'mismatch',
             'ctrl-c', 'cancel-confirmation', 'sigterm', 'sighup', 'sigtstp']:
    run_case(case)
print('12 casos PTY aprovados; nenhum segredo registrado.')
