import { existsSync, globSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { utils } from 'ssh2';
import type { KnownHost, KnownKey } from '../contract.ts';
import { runCommand } from './command.ts';

const folder = join(homedir(), '.ssh');
const config = join(folder, 'config');

export const expandHome = (path: string) => path.replace(/^~(?=\/)/, homedir());
export const shortenHome = (path: string) => (path.startsWith(`${homedir()}/`) ? `~${path.slice(homedir().length)}` : path);

export const needsPassphrase = (key: Buffer) => {
  const parsed = utils.parseKey(key);
  return parsed instanceof Error && parsed.message.includes('no passphrase given');
};

/** The names of the hosts in a config file and in the files it includes. Patterns are not hosts. */
async function readNames(file: string, seen: Set<string>): Promise<string[]> {
  if (seen.has(file)) return [];
  seen.add(file);
  const text = await readFile(file, 'utf8').catch(() => '');
  const names: string[] = [];
  for (const line of text.split('\n')) {
    const [, keyword, rest = ''] = /^\s*(host|include)(?:\s*=\s*|\s+)(.*)$/i.exec(line) ?? [];
    const words = [...rest.replace(/(^|\s)#.*$/, '').matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain ?? '');
    if (keyword?.toLowerCase() === 'host') names.push(...words.filter((word) => !/[*?!]/.test(word)));
    if (keyword?.toLowerCase() === 'include') {
      for (const pattern of words) for (const found of globSync(resolve(folder, expandHome(pattern)))) names.push(...(await readNames(found, seen)));
    }
  }
  return names;
}

/** `ssh` itself says what a host means, because later sections of the file also apply to it. */
async function readHost(name: string): Promise<KnownHost | null> {
  // Given by name, because ssh looks the file up without regard to HOME.
  const output = await runCommand('ssh', ['-F', config, '-G', '--', name], { timeout: 5000 }).catch(() => null);
  if (output === null) return null;
  const values = output.split('\n').map((line) => /^(\S+) (.*)$/.exec(line) ?? []);
  const all = (keyword: string) => values.filter(([, found]) => found === keyword).map(([, , value = '']) => value);
  const isDirect = [...all('proxyjump'), ...all('proxycommand')].every((value) => value === 'none');
  const key = all('identityfile').find((path) => existsSync(expandHome(path)));
  return { name, host: all('hostname')[0] ?? name, port: Number(all('port')[0] ?? 22), user: all('user')[0] ?? '', keyPath: key ? shortenHome(key) : null, isSupported: isDirect };
}

export async function readHosts(): Promise<KnownHost[]> {
  const names = new Set(await readNames(config, new Set()));
  const hosts = await Promise.all([...names].map(readHost));
  return hosts.filter((host) => host !== null);
}

/** What the form needs to know about a key. Its content stays here. */
export async function readKey(path: string): Promise<KnownKey | null> {
  const content = await readFile(expandHome(path)).catch(() => null);
  if (!content?.subarray(0, 100).includes('PRIVATE KEY')) return null;
  return { path, isEncrypted: needsPassphrase(content) };
}

export async function readKeys(): Promise<KnownKey[]> {
  const names = await readdir(folder).catch(() => []);
  const keys = await Promise.all(names.toSorted().map((name) => readKey(`~/.ssh/${name}`)));
  return keys.filter((key) => key !== null);
}
