import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, connect as openSocket, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2, { type Connection as ServerConnection, type ParsedKey, type SFTPWrapper } from 'ssh2';
import type { ChangeAnswer, ChangedEvent, ErrorAnswer, ReadAnswer, SaveRequest, Server, State, TypedSecret } from '../../src/contract.ts';

const TOKEN = 'test-token';
const IMAGE = 'openchamber-remote-ssh-test';

function run(command: string, ...args: string[]): string {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${result.stderr}`);
  return (result.stdout + result.stderr).trim();
}

export const temporaryFolder = () => mkdtempSync(join(tmpdir(), 'remote-ssh-'));

/** Starts an OpenSSH server that lets the user `deploy` in with a fresh key. */
export async function startSshd(options: { sshdArgs?: string[]; extraPublicKeys?: string[] } = {}) {
  run('docker', 'build', '-q', '-t', IMAGE, join(import.meta.dirname, '../sshd'));
  const folder = temporaryFolder();
  const keyPath = join(folder, 'id_ed25519');
  run('ssh-keygen', '-q', '-t', 'ed25519', '-N', '', '-f', keyPath);
  const lockedKeyPath = join(folder, 'id_locked');
  run('ssh-keygen', '-q', '-t', 'ed25519', '-N', 'open sesame', '-f', lockedKeyPath);
  const authorized = [
    ...[keyPath, lockedKeyPath].map((path) => readFileSync(`${path}.pub`, 'utf8')),
    ...(options.extraPublicKeys ?? []).map((path) => readFileSync(path, 'utf8')),
  ];
  writeFileSync(join(folder, 'authorized_keys'), authorized.join(''));
  // The user inside the container has another id.
  chmodSync(folder, 0o755);
  const port = await freePort();
  // On the host's own loopback, because a new Docker network makes Chromium drop the requests it has running.
  const sshd = ['/usr/sbin/sshd', '-D', '-e', '-p', String(port), '-o', 'ListenAddress=127.0.0.1', ...(options.sshdArgs ?? [])];
  // A small disk that can be filled.
  const full = ['--tmpfs', '/srv/full:size=1m,mode=1777'];
  const container = run('docker', 'run', '-d', '--rm', '--network', 'host', ...full, '-v', `${folder}/authorized_keys:/keys/authorized_keys:ro`, IMAGE, ...sshd);
  for (let attempt = 0; !run('docker', 'logs', container).includes('listening'); attempt += 1) {
    if (attempt > 100) throw new Error('sshd did not start');
    await Bun.sleep(50);
  }
  return {
    port,
    keyPath,
    /** Its passphrase is `open sesame`. */
    lockedKeyPath,
    docker: (command: 'pause' | 'unpause') => run('docker', command, container),
    exec: (...command: string[]) => run('docker', 'exec', container, ...command),
    log: () => run('docker', 'logs', container),
    /** Makes sshd read its settings and host keys again. Open sessions stay. */
    reload: async () => {
      run('docker', 'exec', container, 'sh', '-c', 'kill -HUP 1');
      await Bun.sleep(500);
    },
    stop: () => {
      run('docker', 'rm', '-f', container);
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

export type Sshd = Awaited<ReturnType<typeof startSshd>>;

function parsePrivateKey(path: string): ParsedKey {
  const parsed = ssh2.utils.parseKey(readFileSync(path, 'utf8'));
  if (parsed instanceof Error || !parsed.isPrivateKey()) throw new Error(`cannot parse private key ${path}`);
  return parsed;
}

/** Starts a real ssh-agent with the given private key files loaded. */
export async function startAgent(keys: string[] = []) {
  const folder = temporaryFolder();
  const socket = join(folder, 'agent.sock');
  const child = spawn('ssh-agent', ['-D', '-a', socket], { stdio: 'ignore' });
  for (let attempt = 0; !existsSync(socket); attempt += 1) {
    if (attempt > 200) throw new Error('ssh-agent did not start');
    await Bun.sleep(20);
  }
  const add = (paths: string[]) => {
    const result = spawnSync('ssh-add', paths, { encoding: 'utf8', env: { ...process.env, SSH_AUTH_SOCK: socket } });
    if (result.status !== 0) throw new Error(`ssh-add failed: ${result.stderr}`);
  };
  const reset = (paths: string[]) => {
    const removed = spawnSync('ssh-add', ['-D'], { encoding: 'utf8', env: { ...process.env, SSH_AUTH_SOCK: socket } });
    if (removed.status !== 0) throw new Error(`ssh-add -D failed: ${removed.stderr}`);
    add(paths);
  };
  add(keys);
  return {
    socket,
    add,
    reset,
    stop: () => {
      child.kill();
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

type FakeSign = 'ok' | 'refuse' | 'hold';
type FakeIdentities = 'ok' | 'hold';

/** An ssh-agent protocol server whose keys, requests and signing behaviour the test controls. */
export async function startFakeAgent({
  keys = [],
  sign = 'ok',
  identities = 'ok',
  socketPath: explicitSocket,
}: { keys?: string[]; sign?: FakeSign; identities?: FakeIdentities; socketPath?: string } = {}) {
  const folder = explicitSocket ? null : temporaryFolder();
  const socketPath = explicitSocket ?? join(folder ?? '', 'agent.sock');
  let currentKeys = keys.map(parsePrivateKey);
  let signMode: FakeSign = sign;
  let identitiesMode: FakeIdentities = identities;
  const counts = { identityRequests: 0, signRequests: 0, openSockets: 0 };
  const held: (() => void)[] = [];
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    counts.openSockets += 1;
    sockets.add(socket);
    let isClosed = false;
    const closed = () => {
      if (isClosed) return;
      isClosed = true;
      counts.openSockets -= 1;
      sockets.delete(socket);
    };
    socket.on('close', closed);
    socket.on('error', closed);
    const protocol = new ssh2.AgentProtocol(false);
    protocol.on('error', () => {});
    protocol.pipe(socket).pipe(protocol);
    protocol.on('identities', (request) => {
      counts.identityRequests += 1;
      const reply = () => {
        if (isClosed || protocol.destroyed) return;
        protocol.getIdentitiesReply(request, currentKeys);
      };
      if (identitiesMode === 'hold') held.push(reply);
      else reply();
    });
    protocol.on('sign', (request, pubKey, data, options) => {
      counts.signRequests += 1;
      const reply = () => {
        if (isClosed || protocol.destroyed) return;
        if (signMode === 'refuse') return protocol.failureReply(request);
        const key = currentKeys.find((candidate) => candidate.getPublicSSH().equals(pubKey.getPublicSSH()));
        if (!key) return protocol.failureReply(request);
        const signature = key.sign(data, options.hash);
        if (signature instanceof Error) protocol.failureReply(request);
        else protocol.signReply(request, signature);
      };
      if (signMode === 'hold') held.push(reply);
      else reply();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(socketPath, resolve);
  });
  return {
    socket: socketPath,
    setKeys: (paths: string[]) => {
      currentKeys = paths.map(parsePrivateKey);
    },
    setSign: (mode: FakeSign) => {
      signMode = mode;
    },
    setIdentities: (mode: FakeIdentities) => {
      identitiesMode = mode;
    },
    release: () => held.splice(0).forEach((reply) => reply()),
    get identityRequests() {
      return counts.identityRequests;
    },
    get signRequests() {
      return counts.signRequests;
    },
    get openSockets() {
      return counts.openSockets;
    },
    stop: () => {
      sockets.forEach((socket) => socket.destroy());
      server.close();
      rmSync(socketPath, { force: true });
      if (folder) rmSync(folder, { recursive: true, force: true });
    },
  };
}

/** A fake SSH server that accepts the signed public-key request, then asks for a second step. */
export async function startSecondStepServer() {
  const state = { queries: 0, signed: 0, prompts: 0 };
  const server = new ssh2.Server({ hostKeys: [ssh2.utils.generateKeyPairSync('ed25519').private] }, (client) => {
    client
      .on('authentication', (context) => {
        if (context.method === 'none') return context.reject(['publickey']);
        if (context.method === 'publickey') {
          if (!context.signature) {
            state.queries += 1;
            context.accept();
            return;
          }
          state.signed += 1;
          context.reject(['keyboard-interactive'], true);
          return;
        }
        if (context.method === 'keyboard-interactive') {
          state.prompts += 1;
          context.prompt([{ prompt: 'Code: ', echo: false }], () => context.accept());
          return;
        }
        context.reject(['publickey']);
      })
      .on('error', () => {});
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  return { port: address.port, state, stop: () => server.close() };
}

async function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => resolve(typeof address === 'object' && address ? address.port : 0));
    });
  });
}

/** Stands between the service and a server, to stop the bytes of one direction at a chosen point. */
export async function startProxy(target: number) {
  const sockets = new Set<Socket>();
  let gate: { from: 'service' | 'server'; left: number; reached: () => void } | null = null;
  let held: (() => void)[] = [];
  let isBlocked = false;
  const forward = (from: 'service' | 'server', source: Socket, sink: Socket) => {
    sockets.add(source);
    source.on('data', (data) => {
      if (gate?.from !== from) return void sink.write(data);
      if (gate.left > 0) {
        gate.left -= data.length;
        return void sink.write(data);
      }
      source.pause();
      held.push(() => {
        sink.write(data);
        source.resume();
      });
      gate.reached();
    });
    source.on('error', () => {});
    source.on('close', () => sink.destroy());
  };
  const port = await freePort();
  const server = createServer((service) => {
    if (isBlocked) {
      service.destroy();
      return;
    }
    const upstream = openSocket(target, '127.0.0.1');
    forward('service', service, upstream);
    forward('server', upstream, service);
  });
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    port,
    /** New connections are closed at once while blocked. */
    block: () => {
      isBlocked = true;
    },
    allow: () => {
      isBlocked = false;
    },
    /** Lets `bytes` more through from one side. Settles when the next ones are held back. */
    hold: (from: 'service' | 'server', bytes: number) =>
      new Promise<void>((reached) => {
        gate = { from, left: bytes, reached };
      }),
    release: () => {
      gate = null;
      held.splice(0).forEach((send) => send());
    },
    cut: () => {
      gate = null;
      held = [];
      sockets.forEach((socket) => socket.destroy());
      sockets.clear();
    },
    stop: () => {
      sockets.forEach((socket) => socket.destroy());
      server.close();
    },
  };
}

/** A server of its own, for answers that OpenSSH does not give. */
export async function startFake(serve: ((sftp: SFTPWrapper) => void) | null) {
  const clients: ServerConnection[] = [];
  const server = new ssh2.Server({ hostKeys: [ssh2.utils.generateKeyPairSync('ed25519').private] }, (client) => {
    clients.push(client);
    client.on('authentication', (context) => context.accept()).on('error', () => {});
    client.on('session', (accept) => {
      const session = accept();
      session.on('pty', (done) => done?.());
      session.on('shell', (done) => void done());
      session.on('exec', (done) => void done());
      if (serve) session.on('sftp', (done) => serve(done()));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  return {
    port: address.port,
    stop: () => {
      for (const client of clients) client.end();
      server.close();
    },
  };
}

export const attributes = (mode: number, size = 0) => ({ mode, size, uid: 0, gid: 0, atime: 0, mtime: 0 });

const children: ChildProcess[] = [];

/** For the end of a run. A failed test does not reach its own stop, and a service left running keeps the output open. */
export const stopServices = () => children.forEach((child) => child.kill());

type Surroundings = {
  /** A folder that becomes a disk of 1 MB, which only the service sees. */
  smallDisk?: string;
  /** A module Node loads before the service. */
  preload?: string;
  /** The test agent socket the service sees as SSH_AUTH_SOCK. Empty by default. */
  agentSocket?: string;
};

/** Starts the built service under Node, as OpenChamber does, and takes the events it announces. Its home and keyring are folders in the data folder. */
export async function startService(dataFolder = temporaryFolder(), { smallDisk, preload, agentSocket = '' }: Surroundings = {}) {
  const home = join(dataFolder, 'home');
  const keyring = join(dataFolder, 'keyring');
  for (const folder of [join(home, '.ssh'), keyring]) mkdirSync(folder, { recursive: true });
  const warnings: string[] = [];
  const port = await freePort();
  const listeners = new Set<(event: ChangedEvent) => void>();
  const callback = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      try {
        const body = (await request.json()) as { input: { topic: 'changed'; data: ChangedEvent } | { topic: 'warning'; data: string } };
        if (body.input.topic === 'warning') warnings.push(body.input.data);
        else for (const listener of listeners) listener(body.input.data);
      } catch {
        // A service stopped while its event was in flight.
      }
      return Response.json({ ok: true, result: { delivered: true } });
    },
  });
  const node = ['node', ...(preload ? ['--import', preload] : []), join(import.meta.dirname, '../../service/main.js')];
  if (smallDisk) mkdirSync(smallDisk, { recursive: true });
  // A user and mount namespace needs no root for a disk of its own.
  const [command = '', ...args] = smallDisk ? ['unshare', '-rm', 'sh', '-c', 'mount -t tmpfs -o size=1m none "$0" && exec "$@"', smallDisk, ...node] : node;
  const child = spawn(command, args, {
    env: {
      ...process.env,
      PATH: `${join(import.meta.dirname, '../fake-keyring')}:${process.env.PATH}`,
      HOME: home,
      // Or `xdg-user-dir` would read the real one, and name the real Downloads.
      XDG_CONFIG_HOME: join(home, '.config'),
      SSH_AUTH_SOCK: agentSocket,
      FAKE_KEYRING: keyring,
      OPENCHAMBER_SERVICE_PORT: String(port),
      OPENCHAMBER_SERVICE_TOKEN: TOKEN,
      OPENCHAMBER_SERVICE_DATA_DIR: dataFolder,
      OPENCHAMBER_HOST_CALLBACK_URL: `http://127.0.0.1:${callback.port}`,
    },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  children.push(child);
  const url = `http://127.0.0.1:${port}`;
  const headers = { authorization: `Bearer ${TOKEN}` };
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(`${url}/health`, { headers }).catch(() => null);
    if (response?.ok) break;
    if (attempt > 200) throw new Error('the service did not start');
    await Bun.sleep(25);
  }

  async function post<T>(path: string, body: unknown) {
    const response = await fetch(`${url}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    return { status: response.status, body: (await response.json()) as T & Partial<ErrorAnswer> };
  }

  /** As the host hands on bytes. */
  async function bytes<T>(path: string, data: Uint8Array<ArrayBuffer>) {
    const response = await fetch(`${url}${path}`, { method: 'POST', headers: { ...headers, 'content-type': 'application/octet-stream' }, body: data });
    return { status: response.status, body: (await response.json()) as T & Partial<ErrorAnswer> };
  }

  async function server(id: string): Promise<Server> {
    const { body } = await post<State>('/state', { directory: null });
    const found = body.servers.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`no server ${id}`);
    return found;
  }

  /** Waits until the connection leaves `connecting`, or reaches the named status. */
  async function settled(id: string, status?: Server['connection']['status'], timeout = 10_000): Promise<Server> {
    for (const start = Date.now(); ; ) {
      const found = await server(id);
      if (status ? found.connection.status === status : found.connection.status !== 'connecting') return found;
      if (Date.now() - start > timeout) throw new Error(`${id} is still ${JSON.stringify(found.connection)}`);
      await Bun.sleep(20);
    }
  }

  return {
    post,
    bytes,
    server,
    settled,
    listen: (listener: (event: ChangedEvent) => void) => listeners.add(listener),
    unlisten: (listener: (event: ChangedEvent) => void) => listeners.delete(listener),
    /** A path as the service sees it, also on its own disk. */
    inside: (path: string) => `/proc/${child.pid}/root${path}`,
    /** Ends the process at once, as a crash would. */
    kill: () =>
      new Promise<void>((resolve) => {
        child.once('exit', () => resolve());
        child.kill('SIGKILL');
        callback.stop(true);
      }),
    dataFolder,
    home,
    keyring,
    warnings,
    save: (fields: Partial<SaveRequest> & Pick<SaveRequest, 'id'>) =>
      post<ChangeAnswer>('/server/save', { name: '', host: '127.0.0.1', port: 22, user: 'deploy', auth: 'key', keyPath: '', folder: '', directory: null, secret: { kind: 'keep' }, ...fields }),
    connect: async (id: string, secret: TypedSecret | null = null) => {
      let challenge: string | null = null;
      if (secret) {
        const current = await server(id).catch(() => null);
        if (current?.connection.status === 'secret') challenge = current.connection.challenge;
      }
      return post('/connect', { id, secret, challenge });
    },
    /** Saves a server, trusts it and opens its terminal. */
    async open(sshd: Sshd, fields: Partial<SaveRequest> & Pick<SaveRequest, 'id'>): Promise<Server> {
      const saved = await this.save({ port: sshd.port, keyPath: sshd.keyPath, ...fields });
      if (saved.status !== 200) throw new Error(JSON.stringify(saved.body));
      await this.connect(fields.id);
      const { connection } = await settled(fields.id);
      if (connection.status !== 'trust') throw new Error(`expected the trust question, got ${JSON.stringify(connection)}`);
      await post('/trust', { id: fields.id, fingerprint: connection.fingerprint });
      return settled(fields.id, 'connected');
    },
    type: (id: string, shell: string, data: string) => post('/terminal/input', { id, shell, viewer: 'test', cols: 80, rows: 24, data }),
    /** Reads on until the output matches. */
    async output(id: string, shell: string, pattern: RegExp, timeout = 15_000): Promise<string> {
      let text = '';
      for (const start = Date.now(); !pattern.test(text); ) {
        if (Date.now() - start > timeout) throw new Error(`no ${pattern} in ${JSON.stringify(text.slice(-500))}`);
        const { body } = await post<ReadAnswer>('/terminal/read', { id, shell, after: text.length });
        text += body.data;
        if (!body.data) await Bun.sleep(20);
      }
      return text;
    },
    stop: () => {
      child.kill();
      callback.stop(true);
    },
  };
}

export type Service = Awaited<ReturnType<typeof startService>>;
