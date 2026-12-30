import { execFile } from 'node:child_process';

/** Runs a program without a shell and gives its output. Fails when the program does. */
export function runCommand(command: string, args: string[], options: { cwd?: string; input?: string; timeout: number; signal?: AbortSignal }): Promise<string> {
  // The service's token must not reach another program.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('OPENCHAMBER_')));
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) return reject(Object.assign(new Error('The command was cancelled.'), { code: 'ABORT_ERR' }));
    const child = execFile(command, args, { cwd: options.cwd, timeout: options.timeout, env, signal: options.signal }, (error, stdout, stderr) => {
      options.signal?.removeEventListener('abort', abort);
      if (error) reject(Object.assign(error, { stderr }));
      else resolve(stdout);
    });
    const abort = () => child.kill();
    options.signal?.addEventListener('abort', abort, { once: true });
    // A program that ends before it reads its input is reported by its exit code.
    child.stdin?.on('error', () => {});
    child.stdin?.end(options.input);
  });
}
