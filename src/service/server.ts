import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { ZodError } from 'zod';
import {
  bookmarkRequest,
  connectRequest,
  deleteRequest,
  downloadRequest,
  fileSaveQuery,
  filesRequest,
  inputRequest,
  keyRequest,
  localFilesRequest,
  localFolderRequest,
  localRequest,
  nameRequest,
  overviewRequest,
  partQuery,
  probeCloseRequest,
  probeListRequest,
  probeStartRequest,
  readRequest,
  reconnectHoldRequest,
  recentRequest,
  renameRequest,
  saveRequest,
  serverRequest,
  sizeRequest,
  stateRequest,
  terminalLogQuery,
  transferRequest,
  trustRequest,
  uploadCheckRequest,
  uploadRequest,
  jumpInfoOf,
  type ErrorAnswer,
  type SaveRequest,
  type State,
} from '../contract.ts';
import { cancelReconnect, connect, disconnect, entryOf, forgetConnection, NOT_DELETED, NOT_SAVED, openShellOf, setReconnectHold, shellOf, trust } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { announceState } from './events.ts';
import { jumpProblem } from './jump.ts';
import { keyProblemMessage, readKey, readKeys, resolveKey } from './keys.ts';
import { tryServerChange } from './server-lock.ts';
import { createFile, createFolder, listFolder, readRemoteFile, renameItem, saveRemoteFile } from './files.ts';
import { addFolder, listLocal, listLocalFiles, saveTerminalLog } from './local.ts';
import { closeProbe, listProbe, startProbe, trustFromProbe } from './probe.ts';
import { projectOf } from './project.ts';
import { collectOverview } from './overview.ts';
import { rememberRecent, setBookmark } from './places.ts';
import { canSaveSecrets, clearSecret, storeSecret } from './secrets.ts';
import { readHosts } from './ssh-config.ts';
import { changeServers, isSameTarget, readServers } from './store.ts';
import { endOf, readShell, resizeShell, writeShell } from './terminal.ts';
import { cancelTransfer, checkUpload, dismissTransfer, forgetTransfer, readTransfer, requireNoDelete, requireNoTransfer, retryTransfer, startDelete, startDownload, startUpload, uploadPart } from './transfers.ts';

const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const token = process.env.OPENCHAMBER_SERVICE_TOKEN;
if (!port || !token) throw new Error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN must be set');

async function readState(directory: string | null): Promise<State> {
  const project = directory && (await projectOf(directory));
  const all = readServers();
  const servers = all
    .filter((server) => server.project === null || server.project === project)
    .map((server) => {
      const { connection, shell } = entryOf(server.id);
      const jump = server.jumpId === null ? null : (all.find((candidate) => candidate.id === server.jumpId) ?? null);
      return { ...server, connection, shell: shell && { id: shell.id, end: endOf(shell) }, jump: jump ? jumpInfoOf(jump) : null };
    });
  return { project, canSaveSecrets: canSaveSecrets(), servers, transfer: readTransfer() };
}

async function lockedChange<T>(work: () => Promise<T>): Promise<T> {
  const release = tryServerChange();
  if (!release) throw new ServiceError('BUSY', 'Another server change is in progress. Try again.');
  try {
    return await work();
  } finally {
    release();
  }
}

