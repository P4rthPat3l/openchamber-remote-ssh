import { execFile } from 'node:child_process';

/** Runs a program without a shell and gives its output. Fails when the program does. */
export function runCommand(command: string, args: string[], options: { cwd?: string; input?: string; timeout: number }): Promise<string> {
  // The service's token must not reach another program.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('OPENCHAMBER_')));
  return new Promise((resolve, reject) => {
    const child = execFile(command, args, { cwd: options.cwd, timeout: options.timeout, env }, (error, stdout, stderr) => (error ? reject(Object.assign(error, { stderr })) : resolve(stdout)));
    // A program that ends before it reads its input is reported by its exit code.
    child.stdin?.on('error', () => {});
    child.stdin?.end(options.input);
  });
}
