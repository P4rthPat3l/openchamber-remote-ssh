import { afterAll, beforeAll, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import { startProxy, startService, startSshd, stopServices, type Service, type Sshd } from './harness.ts';

let sshd: Sshd;
let service: Service;
let proxy: Awaited<ReturnType<typeof startProxy>>;

beforeAll(async () => {
  sshd = await startSshd();
  service = await startService();
  proxy = await startProxy(sshd.port);
}, 120_000);

afterAll(() => {
  proxy.stop();
  stopServices();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

async function until<T>(check: () => Promise<T | null>, timeout = 10_000): Promise<T> {
  for (const start = Date.now(); ; ) {
    const value = await check();
    if (value !== null) return value;
    if (Date.now() - start > timeout) throw new Error('timed out waiting for reconnect state');
    await Bun.sleep(25);
  }
}

const openProxied = (id: string) => service.open({ ...sshd, port: proxy.port }, { id, name: id });

test('a dropped connection reconnects automatically with a new shell, and retries a blocked attempt', async () => {
  try {
    const opened = await openProxied('auto');
    const firstShell = opened.shell?.id ?? '';
    await service.type('auto', firstShell, 'echo alive-$((20+1))\r');
    expect(await service.output('auto', firstShell, /alive-21/)).toContain('alive-21');
    proxy.block();
    proxy.cut();
    const lost = await until(async () => {
      const server = await service.server('auto');
      return server.connection.status === 'reconnecting' ? server : null;
    }, 5000);
    expect(lost.connection).toMatchObject({ status: 'reconnecting', attempt: 1 });
    expect(lost.shell?.id).toBe(firstShell);
    // The first attempt starts against the blocked proxy and fails; a second retry is scheduled.
    const retried = await until(async () => {
      const server = await service.server('auto');
      return server.connection.status === 'reconnecting' && server.connection.attempt >= 2 ? server : null;
    }, 25_000);
    expect(retried.shell?.id).toBe(firstShell);
    proxy.allow();
    const connected = await until(async () => {
      const server = await service.server('auto');
      return server.connection.status === 'connected' && server.shell?.id !== firstShell ? server : null;
    }, 15_000);
    const newShell = connected.shell?.id ?? '';
    await service.type('auto', newShell, 'echo back-$((20+2))\r');
    expect(await service.output('auto', newShell, /back-22/)).toContain('back-22');
    await service.type('auto', newShell, 'exit\r');
    expect((await service.settled('auto', 'ended')).connection).toMatchObject({ reason: 'exit' });
    expect((await service.server('auto')).shell?.id).toBe(newShell);
  } finally {
    proxy.allow();
    await service.post('/disconnect', { id: 'auto' });
  }
}, 50_000);

test('Stop cancels a pending reconnect and a clean exit never reconnects', async () => {
  try {
    await openProxied('stop');
    proxy.block();
    proxy.cut();
    await until(async () => {
      const server = await service.server('stop');
      return server.connection.status === 'reconnecting' ? server : null;
    }, 5000);
    expect((await service.post('/disconnect', { id: 'stop' })).status).toBe(200);
    expect(await service.server('stop')).toMatchObject({ connection: { status: 'idle' }, shell: null });
    proxy.allow();
    await Bun.sleep(1500);
    expect(await service.server('stop')).toMatchObject({ connection: { status: 'idle' }, shell: null });

    const exited = await openProxied('exit');
    const exitShell = exited.shell?.id ?? '';
    await service.type('exit', exitShell, 'exit\r');
    expect((await service.settled('exit', 'ended')).connection).toMatchObject({ reason: 'exit' });
    await Bun.sleep(1500);
    expect((await service.server('exit')).connection).toMatchObject({ status: 'ended', reason: 'exit' });
  } finally {
    proxy.allow();
    await service.post('/disconnect', { id: 'stop' });
    await service.post('/disconnect', { id: 'exit' });
  }
}, 30_000);

test('an unsaved-file hold keeps the old shell and resumes reconnecting after release', async () => {
  try {
    const opened = await openProxied('held');
    const firstShell = opened.shell?.id ?? '';
    expect((await service.post('/reconnect/hold', { id: 'held', isHeld: true })).status).toBe(200);
    proxy.block();
    proxy.cut();
    const ended = await until(async () => {
      const server = await service.server('held');
      return server.connection.status === 'ended' ? server : null;
    }, 5000);
    expect(ended.connection).toMatchObject({ reason: 'lost' });
    expect(ended.shell?.id).toBe(firstShell);
    proxy.allow();
    await Bun.sleep(1500);
    expect((await service.server('held')).connection).toMatchObject({ status: 'ended', reason: 'lost' });
    expect((await service.post('/reconnect/hold', { id: 'held', isHeld: false })).status).toBe(200);
    const connected = await until(async () => {
      const server = await service.server('held');
      return server.connection.status === 'connected' && server.shell?.id !== firstShell ? server : null;
    }, 15_000);
    expect(connected.shell?.id).toBeDefined();
  } finally {
    proxy.allow();
    await service.post('/disconnect', { id: 'held' });
  }
}, 30_000);

test('editing a held connection cancels the pending reconnect', async () => {
  try {
    const opened = await openProxied('edited');
    const firstShell = opened.shell?.id ?? '';
    await service.post('/reconnect/hold', { id: 'edited', isHeld: true });
    proxy.block();
    proxy.cut();
    await until(async () => {
      const server = await service.server('edited');
      return server.connection.status === 'ended' ? server : null;
    }, 5000);
    await service.save({ id: 'edited', name: 'edited', port: sshd.port, keyPath: sshd.keyPath, secret: { kind: 'keep' } });
    expect((await service.server('edited')).connection).toMatchObject({ status: 'ended', reason: 'lost' });
    proxy.allow();
    await service.post('/reconnect/hold', { id: 'edited', isHeld: false });
    await Bun.sleep(1500);
    expect((await service.server('edited')).connection).toMatchObject({ status: 'ended', reason: 'lost' });
    expect((await service.server('edited')).shell?.id).toBe(firstShell);
  } finally {
    proxy.allow();
    await service.post('/disconnect', { id: 'edited' });
  }
}, 30_000);
