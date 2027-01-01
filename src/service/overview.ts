import type { Client, ClientChannel } from 'ssh2';
import type { ServerOverview } from '../contract.ts';
import { entryOf } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { parseOverview } from './overview-parse.ts';
import { findServer } from './store.ts';

const TIMEOUT = 8000;
const SCRIPT = [
  'echo __RS_OS__',
  'uname -sr 2>/dev/null',
  'echo __RS_UPTIME__',
  'cat /proc/uptime 2>/dev/null',
  'echo __RS_LOAD__',
  'cat /proc/loadavg 2>/dev/null',
  'echo __RS_CPU__',
  'cat /proc/stat 2>/dev/null',
  'echo __RS_MEM__',
  'cat /proc/meminfo 2>/dev/null',
  'echo __RS_DF__',
  'df -Pk 2>/dev/null',
  'if [ -r /proc/net/tcp ] || [ -r /proc/net/tcp6 ]; then echo __RS_TCP__; cat /proc/net/tcp 2>/dev/null; echo __RS_TCP6__; cat /proc/net/tcp6 2>/dev/null; fi',
  'if command -v who >/dev/null 2>&1; then echo __RS_WHO__; who 2>/dev/null; fi',
].join('; ');
const COMMAND = `env LC_ALL=C sh -c '${SCRIPT}'`;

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
