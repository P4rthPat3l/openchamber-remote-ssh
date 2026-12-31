import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { utils, type ParsedKey } from 'ssh2';
import type { KnownKey } from '../contract.ts';
import { isPpk, parsePpkKey, readPpkInfo, readSshString } from './ppk.ts';
import { expandHome } from './ssh-config.ts';

const MAX_KEY_FILE = 1024 * 1024;

type KeyProblem = 'missing' | 'unusable' | 'no-match';
type ResolvedKey = { ok: true; key: KnownKey } | { ok: false; problem: KeyProblem };

export const keyProblemMessage = (problem: KeyProblem) =>
  problem === 'no-match'
    ? 'No private key matches this public key. Put the private key beside the public key, or choose the private key instead.'
    : 'No private key here. Check the path or choose a key.';

type PrivateKey = { kind: 'pem' | 'ppk'; isEncrypted: boolean; publicBlob: Buffer | null };

function opensshPublicBlob(content: Buffer): Buffer | null {
  const text = content.toString('latin1').trim();
  const match = /^-----BEGIN OPENSSH PRIVATE KEY-----\r?\n([\s\S]+?)\r?\n-----END OPENSSH PRIVATE KEY-----$/.exec(text);
  if (!match) return null;
  const data = Buffer.from(match[1] ?? '', 'base64');
  if (data.length < 15 || data.subarray(0, 15).toString('latin1') !== 'openssh-key-v1\0') return null;
  let position = 15;
  for (let index = 0; index < 3; index += 1) {
    const field = readSshString(data, position);
    if (!field) return null;
    position = field.next;
  }
  if (position + 4 > data.length) return null;
  const count = data.readUInt32BE(position);
  position += 4;
  if (count < 1) return null;
  return readSshString(data, position)?.value ?? null;
}

export function needsPassphrase(content: Buffer): boolean {
  if (isPpk(content)) return readPpkInfo(content)?.isEncrypted ?? false;
  const parsed = utils.parseKey(content);
  return parsed instanceof Error && parsed.message.includes('no passphrase given');
}

function privateKeyInfo(content: Buffer): PrivateKey | null {
  if (isPpk(content)) {
    const info = readPpkInfo(content);
    return info ? { kind: 'ppk', isEncrypted: info.isEncrypted, publicBlob: info.publicBlob } : null;
  }
  if (!content.subarray(0, 100).includes('PRIVATE KEY')) return null;
  const parsed = utils.parseKey(content);
  if (!(parsed instanceof Error) && parsed.isPrivateKey()) return { kind: 'pem', isEncrypted: false, publicBlob: parsed.getPublicSSH() };
  const isEncrypted = parsed instanceof Error && parsed.message.includes('no passphrase given');
  return { kind: 'pem', isEncrypted, publicBlob: opensshPublicBlob(content) };
}

function rfc4716Blob(text: string): Buffer | null {
  const lines = text.split(/\r\n|\n|\r/).map((line) => line.trimEnd());
  if (lines[0]?.trim() !== '---- BEGIN SSH2 PUBLIC KEY ----') return null;
  let index = 1;
  while (index < lines.length) {
    const line = lines[index]?.trim() ?? '';
    if (!/^[\x21-\x39\x3B-\x7E]+:/.test(line)) break;
    let header = line;
    index += 1;
    while (header.endsWith('\\') && index < lines.length) {
      header = lines[index]?.trim() ?? '';
      index += 1;
    }
  }
  const base64: string[] = [];
  for (; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? '';
    if (line === '---- END SSH2 PUBLIC KEY ----') break;
    if (line === '') continue;
    if (!/^[A-Za-z0-9+/=]+$/.test(line)) return null;
    base64.push(line);
  }
  if (lines[index]?.trim() !== '---- END SSH2 PUBLIC KEY ----') return null;
  const blob = Buffer.from(base64.join(''), 'base64');
  const type = readSshString(blob, 0);
  return type && type.value.length > 0 ? blob : null;
}

function publicKeyBlob(content: Buffer): Buffer | null {
  const text = content.toString('utf8').replace(/^\uFEFF/, '').trim();
  if (text.startsWith('---- BEGIN SSH2 PUBLIC KEY ----')) return rfc4716Blob(text);
  const first = text.split(/\r\n|\n|\r/).find((line) => line.trim() !== '');
  if (!first) return null;
  const match = /^(\S+)\s+([A-Za-z0-9+/=]+)(?:\s.*)?$/.exec(first.trim());
  if (!match) return null;
  const blob = Buffer.from(match[2] ?? '', 'base64');
  const type = readSshString(blob, 0);
  return type && type.value.toString('latin1') === match[1] ? blob : null;
}

