import { createConnection } from 'node:net';
import { AgentProtocol, BaseAgent, type ParsedKey, type SignCallback, type SigningRequestOptions } from 'ssh2';

export function agentSocketPath(): string | null {
  const path = process.env.SSH_AUTH_SOCK;
  return path ? path : null;
}

export function canReachAgent(path: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection(path);
    let isDone = false;
    const finish = (isOpen: boolean) => {
      if (isDone) return;
      isDone = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(isOpen);
    };
    const timer = setTimeout(() => finish(false), 1000);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

type Request<T> = (protocol: AgentProtocol, finish: (error: Error | null, result?: T) => void) => void;

/** Runs agent requests on sockets that can be closed when the connection attempt ends. */
export class CancellableAgent extends BaseAgent<ParsedKey> {
  private readonly path: string;
  private readonly requests = new Set<(error: Error) => void>();
  private isClosed = false;

  constructor(path: string) {
    super();
    this.path = path;
  }

  private request<T>(start: Request<T>, done: (error: Error | null, result?: T) => void): void {
    if (this.isClosed) {
      done(new Error('The SSH agent request was cancelled.'));
      return;
    }
    const socket = createConnection(this.path);
    const protocol = new AgentProtocol(true);
    let isFinished = false;
    const finish = (error: Error | null, result?: T) => {
      if (isFinished) return;
      isFinished = true;
      this.requests.delete(finish);
      socket.destroy();
      protocol.destroy();
      done(error, result);
    };
    this.requests.add(finish);
    const fail = () => finish(new Error('The SSH agent did not answer.'));
    socket.once('error', fail);
    socket.once('close', fail);
    protocol.once('error', fail);
    protocol.once('close', fail);
    protocol.pipe(socket).pipe(protocol);
    start(protocol, (error, result) => finish(error, result));
  }

  /** Fails every pending request and refuses new ones. Safe to call more than once. */
  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    const pending = [...this.requests];
    this.requests.clear();
    for (const finish of pending) finish(new Error('The SSH agent request was cancelled.'));
  }

  getIdentities(callback: (error: Error | undefined, keys?: ParsedKey[]) => void): void {
    this.request<ParsedKey[]>(
      (protocol, finish) => {
        protocol.getIdentities((error, keys) => finish(error ?? null, keys));
      },
      (error, keys) => callback(error ?? undefined, keys),
    );
  }

  sign(pubKey: ParsedKey, data: Buffer, options: SigningRequestOptions | SignCallback, callback?: SignCallback): void {
    const isOptions = typeof options !== 'function';
    const done = typeof options === 'function' ? options : callback;
    const settings = isOptions ? options : undefined;
    if (!done) return;
    this.request<Buffer>(
      (protocol, finish) => {
        protocol.sign(pubKey, data, settings, (error, signature) => finish(error ?? null, signature));
      },
      (error, signature) => done(error, signature),
    );
  }
}
