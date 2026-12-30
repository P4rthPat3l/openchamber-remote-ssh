import { jumpIdentityOf, type StoredServer } from '../contract.ts';
import { readSecret } from './secrets.ts';
import { acquireServerChange } from './server-lock.ts';
import { readServers } from './store.ts';

const jumpDisplayName = (jump: Pick<StoredServer, 'name' | 'host'>) => jump.name || jump.host;

export function jumpProblem(servers: StoredServer[], id: string, jumpId: string | null): string | null {
  if (jumpId === null) return null;
  if (jumpId === id) return 'A server cannot use itself as its jump host.';
  const jump = servers.find((server) => server.id === jumpId);
  if (!jump) return 'Choose a saved server as the jump host.';
  if (jump.jumpId !== null) return 'A jump host cannot use another jump host.';
  if (jump.trust === null) return `Connect to ${jumpDisplayName(jump)} once to trust it before using it as a jump host.`;
  if (servers.some((server) => server.id !== id && server.jumpId === id)) return 'This server is used as a jump host, so it cannot use another jump host.';
  return null;
}

export function jumpMissing(): [title: string, message: string] {
  return ['Jump host not found', 'The saved jump host for this server is missing. Edit server to choose another jump host or none.'];
}

export function jumpNotTrusted(jump: StoredServer): [title: string, message: string] {
  return ['Jump host is not trusted', `Open ${jumpDisplayName(jump)} and connect once to trust it before using it as a jump host.`];
}

export function jumpChangedFingerprint(jump: StoredServer): [title: string, message: string] {
  return ['Jump host fingerprint changed', `The fingerprint of jump host ${jumpDisplayName(jump)} is different from the one you trusted. Open it and connect to check it before using it as a jump host.`];
}

export function jumpUnavailable(jump: StoredServer): [title: string, message: string] {
  return ['Could not use the jump host', `${jumpDisplayName(jump)} uses another jump host, which is not supported.`];
}

export function jumpUnreachable(error: Error & { code?: string; level?: string }, jump: StoredServer): [title: string, message: string] {
  if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') {
    return ['Could not find the jump host', `No server is known as ${jump.host} for the jump host ${jumpDisplayName(jump)}. Check the spelling and your network.`];
  }
  if (error.level === 'client-timeout' || error.level === 'client-socket' || error.code === 'ETIMEDOUT' || error.code === 'ECONNREFUSED' || error.code === 'EHOSTUNREACH') {
    return ['Could not reach the jump host', `Jump host ${jumpDisplayName(jump)} did not answer at ${jump.host} on port ${jump.port}. Check the address, your network and any VPN.`];
  }
  return ['Could not connect to the jump host', `Jump host ${jumpDisplayName(jump)} at ${jump.host} on port ${jump.port} could not complete a connection. Check the address, the port and your network.`];
}

export function jumpTimedOut(jump: StoredServer): [title: string, message: string] {
  return ['Could not reach the jump host', `Jump host ${jumpDisplayName(jump)} did not answer at ${jump.host} on port ${jump.port}. Check the address, your network and any VPN.`];
}

export function jumpKeyMissing(jump: StoredServer): [title: string, message: string] {
  return ['Could not read the jump host key', `There is no readable key at ${jump.keyPath} for jump host ${jumpDisplayName(jump)}. Edit the jump host to choose another key.`];
}

export function jumpKeyUnusable(jump: StoredServer): [title: string, message: string] {
  return ['Could not read the jump host key', `${jump.keyPath} cannot be used for jump host ${jumpDisplayName(jump)}. Edit the jump host to choose another key.`];
}

export function jumpKeyRefused(jump: StoredServer): [title: string, message: string] {
  return ['Could not sign in to the jump host', `${jumpDisplayName(jump)} refused the key ${jump.keyPath} for the user ${jump.user}.`];
}

export function jumpNotAllowed(jump: StoredServer): [title: string, message: string] {
  return ['Could not sign in to the jump host', `Jump host ${jumpDisplayName(jump)} does not allow signing in with a password. Edit the jump host to choose another sign-in method.`];
}

export function jumpAgentRefused(jump: StoredServer): [title: string, message: string] {
  return ['Could not sign in to the jump host', `${jumpDisplayName(jump)} did not accept any key from the SSH agent for the user ${jump.user}.`];
}

export function jumpAgentUnavailable(jump: StoredServer): [title: string, message: string] {
  return ['Could not use the SSH agent for the jump host', `The SSH agent is not running, or it cannot be reached for jump host ${jumpDisplayName(jump)}. Start it and load your key, or edit the jump host to choose another sign-in method.`];
}

export function jumpAgentFailure(jump: StoredServer): [title: string, message: string] {
  return ['Could not use the SSH agent for the jump host', `The SSH agent did not sign with the key for jump host ${jumpDisplayName(jump)}. Try again, or edit the jump host to choose another sign-in method.`];
}

const AUTH_NOUN = { key: 'the key', password: 'the password', agent: 'the agent key' } as const;

export function jumpSecondStep(jump: StoredServer): [title: string, message: string] {
  return ['This sign-in is not supported yet', `Jump host ${jumpDisplayName(jump)} asks for something besides ${AUTH_NOUN[jump.auth]}, such as a second code.`];
}

export function jumpClosed(jump: StoredServer): [title: string, message: string] {
  return ['Could not connect through the jump host', `Jump host ${jumpDisplayName(jump)} closed the connection.`];
}

export function jumpClosedBeforeTerminal(jump: StoredServer): [title: string, message: string] {
  return ['Could not open a terminal', `Jump host ${jumpDisplayName(jump)} closed the connection before the terminal opened.`];
}

/** Reads a jump server and its saved keyring secret under the shared server lock. */
export async function readJumpRecord(
  jumpId: string,
  options: { signal?: AbortSignal; waitTimeoutMs?: number; secretTimeoutMs?: number; typedIdentity?: string | null } = {},
): Promise<{ jump: StoredServer | null; secret: string | null }> {
  const release = await acquireServerChange({ signal: options.signal, timeoutMs: options.waitTimeoutMs });
  try {
    const jump = readServers().find((server) => server.id === jumpId) ?? null;
    if (!jump) return { jump: null, secret: null };
    const needsSecret = jump.hasSecret && jump.auth !== 'agent' && jumpIdentityOf(jump) !== options.typedIdentity;
    const secret = needsSecret ? await readSecret(jump.id, options.secretTimeoutMs ?? 3000, options.signal) : null;
    return { jump, secret };
  } finally {
    release();
  }
}