const saveServer = (request: SaveRequest) =>
  lockedChange(async () => {
    const { directory, secret, probe, ...rest } = request;
    const { id } = rest;
    const servers = readServers();
    const problem = jumpProblem(servers, id, rest.jumpId);
    if (problem) throw new ServiceError('BAD_FIELD', 'The jump host cannot be used.', { jumpId: problem });
    let keyPath = rest.keyPath;
    if (rest.auth === 'key') {
      const resolved = await resolveKey(keyPath);
      if (!resolved.ok) throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: keyProblemMessage(resolved.problem) });
      keyPath = resolved.key.path;
    }
    const fields = { ...rest, keyPath };
    const project = directory && (await projectOf(directory));
    const old = servers.find((server) => server.id === id);
    const hasMoved = old !== undefined && (old.host !== fields.host || old.port !== fields.port);
    const isOther = old !== undefined && !isSameTarget(old, fields);
    const isAttemptOther = isOther || (old !== undefined && old.jumpId !== fields.jumpId);
    const tested = trustFromProbe(probe, fields.host, fields.port);
    const name = fields.name || fields.host;
    let hasSecret = secret.kind === 'keep' && !isOther && old?.hasSecret === true;
    let warning: string | null = null;
    let isSecretDecision = secret.kind !== 'keep';
    if (secret.kind === 'set') {
      hasSecret = await storeSecret(id, name, secret.value);
      if (!hasSecret) {
        warning = NOT_SAVED;
        // An older one may still be there.
        await clearSecret(id);
      }
    } else if (old?.hasSecret && !hasSecret) {
      isSecretDecision = true;
      if (!(await clearSecret(id))) warning = NOT_DELETED;
    }
    const secretRevision = (old?.secretRevision ?? 0) + (isSecretDecision ? 1 : 0);
    // The panel makes the id, so a save repeated after a lost answer does not add a second server.
    await changeServers((latest) => {
      const before = latest.find((server) => server.id === id);
      const saved = {
        ...fields,
        name,
        project,
        hasSecret,
        secretRevision,
        trust: tested ?? ((!hasMoved && before?.trust) || null),
        bookmarks: before?.bookmarks ?? [],
        recents: before?.recents ?? [],
      };
      return before ? latest.map((server) => (server === before ? saved : server)) : [...latest, saved];
    });
    // An open attempt or question is about the old values. A session stays, and so does the output of an ended one.
    if (isAttemptOther) {
      cancelReconnect(id);
      if (!['connected', 'ended'].includes(entryOf(id).connection.status)) disconnect(id);
    }
    announceState();
    return { warning };
  });

const removeServer = (id: string) =>
  lockedChange(async () => {
    const servers = readServers();
    const server = servers.find((candidate) => candidate.id === id);
    if (!server) throw new ServiceError('NOT_FOUND', 'This server was removed.');
    const dependents = servers.filter((candidate) => candidate.jumpId === id);
    if (dependents.length > 0) {
      const names = dependents.map((candidate) => candidate.name || candidate.host).join(', ');
      throw new ServiceError('CONFLICT', `This server is used as a jump host by ${names}. Change their Jump host first.`);
    }
    forgetTransfer(id);
    forgetConnection(id);
    await changeServers((latest) => latest.filter((candidate) => candidate.id !== id));
    announceState();
    // Also without `hasSecret`, because an earlier save may have failed halfway.
    const isCleared = await clearSecret(id);
    return { warning: server.hasSecret && !isCleared ? NOT_DELETED : null };
  });

