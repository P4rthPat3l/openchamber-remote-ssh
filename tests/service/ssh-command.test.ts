import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import type { Server } from '../../src/contract.ts';
import { sshCommand } from '../../src/panel/ssh-command.ts';

const COPY_ERROR = 'Could not build an SSH command for these server details.';

const server = (fields: Partial<Server> = {}): Server => ({
  id: 'test',
  name: 'test',
  host: 'example.com',
  port: 22,
  user: 'deploy',
  auth: 'key',
  keyPath: '/home/deploy/.ssh/id_ed25519',
  folder: '',
  jumpId: null,
  project: null,
  hasSecret: false,
  secretRevision: 0,
  trust: null,
  bookmarks: [],
  recents: [],
  connection: { status: 'idle' },
  shell: null,
  jump: null,
  ...fields,
});

const parseWithSsh = (command: string) => {
  const result = spawnSync('sh', ['-c', command.replace(/^ssh /, 'ssh -G -F /dev/null ')], { encoding: 'utf8' });
  return { status: result.status, output: result.stdout, error: result.stderr };
};

test('sshCommand builds direct, jump and key commands', () => {
  expect(sshCommand(server())).toEqual({ command: 'ssh -i /home/deploy/.ssh/id_ed25519 -- deploy@example.com' });
  expect(sshCommand(server({ auth: 'password', keyPath: '', port: 2222 }))).toEqual({ command: 'ssh -p 2222 -- deploy@example.com' });
  const jump = { ...server({ id: 'jump', host: 'jump.example', user: 'gate' }), jumpId: null };
  expect(sshCommand(server({ jumpId: 'jump', jump }))).toEqual({ command: 'ssh -i /home/deploy/.ssh/id_ed25519 -J gate@jump.example -- deploy@example.com' });
  expect(sshCommand(server({ port: 2200, jumpId: 'jump', jump: { ...jump, port: 2222 } }))).toEqual({
    command: 'ssh -i /home/deploy/.ssh/id_ed25519 -p 2200 -J gate@jump.example:2222 -- deploy@example.com',
  });
});

test('sshCommand refuses a PPK key path instead of copying a command OpenSSH cannot use', () => {
  const error = 'OpenSSH cannot read a PPK key. Convert it with PuTTYgen first.';
  expect(sshCommand(server({ keyPath: '/home/deploy/keys/server.ppk' }))).toEqual({ error });
  expect(sshCommand(server({ keyPath: '/home/deploy/keys/SERVER.PPK' }))).toEqual({ error });
});

test('sshCommand writes an IPv6 target bare and brackets an IPv6 jump host', () => {
  for (const host of ['2001:db8::1', '[2001:db8::1]']) {
    expect(sshCommand(server({ host, auth: 'agent', keyPath: '' }))).toEqual({ command: 'ssh -- deploy@2001:db8::1' });
  }
  const jump = server({ id: 'jump', host: 'fe80::1', user: 'gate', port: 2222, auth: 'agent', keyPath: '' });
  expect(sshCommand(server({ jumpId: 'jump', jump }))).toEqual({ command: "ssh -i /home/deploy/.ssh/id_ed25519 -J 'gate@[fe80::1]:2222' -- deploy@example.com" });
});

test('sshCommand refuses destinations outside the supported grammar', () => {
  const invalid: Array<Partial<Server>> = [
    { user: 'bad user' },
    { user: 'bad@user' },
    { host: 'bad,host' },
    { host: 'bad host' },
    { host: '[not-ipv6]' },
    { host: '[::1]:22' },
    { host: 'example.com:22' },
    { jumpId: 'missing', jump: null },
    { jumpId: 'jump', jump: server({ id: 'jump', user: 'bad,user' }) },
    { jumpId: 'jump', jump: server({ id: 'jump', host: 'bad,host' }) },
    { jumpId: 'jump', jump: server({ id: 'jump', host: '[::1' }) },
  ];
  for (const fields of invalid) expect(sshCommand(server(fields))).toEqual({ error: COPY_ERROR });
});

test('a copied IPv6 target resolves without the brackets that broke OpenSSH', () => {
  const result = sshCommand(server({ host: '[::1]', port: 1, auth: 'agent', keyPath: '' }));
  if ('error' in result) throw new Error(result.error);
  const attempted = spawnSync('sh', ['-c', result.command.replace(/^ssh /, 'ssh -F /dev/null -o BatchMode=yes -o ConnectTimeout=1 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ')], { encoding: 'utf8' });
  expect(attempted.stderr).not.toContain('Could not resolve hostname');
});

test('generated commands parse with ssh -G for names, IPv6 and jump ports', () => {
  const cases: Array<[Partial<Server>, string, string]> = [
    [{}, 'hostname example.com', 'port 22'],
    [{ host: '2001:db8::1' }, 'hostname 2001:db8::1', 'port 22'],
    [{ host: '[2001:db8::1]', port: 2222 }, 'hostname 2001:db8::1', 'port 2222'],
    [
      { jumpId: 'jump', jump: server({ id: 'jump', host: '2001:db8::2', user: 'gate', auth: 'agent', keyPath: '' }) },
      'hostname example.com',
      'proxyjump gate@[2001:db8::2]',
    ],
    [
      { jumpId: 'jump', jump: server({ id: 'jump', host: '2001:db8::2', user: 'gate', port: 2222, auth: 'agent', keyPath: '' }) },
      'hostname example.com',
      'proxyjump gate@[2001:db8::2]:2222',
    ],
  ];
  for (const [fields, ...expected] of cases) {
    const result = sshCommand(server(fields));
    if ('error' in result) throw new Error(result.error);
    const parsed = parseWithSsh(result.command);
    expect(parsed.status).toBe(0);
    for (const part of expected) expect(parsed.output).toContain(part);
  }
});
