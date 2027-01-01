import type { Client, ClientChannel } from 'ssh2';
import type { OverviewDisk, OverviewUser, ServerOverview } from '../contract.ts';
import { entryOf } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { findServer } from './store.ts';

const TIMEOUT = 8000;
const SCRIPT = [
  'echo __RS_OS__',
  'uname -sr 2>/dev/null',
  'echo __RS_UPTIME__',
  'cat /proc/uptime 2>/dev/null',
  'echo __RS_LOAD__',
  'cat /proc/loadavg 2>/dev/null',
  'echo __RS_MEM__',
  'cat /proc/meminfo 2>/dev/null',
  'echo __RS_DF__',
  'df -Pk 2>/dev/null',
  'if [ -r /proc/net/tcp ] || [ -r /proc/net/tcp6 ]; then echo __RS_TCP__; cat /proc/net/tcp 2>/dev/null; echo __RS_TCP6__; cat /proc/net/tcp6 2>/dev/null; fi',
  'if command -v who >/dev/null 2>&1; then echo __RS_WHO__; who 2>/dev/null; fi',
].join('; ');
const COMMAND = `env LC_ALL=C sh -c '${SCRIPT}'`;
const MARKERS = /^__RS_(OS|UPTIME|LOAD|MEM|DF|TCP|TCP6|WHO)__$/;

export async function collectOverview(id: string): Promise<ServerOverview> {
  const server = findServer(id);
  const entry = entryOf(id);
  const client = entry.client;
  if (entry.connection.status !== 'connected' || !client) throw new ServiceError('STALE', `Connect to ${server.name} first.`);
  return parseOverview(await run(client, server.host));
}

function run(client: Client, host: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let isSettled = false;
    let channel: ClientChannel | undefined;
    let output = '';
    let timer: NodeJS.Timeout;
    const finish = (error?: unknown) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      if (error) reject(error instanceof ServiceError ? error : new ServiceError('FAILED', `Could not read the overview from ${host}. ${messageOf(error)}`));
      else resolve(output);
    };
    timer = setTimeout(() => {
      if (isSettled) return;
      isSettled = true;
      channel?.close();
      reject(new ServiceError('TIMEOUT', `${host} did not answer in time.`));
    }, TIMEOUT);
    try {
      client.exec(COMMAND, (error, stream) => {
        channel = stream;
        if (isSettled) return stream?.close();
        if (error) return finish(error);
        stream.on('data', (data: Buffer) => {
          output += data.toString('utf8');
          if (output.length > 300_000) output = output.slice(0, 300_000);
        });
        stream.stderr.on('data', () => {});
        stream.on('error', (streamError: Error) => finish(streamError));
        stream.on('close', () => finish());
      });
    } catch (error) {
      finish(error);
    }
  });
}

function parseOverview(output: string): ServerOverview {
  const sections = new Map<string, string>();
  let current: string | null = null;
  for (const line of output.split('\n')) {
    const marker = line.trim().match(MARKERS);
    if (marker?.[1]) {
      current = marker[1];
      sections.set(current, '');
    } else if (current) {
      sections.set(current, `${sections.get(current) ?? ''}${line}\n`);
    }
  }
  if (sections.size === 0) throw new ServiceError('FAILED', 'This server did not report its overview. It needs a POSIX shell and readable /proc files.');
  const os = (sections.get('OS') ?? '').trim().split('\n')[0]?.trim() || null;
  const uptime = Number.parseFloat((sections.get('UPTIME') ?? '').trim().split(/\s+/)[0] ?? '');
  const load = (sections.get('LOAD') ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map(Number);
  const loadAverage = load.length === 3 && load.every(Number.isFinite) ? (load as [number, number, number]) : null;
  const hasPorts = sections.has('TCP') || sections.has('TCP6');
  return {
    os,
    uptimeSeconds: Number.isFinite(uptime) && uptime >= 0 ? uptime : null,
    loadAverage,
    memory: parseMemory(sections.get('MEM') ?? ''),
    disks: parseDisks(sections.get('DF') ?? ''),
    listeningPorts: hasPorts ? parsePorts(`${sections.get('TCP') ?? ''}\n${sections.get('TCP6') ?? ''}`) : null,
    users: sections.has('WHO') ? parseUsers(sections.get('WHO') ?? '') : null,
    collectedAt: Date.now(),
  };
}

function parseMemory(text: string): ServerOverview['memory'] {
  const values = new Map<string, number>();
  for (const line of text.split('\n')) {
    const match = line.match(/^([^:]+):\s+(\d+)\s+kB\b/);
    if (match?.[1] && match[2]) values.set(match[1], Number(match[2]));
  }
  const total = values.get('MemTotal');
  if (!total || total <= 0) return null;
  const available = values.get('MemAvailable') ?? ((values.get('MemFree') ?? 0) + (values.get('Buffers') ?? 0) + (values.get('Cached') ?? 0));
  const used = Math.max(0, total - available);
  return { used: used * 1024, total: total * 1024 };
}

function parseDisks(text: string): OverviewDisk[] {
  const disks: OverviewDisk[] = [];
  const mounts = new Set<string>();
  const pseudo = new Set(['tmpfs', 'devtmpfs', 'shm', 'none', 'udev', 'proc', 'sysfs', 'cgroup', 'cgroup2']);
  for (const line of text.split('\n').slice(1)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 6) continue;
    const [filesystem = '', totalText = '', usedText = ''] = parts;
    const mount = parts.slice(5).join(' ');
    const totalKb = Number(totalText);
    const usedKb = Number(usedText);
    if (!Number.isFinite(totalKb) || !Number.isFinite(usedKb) || totalKb <= 0) continue;
    if ((pseudo.has(filesystem) && mount !== '/') || mounts.has(mount)) continue;
    if (['/proc', '/sys', '/dev', '/run'].some((prefix) => mount === prefix || mount.startsWith(`${prefix}/`))) continue;
    if (['/etc/resolv.conf', '/etc/hostname', '/etc/hosts'].includes(mount)) continue;
    mounts.add(mount);
    disks.push({ mount, filesystem, used: usedKb * 1024, total: totalKb * 1024 });
  }
  return disks.toSorted((one, other) => Number(other.mount === '/') - Number(one.mount === '/') || one.mount.localeCompare(other.mount)).slice(0, 12);
}

function parsePorts(text: string): number[] {
  const ports = new Set<number>();
  for (const line of text.split('\n').slice(1)) {
    const columns = line.trim().split(/\s+/);
    if (columns.length < 4 || columns[3] !== '0A') continue;
    const local = columns[1];
    if (!local) continue;
    const colon = local.lastIndexOf(':');
    if (colon < 0) continue;
    const port = Number.parseInt(local.slice(colon + 1), 16);
    if (Number.isInteger(port) && port >= 1 && port <= 65535) ports.add(port);
  }
  return [...ports].toSorted((one, other) => one - other);
}

function parseUsers(text: string): OverviewUser[] {
  const users: OverviewUser[] = [];
  const seen = new Set<string>();
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const columns = trimmed.split(/\s+/);
    const name = columns[0];
    const terminal = columns[1] ?? '';
    if (!name) continue;
    const key = `${name}\0${terminal}`;
    if (seen.has(key)) continue;
    seen.add(key);
    users.push({ name, terminal });
    if (users.length >= 20) break;
  }
  return users;
}
