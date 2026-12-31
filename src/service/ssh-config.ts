import { existsSync, globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import type { KnownHost } from '../contract.ts';
import { runCommand } from './command.ts';

const folder = join(homedir(), '.ssh');
const config = join(folder, 'config');

export const expandHome = (path: string) => path.replace(/^~(?=\/)/, homedir());
export const shortenHome = (path: string) => (path.startsWith(`${homedir()}/`) ? `~${path.slice(homedir().length)}` : path);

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
