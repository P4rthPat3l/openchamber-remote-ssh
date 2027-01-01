import { argon2dAsync, argon2iAsync, argon2idAsync } from '@noble/hashes/argon2.js';
import { createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { utils, type ParsedKey } from 'ssh2';

const SUPPORTED = new Set(['ssh-rsa', 'ssh-dss', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ecdsa-sha2-nistp521', 'ssh-ed25519']);
const PPK_PREFIX = 'PuTTY-User-Key-File-';
const MAX_MEMORY = 1_048_576;
const MAX_PASSES = 1_000;
const MAX_PARALLELISM = 64;

export const isPpk = (content: Buffer) => content.subarray(0, PPK_PREFIX.length).toString('latin1') === PPK_PREFIX;

type KdfAlgorithm = 'argon2d' | 'argon2i' | 'argon2id';
type Kdf = { algorithm: KdfAlgorithm; memory: number; passes: number; parallelism: number; salt: Buffer };
type PpkFile = {
  version: 2 | 3;
  algorithm: string;
  encryption: 'none' | 'aes256-cbc';
  comment: string;
  publicBlob: Buffer;
  kdf: Kdf | null;
  privateBlob: Buffer;
  mac: Buffer;
};

type PpkInfo = { version: 2 | 3; algorithm: string; isEncrypted: boolean; publicBlob: Buffer };

export function readSshString(buffer: Buffer, offset: number): { value: Buffer; next: number } | null {
  if (offset < 0 || offset + 4 > buffer.length) return null;
  const length = buffer.readUInt32BE(offset);
  const start = offset + 4;
  if (length > buffer.length - start) return null;
  return { value: buffer.subarray(start, start + length), next: start + length };
}

const sshString = (value: Buffer) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(value.length);
  return Buffer.concat([length, value]);
};
const uint32 = (value: number) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
};

/** Canonical SSH mpint: no redundant leading zeros and a zero byte before a high bit. */
function mpint(value: Buffer) {
  let start = 0;
  while (start < value.length - 1 && value[start] === 0) start += 1;
  const trimmed = value.subarray(start);
  return sshString(trimmed[0] !== undefined && (trimmed[0] & 0x80) !== 0 ? Buffer.concat([Buffer.from([0]), trimmed]) : trimmed);
}

function parseOuter(content: Buffer): PpkFile | null {
  const lines = content.toString('latin1').split(/\r\n|\n|\r/);
  let line = 0;
  const header = /^PuTTY-User-Key-File-(2|3): (.+)$/.exec(lines[line++] ?? '');
  if (!header) return null;
  const version = Number(header[1]);
  if (version !== 2 && version !== 3) return null;
  const algorithm = header[2] ?? '';
  if (!SUPPORTED.has(algorithm)) return null;

  const field = (name: string): string | null => {
    const current = lines[line++];
    const prefix = `${name}:`;
    if (current === undefined || !current.startsWith(prefix)) return null;
    const rest = current.slice(prefix.length);
    if (rest !== '' && !rest.startsWith(' ')) return null;
    return rest.startsWith(' ') ? rest.slice(1) : '';
  };
  const encryptionText = field('Encryption');
  if (encryptionText !== 'none' && encryptionText !== 'aes256-cbc') return null;
  const encryption = encryptionText;
  const comment = field('Comment');
  if (comment === null) return null;
  const count = (name: string): number | null => {
    const value = field(name);
    if (value === null || !/^\d+$/.test(value)) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : null;
  };
  const blob = (name: string): Buffer | null => {
    const countLines = count(`${name}-Lines`);
    if (countLines === null || countLines < 1 || countLines > lines.length - line) return null;
    const base64 = lines.slice(line, line + countLines);
    line += countLines;
    if (!base64.every((row) => /^[A-Za-z0-9+/=]+$/.test(row))) return null;
    return Buffer.from(base64.join(''), 'base64');
  };

  const publicBlob = blob('Public');
  if (!publicBlob) return null;
  const type = readSshString(publicBlob, 0);
  if (!type || type.value.toString('latin1') !== algorithm) return null;

  let kdf: Kdf | null = null;
  if (version === 3 && encryption !== 'none') {
    const flavour = field('Key-Derivation');
    const algorithms: Record<string, KdfAlgorithm> = { Argon2d: 'argon2d', Argon2i: 'argon2i', Argon2id: 'argon2id' };
    const argon2Algorithm = flavour === null ? undefined : algorithms[flavour];
    const memory = count('Argon2-Memory');
    const passes = count('Argon2-Passes');
    const parallelism = count('Argon2-Parallelism');
    const saltText = field('Argon2-Salt');
    if (
      argon2Algorithm === undefined ||
      memory === null ||
      passes === null ||
      parallelism === null ||
      saltText === null ||
      memory < 8 * parallelism ||
      memory > MAX_MEMORY ||
      passes < 1 ||
      passes > MAX_PASSES ||
      parallelism < 1 ||
      parallelism > MAX_PARALLELISM ||
      !/^(?:[0-9a-fA-F]{2})+$/.test(saltText)
    ) {
      return null;
    }
    const salt = Buffer.from(saltText, 'hex');
    if (salt.length < 8 || salt.length > 64) return null;
    kdf = { algorithm: argon2Algorithm, memory, passes, parallelism, salt };
  }

  const privateBlob = blob('Private');
  if (!privateBlob) return null;
  const macText = field('Private-MAC');
  if (macText === null || !/^[0-9a-fA-F]+$/.test(macText)) return null;
  const macLength = version === 3 ? 64 : 40;
  if (macText.length !== macLength) return null;
  return { version, algorithm, encryption, comment, publicBlob, kdf, privateBlob, mac: Buffer.from(macText, 'hex') };
}

/** What the form and key matching need to know about a PPK file, without its passphrase. */
export function readPpkInfo(content: Buffer): PpkInfo | null {
  const ppk = parseOuter(content);
  if (!ppk) return null;
  if (ppk.encryption === 'none') {
    const macKey = ppk.version === 3 ? Buffer.alloc(0) : createHash('sha1').update('putty-private-key-file-mac-key').digest();
    if (!checkMac(ppk, ppk.privateBlob, macKey)) return null;
  }
  return { version: ppk.version, algorithm: ppk.algorithm, isEncrypted: ppk.encryption !== 'none', publicBlob: ppk.publicBlob };
}

async function deriveKeys(ppk: PpkFile, passphrase: string): Promise<{ key: Buffer | null; iv: Buffer | null; macKey: Buffer }> {
  if (ppk.encryption === 'none') {
    const macKey = ppk.version === 3 ? Buffer.alloc(0) : createHash('sha1').update('putty-private-key-file-mac-key').digest();
    return { key: null, iv: null, macKey };
  }
  if (ppk.version === 2) {
    const bytes = Buffer.from(passphrase, 'utf8');
    const first = createHash('sha1').update(uint32(0)).update(bytes).digest();
    const second = createHash('sha1').update(uint32(1)).update(bytes).digest();
    const macKey = createHash('sha1').update('putty-private-key-file-mac-key').update(bytes).digest();
    return { key: Buffer.concat([first, second]).subarray(0, 32), iv: Buffer.alloc(16), macKey };
  }
  if (!ppk.kdf) return { key: null, iv: null, macKey: Buffer.alloc(0) };
  const derive = ppk.kdf.algorithm === 'argon2i' ? argon2iAsync : ppk.kdf.algorithm === 'argon2d' ? argon2dAsync : argon2idAsync;
  // Electron's OpenSSL build has no Argon2, so node:crypto cannot derive PPK v3 keys there.
  const derived = await derive(Buffer.from(passphrase, 'utf8'), ppk.kdf.salt, {
    t: ppk.kdf.passes,
    m: ppk.kdf.memory,
    p: ppk.kdf.parallelism,
    dkLen: 80,
  });
  return {
    key: Buffer.from(derived.subarray(0, 32)),
    iv: Buffer.from(derived.subarray(32, 48)),
    macKey: Buffer.from(derived.subarray(48, 80)),
  };
}

function checkMac(ppk: PpkFile, privatePlain: Buffer, macKey: Buffer): boolean {
  const fields = [ppk.algorithm, ppk.encryption, ppk.comment].map((text) => sshString(Buffer.from(text, 'latin1')));
  const data = Buffer.concat([...fields, sshString(ppk.publicBlob), sshString(privatePlain)]);
  const digest = createHmac(ppk.version === 3 ? 'sha256' : 'sha1', macKey).update(data).digest();
  return digest.length === ppk.mac.length && timingSafeEqual(digest, ppk.mac);
}

/** Turns the PuTTY private blobs into an unencrypted OpenSSH key that `ssh2` can parse. */
function toOpenSsh(ppk: PpkFile, privatePlain: Buffer): string {
  let publicPosition = 0;
  let privatePosition = 0;
  const publicString = () => {
    const field = readSshString(ppk.publicBlob, publicPosition);
    if (!field) throw new Error('The PPK public key is damaged.');
    publicPosition = field.next;
    return field.value;
  };
  const privateMpint = () => {
    const field = readSshString(privatePlain, privatePosition);
    if (!field) throw new Error('The PPK private key is damaged.');
    privatePosition = field.next;
    return mpint(field.value);
  };
  const privateString = () => {
    const field = readSshString(privatePlain, privatePosition);
    if (!field) throw new Error('The PPK private key is damaged.');
    privatePosition = field.next;
    return field.value;
  };
  const type = publicString().toString('latin1');
  let publicBlob: Buffer;
  let fields: Buffer[];
  if (type === 'ssh-rsa') {
    const exponent = publicString();
    const modulus = publicString();
    const exponentMpint = mpint(exponent);
    const modulusMpint = mpint(modulus);
    const d = privateMpint();
    const p = privateMpint();
    const q = privateMpint();
    const inverse = privateMpint();
    publicBlob = Buffer.concat([sshString(Buffer.from(type)), exponentMpint, modulusMpint]);
    fields = [modulusMpint, exponentMpint, d, inverse, p, q];
  } else if (type === 'ssh-dss') {
    const p = publicString();
    const q = publicString();
    const g = publicString();
    const y = publicString();
    const x = privateMpint();
    publicBlob = Buffer.concat([sshString(Buffer.from(type)), ...[p, q, g, y].map((value) => mpint(value))]);
    fields = [mpint(p), mpint(q), mpint(g), mpint(y), x];
  } else if (type.startsWith('ecdsa-sha2-')) {
    const curve = publicString();
    const point = publicString();
    const d = privateMpint();
    publicBlob = Buffer.concat([sshString(Buffer.from(type)), sshString(curve), sshString(point)]);
    fields = [sshString(curve), sshString(point), d];
  } else if (type === 'ssh-ed25519') {
    const point = publicString();
    if (point.length !== 32) throw new Error('The PPK public key is damaged.');
    const seed = privateString();
    if (seed.length !== 32) throw new Error('The PPK private key is damaged.');
    publicBlob = Buffer.concat([sshString(Buffer.from(type)), sshString(point)]);
    fields = [sshString(point), sshString(Buffer.concat([seed, point]))];
  } else {
    throw new Error('This PPK key type is not supported.');
  }
  if (!publicBlob.equals(ppk.publicBlob)) throw new Error('The PPK key is damaged.');

  const check = randomBytes(4);
  let privateBlock = Buffer.concat([
    check,
    check,
    sshString(Buffer.from(type)),
    ...fields,
    sshString(Buffer.from(ppk.comment, 'latin1')),
  ]);
  const paddingLength = (8 - (privateBlock.length % 8)) % 8;
  const padding = Buffer.from(Array.from({ length: paddingLength }, (_, index) => index + 1));
  privateBlock = Buffer.concat([privateBlock, padding]);
  const container = Buffer.concat([
    Buffer.from('openssh-key-v1\0', 'latin1'),
    sshString(Buffer.from('none')),
    sshString(Buffer.from('none')),
    sshString(Buffer.alloc(0)),
    uint32(1),
    sshString(publicBlob),
    sshString(privateBlock),
  ]);
  const base64 = container.toString('base64').match(/.{1,70}/g)?.join('\n') ?? '';
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${base64}\n-----END OPENSSH PRIVATE KEY-----`;
}

/** Parses a PPK v2 or v3 key, decrypting it with `passphrase` when it is encrypted. */
export async function parsePpkKey(content: Buffer, passphrase?: string): Promise<ParsedKey | Error> {
  const ppk = parseOuter(content);
  if (!ppk) return new Error('This PPK key cannot be used.');
  if (ppk.encryption !== 'none' && passphrase === undefined) {
    return new Error('Encrypted PPK private key detected, but no passphrase given');
  }
  let keys: { key: Buffer | null; iv: Buffer | null; macKey: Buffer };
  try {
    keys = await deriveKeys(ppk, passphrase ?? '');
  } catch (error) {
    return error instanceof Error ? error : new Error('The PPK key could not be opened.');
  }
  let privatePlain = ppk.privateBlob;
  if (ppk.encryption === 'aes256-cbc' && keys.key && keys.iv) {
    if (privatePlain.length % 16 !== 0 || privatePlain.length === 0) return new Error('The PPK private key is damaged.');
    try {
      const decipher = createDecipheriv('aes-256-cbc', keys.key, keys.iv);
      decipher.setAutoPadding(false);
      privatePlain = Buffer.concat([decipher.update(privatePlain), decipher.final()]);
    } catch {
      return new Error('The passphrase did not open this PPK key.');
    }
  }
  if (!checkMac(ppk, privatePlain, keys.macKey)) {
    return new Error(ppk.encryption === 'none' ? 'The PPK key is damaged.' : 'The passphrase did not open this PPK key.');
  }
  let openssh: string;
  try {
    openssh = toOpenSsh(ppk, privatePlain);
  } catch (error) {
    return error instanceof Error ? error : new Error('The PPK key is damaged.');
  }
  const parsed = utils.parseKey(openssh);
  if (parsed instanceof Error) return new Error('This PPK key cannot be used.');
  if (!parsed.isPrivateKey()) return new Error('This PPK key cannot be used.');
  if (!parsed.getPublicSSH().equals(ppk.publicBlob)) return new Error('The PPK key is damaged.');
  return parsed;
}
