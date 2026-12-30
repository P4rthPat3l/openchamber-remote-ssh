import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { runCommand } from './command.ts';

const attributes = (id: string) => ['service', 'openchamber-remote-ssh', 'server', id];

/** Looked up each time, so installing the package is enough. */
export const canSaveSecrets = () => (process.env.PATH ?? '').split(delimiter).some((folder) => existsSync(join(folder, 'secret-tool')));

/** Null also when the keyring stays locked. The secret is then asked for. */
export async function readSecret(id: string, timeoutMs = 60_000, signal?: AbortSignal): Promise<string | null> {
  try {
    // The system may ask the user to unlock the keyring first.
    return await runCommand('secret-tool', ['lookup', ...attributes(id)], { timeout: timeoutMs, signal });
  } catch {
    return null;
  }
}

// The arguments and the input stay out of the message.
const report = (what: string, code: unknown) => console.error(`failed to ${what} a password in the system keyring: secret-tool ended with ${code}`);
const codeOf = (error: unknown) => (error instanceof Error && 'code' in error ? error.code : null);

export async function storeSecret(id: string, name: string, value: string): Promise<boolean> {
  try {
    await runCommand('secret-tool', ['store', `--label=Remote SSH: ${name}`, ...attributes(id)], { input: value, timeout: 10_000 });
    return true;
  } catch (error) {
    report('save', codeOf(error));
    return false;
  }
}

export async function clearSecret(id: string): Promise<boolean> {
  try {
    // Short, because it can follow a failed save within the 20 seconds a request has.
    await runCommand('secret-tool', ['clear', ...attributes(id)], { timeout: 4000 });
    return true;
  } catch (error) {
    // Without an entry it ends with 1 and says nothing.
    if (codeOf(error) === 1 && error instanceof Error && 'stderr' in error && error.stderr === '') return true;
    report('delete', codeOf(error));
    return false;
  }
}
