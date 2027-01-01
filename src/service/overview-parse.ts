import type { OverviewDisk, OverviewUser, ServerOverview } from '../contract.ts';
import { ServiceError } from './errors.ts';

const MARKERS = /^__RS_(OS|UPTIME|LOAD|CPU|MEM|DF|TCP|TCP6|WHO)__$/;

export function parseOverview(output: string): ServerOverview {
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
    cpuCount: parseCpuCount(sections.get('CPU') ?? ''),
    memory: parseMemory(sections.get('MEM') ?? ''),
    disks: parseDisks(sections.get('DF') ?? ''),
    listeningPorts: hasPorts ? parsePorts(`${sections.get('TCP') ?? ''}\n${sections.get('TCP6') ?? ''}`) : null,
    users: sections.has('WHO') ? parseUsers(sections.get('WHO') ?? '') : null,
    collectedAt: Date.now(),
  };
}

function parseCpuCount(text: string): number | null {
  let count = 0;
  for (const line of text.split('\n')) {
    if (/^cpu\d+\s/.test(line)) count += 1;
  }
  return count > 0 ? count : null;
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

export function parseDisks(text: string): OverviewDisk[] {
  const candidates: OverviewDisk[] = [];
  const mounts = new Set<string>();
  const pseudo = new Set(['tmpfs', 'devtmpfs', 'shm', 'none', 'udev', 'proc', 'sysfs', 'cgroup', 'cgroup2', 'overlay']);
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
    candidates.push({ mount, filesystem, used: usedKb * 1024, total: totalKb * 1024 });
  }
  const disks: OverviewDisk[] = [];
  const filesystems = new Set<string>();
  const sorted = candidates.toSorted((one, other) => Number(other.mount === '/') - Number(one.mount === '/') || one.mount.localeCompare(other.mount));
  for (const disk of sorted) {
    if (filesystems.has(disk.filesystem)) continue;
    filesystems.add(disk.filesystem);
    disks.push(disk);
    if (disks.length === 12) break;
  }
  return disks;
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
