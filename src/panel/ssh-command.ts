import type { Server } from '../contract.ts';

const USER = /^[A-Za-z0-9._-]+$/;
const HOSTNAME = /^[A-Za-z0-9._-]+$/;
const COPY_ERROR = 'Could not build an SSH command for these server details.';
const PPK_ERROR = 'OpenSSH cannot read a PPK key. Convert it with PuTTYgen first.';

const shellWord = (text: string) => (/^[\w@%+=:,./~-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`);

type DestinationHost = { address: string; isIpv6: boolean };

/** Accepts a host name or IPv6 literal, bare or in brackets, and returns its bare address. */
function parseDestinationHost(host: string): DestinationHost | null {
  if (host.length === 0) return null;
  const isBracketed = host.startsWith('[') && host.endsWith(']');
  const address = isBracketed ? host.slice(1, -1) : host;
  if (isBracketed) {
    if (address.includes('[') || address.includes(']') || !address.includes(':')) return null;
  } else if (HOSTNAME.test(host)) {
    return { address: host, isIpv6: false };
  } else if (!host.includes(':')) {
    return null;
  }
  try {
    new URL(`http://[${address}]/`);
    return { address, isIpv6: true };
  } catch {
    return null;
  }
}

function targetDestination(user: string, host: string): string | null {
  if (!USER.test(user)) return null;
  const parsed = parseDestinationHost(host);
  return parsed === null ? null : `${user}@${parsed.address}`;
}

function jumpDestination(user: string, host: string, port: number): string | null {
  if (!USER.test(user)) return null;
  const parsed = parseDestinationHost(host);
  if (parsed === null) return null;
  const writtenHost = parsed.isIpv6 ? `[${parsed.address}]` : parsed.address;
  return `${user}@${writtenHost}${port === 22 ? '' : `:${port}`}`;
}

export function sshCommand({ auth, keyPath, port, user, host, jumpId, jump }: Server): { command: string } | { error: string } {
  const target = targetDestination(user, host);
  if (target === null || (jumpId !== null && jump === null)) return { error: COPY_ERROR };
  if (auth === 'key' && keyPath.toLowerCase().endsWith('.ppk')) return { error: PPK_ERROR };
  const args = ['ssh'];
  if (auth === 'key') args.push('-i', shellWord(keyPath));
  if (port !== 22) args.push('-p', String(port));
  if (jump) {
    const jumpHost = jumpDestination(jump.user, jump.host, jump.port);
    if (jumpHost === null) return { error: COPY_ERROR };
    args.push('-J', shellWord(jumpHost));
  }
  args.push('--', shellWord(target));
  return { command: args.join(' ') };
}
