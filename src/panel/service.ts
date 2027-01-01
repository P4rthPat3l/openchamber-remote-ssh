import type { HostClient } from '@openchamber/sdk';
import type { ErrorAnswer, ErrorCode } from '../contract.ts';

/** Text as `body`, or a file's `bytes`, which the host hands to the service unchanged. */
type ServiceRequest = { method: 'POST'; path: string; query?: Record<string, string>; body?: string; bytes?: Uint8Array<ArrayBuffer> };

/** The host calls the panel uses, so the tests can stand in for OpenChamber. */
export type Host = Pick<HostClient, 'onReady' | 'onDirectory' | 'onServiceEvent' | 'writeClipboard' | 'toast'> & {
  storage: Pick<HostClient['storage'], 'get' | 'set' | 'delete'>;
  serviceRequest: (request: ServiceRequest) => Promise<{ status: number; body: string }>;
};

export class ServiceFailure extends Error {
  constructor(
    readonly code: ErrorCode | 'UNREACHABLE',
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const post = <Answer>(host: Host, path: string, body: unknown) => send<Answer>(host, { method: 'POST', path, body: JSON.stringify(body) });

export const sendBytes = <Answer>(host: Host, path: string, query: Record<string, string>, bytes: Uint8Array<ArrayBuffer>) =>
  send<Answer>(host, { method: 'POST', path, query, bytes });

export const sendPart = (host: Host, query: Record<string, string>, bytes: Uint8Array<ArrayBuffer>) => sendBytes(host, '/upload/part', query, bytes);

async function send<Answer>(host: Host, request: ServiceRequest): Promise<Answer> {
  const response = await host.serviceRequest(request).catch((error) => {
    throw new ServiceFailure('UNREACHABLE', messageOf(error));
  });
  // The service ships with this panel, so its answers are not validated again.
  const answer: Answer & Partial<ErrorAnswer> = JSON.parse(response.body);
  if (response.status === 200) return answer;
  const { code = 'UNREACHABLE', message = `the service answered ${response.status}`, fields } = answer.error ?? {};
  throw new ServiceFailure(code, message, fields);
}

export async function copy(host: Host, text: string): Promise<void> {
  await host.writeClipboard(text).catch((error) => host.toast({ kind: 'error', message: `Could not copy. ${messageOf(error)}` }));
}

/** `crypto.randomUUID` is missing on an http origin, where OpenChamber can run. */
export function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