async function readCandidate(folder: string, name: string): Promise<Buffer | null> {
  const path = join(folder, name);
  const info = await stat(path).catch(() => null);
  if (!info?.isFile() || info.size > MAX_KEY_FILE) return null;
  return readFile(path).catch(() => null);
}

function compareCandidates(pubName: string) {
  const stem = pubName.toLowerCase().endsWith('.pub') ? pubName.slice(0, -4) : pubName;
  const rank = (name: string) => (stem !== '' && name === stem ? 0 : stem !== '' && name.startsWith(`${stem}.`) ? 1 : 2);
  return (one: string, other: string) => {
    const byRank = rank(one) - rank(other);
    if (byRank !== 0) return byRank;
    const byFormat = Number(/\.ppk$/i.test(one)) - Number(/\.ppk$/i.test(other));
    if (byFormat !== 0) return byFormat;
    return one < other ? -1 : one > other ? 1 : 0;
  };
}

async function folderNames(folder: string, pubName: string, excludeName: string | null): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => !entry.isDirectory() && !entry.isFIFO() && !entry.isSocket() && !entry.isBlockDevice() && !entry.isCharacterDevice())
    .map((entry) => entry.name)
    .filter((name) => name !== excludeName)
    .toSorted(compareCandidates(pubName));
}

async function scanFolder(
  folder: string,
  displayPath: (name: string) => string,
  pubName: string,
  target: Buffer,
  allowFallback: boolean,
  excludeName: string | null,
): Promise<{ match: KnownKey | null; fallback: KnownKey | null }> {
  const stem = pubName.toLowerCase().endsWith('.pub') ? pubName.slice(0, -4) : pubName;
  let fallback: KnownKey | null = null;
  for (const name of await folderNames(folder, pubName, excludeName)) {
    const content = await readCandidate(folder, name);
    if (!content) continue;
    const info = privateKeyInfo(content);
    if (!info) continue;
    if (info.publicBlob) {
      if (info.publicBlob.equals(target)) return { match: { path: displayPath(name), isEncrypted: info.isEncrypted }, fallback: null };
      continue;
    }
    if (allowFallback && info.isEncrypted && stem !== '' && (name === stem || name.startsWith(`${stem}.`))) {
      fallback ??= { path: displayPath(name), isEncrypted: info.isEncrypted };
    }
  }
  return { match: null, fallback };
}

async function findMatchingKey(publicPath: string, target: Buffer): Promise<KnownKey | null> {
  const displayFolder = dirname(publicPath);
  const folder = displayFolder === '~' ? homedir() : expandHome(displayFolder);
  const publicName = basename(publicPath);
  const local = await scanFolder(folder, (name) => join(displayFolder, name), publicName, target, true, publicName);
  if (local.match) return local.match;
  const sshFolder = join(homedir(), '.ssh');
  if (folder !== sshFolder) {
    const home = await scanFolder(sshFolder, (name) => `~/.ssh/${name}`, publicName, target, false, null);
    if (home.match) return home.match;
  }
  return local.fallback;
}

/** Resolves a private key path, or a public key path to its matching private key. */
export async function resolveKey(path: string): Promise<ResolvedKey> {
  const expanded = path === '~' ? homedir() : expandHome(path);
  const content = await readFile(expanded).catch(() => null);
  if (!content) return { ok: false, problem: 'missing' };
  if (content.length > MAX_KEY_FILE) return { ok: false, problem: 'unusable' };
  const privateKey = privateKeyInfo(content);
  if (privateKey) return { ok: true, key: { path, isEncrypted: privateKey.isEncrypted } };
  const target = publicKeyBlob(content);
  if (!target) return { ok: false, problem: 'unusable' };
  const match = await findMatchingKey(path, target);
  return match ? { ok: true, key: match } : { ok: false, problem: 'no-match' };
}

export async function readKey(path: string): Promise<KnownKey | null> {
  const resolved = await resolveKey(path);
  return resolved.ok ? resolved.key : null;
}

export async function readKeys(): Promise<KnownKey[]> {
  const folder = join(homedir(), '.ssh');
  const names = (await readdir(folder).catch(() => [])).toSorted();
  const keys = await Promise.all(
    names.map(async (name) => {
      if (name.toLowerCase().endsWith('.pub')) return null;
      const content = await readCandidate(folder, name);
      if (!content) return null;
      const info = privateKeyInfo(content);
      return info ? { path: `~/.ssh/${name}`, isEncrypted: info.isEncrypted } : null;
    }),
  );
  return keys.filter((key): key is KnownKey => key !== null);
}

export async function parsePrivateKey(content: Buffer, passphrase?: string): Promise<ParsedKey | Error> {
  if (isPpk(content)) return parsePpkKey(content, passphrase);
  return utils.parseKey(content, passphrase);
}
