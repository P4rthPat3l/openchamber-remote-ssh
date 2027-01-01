import { afterAll, beforeAll, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import type { ServerOverview } from '../../src/contract.ts';
import { parseDisks } from '../../src/service/overview-parse.ts';
import { startService, startSshd, stopServices, type Service, type Sshd } from './harness.ts';

let sshd: Sshd;
let service: Service;

beforeAll(async () => {
  sshd = await startSshd();
  service = await startService();
}, 120_000);

afterAll(() => {
  stopServices();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

test('overview reads the live Linux server without disturbing its terminal', async () => {
  const opened = await service.open(sshd, { id: 'overview' });
  const shell = opened.shell?.id ?? '';
  await service.type('overview', shell, 'echo before-$((20+2))\r');
  await service.output('overview', shell, /before-22/);
  const { status, body } = await service.post<ServerOverview>('/overview', { id: 'overview' });
  expect(status).toBe(200);
  expect(body.os).toMatch(/^Linux /);
  expect(body.uptimeSeconds).toBeGreaterThan(0);
  expect(body.loadAverage).toHaveLength(3);
  expect(body.loadAverage?.every(Number.isFinite)).toBe(true);
  expect(body.cpuCount).toBeGreaterThan(0);
  expect(body.memory?.total).toBeGreaterThan(0);
  expect(body.memory?.used).toBeGreaterThanOrEqual(0);
  expect(body.memory?.used).toBeLessThanOrEqual(body.memory?.total ?? 0);
  expect(body.disks.some((disk) => disk.mount === '/' && disk.total > 0 && disk.used >= 0)).toBe(true);
  expect(body.listeningPorts).toContain(sshd.port);
  expect(Array.isArray(body.users)).toBe(true);
  expect(body.collectedAt).toBeGreaterThan(0);
  await service.type('overview', shell, 'echo after-$((20+3))\r');
  expect(await service.output('overview', shell, /after-23/)).toContain('after-23');
  expect((await service.server('overview')).connection.status).toBe('connected');
});

test('overview disk parsing counts each filesystem once and skips container overlays', () => {
  const withDuplicates = [
    'Filesystem 1024-blocks Used Available Capacity Mounted on',
    '/dev/sda2 79691776 49283072 30408704 63% /',
    '/dev/sda1 901120 119808 781312 13% /boot',
    '/dev/sda15 106496 62464 44032 6% /boot/efi',
    '/dev/sda2 79691776 49283072 30408704 63% /var/lib/docker/rootfs/overlayfs/abc',
    'overlay 106496 62464 44032 6% /var/lib/docker/rootfs/overlayfs/def',
    'tmpfs 1000 0 1000 0% /run',
  ].join('\n');
  expect(parseDisks(withDuplicates).map((disk) => disk.mount)).toEqual(['/', '/boot', '/boot/efi']);

  const rootOverlay = [
    'Filesystem 1024-blocks Used Available Capacity Mounted on',
    'overlay 79691776 49283072 30408704 63% /',
    'overlay 79691776 49283072 30408704 63% /var/lib/docker/rootfs/overlayfs/abc',
  ].join('\n');
  expect(parseDisks(rootOverlay).map((disk) => disk.mount)).toEqual(['/']);
});

test('overview is refused when disconnected and for an unknown server', async () => {
  expect((await service.post('/overview', { id: 'unknown' })).body.error?.code).toBe('NOT_FOUND');
  await service.post('/disconnect', { id: 'overview' });
  expect((await service.post('/overview', { id: 'overview' })).body.error).toEqual({
    code: 'STALE',
    message: 'Connect to 127.0.0.1 first.',
  });
});