// The host stops the service, and with it every session, when a text route takes 20 seconds. Slow work is
// started here and reported through the state.
const routes = new Map<string, (body: unknown, query: URLSearchParams) => unknown>([
  ['/state', (body) => readState(stateRequest.parse(body).directory)],
  ['/server/save', (body) => saveServer(saveRequest.parse(body))],
  ['/server/remove', (body) => removeServer(serverRequest.parse(body).id)],
  ['/probe/start', (body) => startProbe(probeStartRequest.parse(body))],
  ['/probe/list', (body) => listProbe(probeListRequest.parse(body))],
  ['/probe/close', async (body) => {
    const { probe, keepTrust } = probeCloseRequest.parse(body);
    await closeProbe(probe, keepTrust);
  }],
  ['/ssh/suggestions', async () => {
    const [hosts, keys] = await Promise.all([readHosts(), readKeys()]);
    return { hosts, keys };
  }],
  ['/ssh/key', async (body) => ({ key: await readKey(keyRequest.parse(body).path) })],
  ['/connect', (body) => {
    const { id, secret, challenge } = connectRequest.parse(body);
    return connect(id, secret, challenge);
  }],
  ['/trust', (body) => {
    const { id, fingerprint } = trustRequest.parse(body);
    return trust(id, fingerprint);
  }],
  ['/disconnect', (body) => disconnect(serverRequest.parse(body).id)],
  ['/reconnect/hold', (body) => {
    const { id, isHeld } = reconnectHoldRequest.parse(body);
    setReconnectHold(id, isHeld);
  }],
  ['/paths/bookmark', (body) => setBookmark(bookmarkRequest.parse(body))],
  ['/paths/recent', (body) => rememberRecent(recentRequest.parse(body))],
  ['/overview', (body) => collectOverview(overviewRequest.parse(body).id)],
  ['/files/list', (body) => listFolder(filesRequest.parse(body))],
  ['/files/read', (body) => readRemoteFile(filesRequest.parse(body))],
  ['/files/save', (body, query) => {
    if (!Buffer.isBuffer(body)) throw new ServiceError('BAD_REQUEST', 'The file is sent as bytes.');
    const request = fileSaveQuery.parse(Object.fromEntries(query));
    requireNoTransfer();
    return saveRemoteFile(request, body);
  }],
  ['/files/rename', (body) => {
    const request = renameRequest.parse(body);
    requireNoDelete(request.id);
    return renameItem(request);
  }],
  ['/files/folder', (body) => {
    const request = nameRequest.parse(body);
    requireNoDelete(request.id);
    return createFolder(request);
  }],
  ['/files/file', (body) => {
    const request = nameRequest.parse(body);
    requireNoDelete(request.id);
    return createFile(request);
  }],
  ['/files/delete', (body) => startDelete(deleteRequest.parse(body))],
  ['/upload/check', (body) => checkUpload(uploadCheckRequest.parse(body))],
  ['/upload/start', (body) => startUpload(uploadRequest.parse(body))],
  ['/upload/part', (body, query) => {
    if (!Buffer.isBuffer(body)) throw new ServiceError('BAD_REQUEST', 'A part is sent as bytes.');
    return uploadPart(partQuery.parse(Object.fromEntries(query)), body);
  }],
  ['/local/list', (body) => listLocal(localRequest.parse(body).folder)],
  ['/local/files', (body) => listLocalFiles(localFilesRequest.parse(body).path)],
  ['/local/folder', (body) => addFolder(localFolderRequest.parse(body))],
  ['/terminal/log', (body, query) => {
    if (!Buffer.isBuffer(body)) throw new ServiceError('BAD_REQUEST', 'The log is sent as bytes.');
    return saveTerminalLog(terminalLogQuery.parse(Object.fromEntries(query)).server, body);
  }],
  ['/download/start', (body) => startDownload(downloadRequest.parse(body))],
  ['/transfer/cancel', (body) => cancelTransfer(transferRequest.parse(body).id)],
  ['/transfer/retry', (body) => retryTransfer(transferRequest.parse(body).id)],
  ['/transfer/dismiss', (body) => dismissTransfer(transferRequest.parse(body).id)],
  ['/terminal/read', (body) => {
    const request = readRequest.parse(body);
    return readShell(shellOf(request.id, request.shell), request);
  }],
  ['/terminal/input', (body) => {
    const request = inputRequest.parse(body);
    writeShell(openShellOf(request.id, request.shell), request);
  }],
  ['/terminal/size', (body) => {
    const request = sizeRequest.parse(body);
    resizeShell(openShellOf(request.id, request.shell), request);
  }],
]);

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  return request.headers['content-type'] === 'application/octet-stream' ? body : JSON.parse(body.toString('utf8'));
}

function failure(route: string, error: unknown): { status: number; body: ErrorAnswer } {
  if (error instanceof ServiceError) return { status: 400, body: { error: { code: error.code, message: error.message, fields: error.fields } } };
  if (error instanceof ZodError && (route === '/server/save' || route === '/probe/start')) {
    const fields = Object.fromEntries(error.issues.toReversed().map((issue) => [String(issue.path[0]), issue.message]));
    return { status: 400, body: { error: { code: 'BAD_FIELD', message: 'Some fields need a change.', fields } } };
  }
  // Shown under the name that was typed.
  if (error instanceof ZodError && (route === '/files/rename' || route === '/files/folder' || route === '/files/file')) {
    return { status: 400, body: { error: { code: 'BAD_FIELD', message: error.issues[0]?.message ?? error.message } } };
  }
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return { status: 400, body: { error: { code: 'BAD_REQUEST', message: `${route}: ${error.message}` } } };
  }
  return { status: 500, body: { error: { code: 'FAILED', message: `${route} failed: ${messageOf(error)}` } } };
}

createServer(async (request, response) => {
  if (request.headers.authorization !== `Bearer ${token}`) return send(response, 401, {});
  const { pathname: url, searchParams } = new URL(request.url ?? '/', 'http://localhost');
  if (request.method === 'GET' && url === '/health') return send(response, 200, { ok: true });
  const route = routes.get(url);
  if (request.method !== 'POST' || !route) return send(response, 404, {});
  try {
    send(response, 200, (await route(await readBody(request), searchParams)) ?? {});
  } catch (error) {
    const { status, body } = failure(url, error);
    send(response, status, body);
  }
}).listen(port, '127.0.0.1');
