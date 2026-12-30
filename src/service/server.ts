import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { ZodError } from 'zod';
import {
  connectRequest,
  deleteRequest,
  downloadRequest,
  fileSaveQuery,
  filesRequest,
  inputRequest,
  keyRequest,
  localFolderRequest,
  localRequest,
  nameRequest,
  partQuery,
  probeCloseRequest,
  probeListRequest,
  probeStartRequest,
  readRequest,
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
  type ChangeAnswer,
  type ErrorAnswer,
  type SaveRequest,
  type State,
} from '../contract.ts';
import { connect, disconnect, entryOf, forgetConnection, NOT_DELETED, NOT_SAVED, openShellOf, shellOf, trust } from './connections.ts';
import { messageOf, ServiceError } from './errors.ts';
import { announceState } from './events.ts';
import { createFile, createFolder, listFolder, readRemoteFile, renameItem, saveRemoteFile } from './files.ts';
import { addFolder, listLocal, saveTerminalLog } from './local.ts';
import { closeProbe, listProbe, startProbe, trustFromProbe } from './probe.ts';
import { projectOf } from './project.ts';
import { canSaveSecrets, clearSecret, storeSecret } from './secrets.ts';
import { readHosts, readKey, readKeys } from './ssh-config.ts';
import { changeServers, findServer, isSameTarget, readServers } from './store.ts';
import { endOf, readShell, resizeShell, writeShell } from './terminal.ts';
import { cancelTransfer, checkUpload, dismissTransfer, forgetTransfer, readTransfer, requireNoDelete, requireNoTransfer, retryTransfer, startDelete, startDownload, startUpload, uploadPart } from './transfers.ts';

const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const token = process.env.OPENCHAMBER_SERVICE_TOKEN;
if (!port || !token) throw new Error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN must be set');

async function readState(directory: string | null): Promise<State> {
  const project = directory && (await projectOf(directory));
  const servers = readServers()
    .filter((server) => server.project === null || server.project === project)
    .map((server) => {
      const { connection, shell } = entryOf(server.id);
      return { ...server, connection, shell: shell && { id: shell.id, end: endOf(shell) } };
    });
  return { project, canSaveSecrets: canSaveSecrets(), servers, transfer: readTransfer() };
}

async function saveServer({ directory, secret, probe, ...fields }: SaveRequest): Promise<ChangeAnswer> {
  if (fields.auth === 'key' && !(await readKey(fields.keyPath))) {
    throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: 'No private key here. Check the path or choose a key.' });
  }
  const { id } = fields;
  const project = directory && (await projectOf(directory));
  const old = readServers().find((server) => server.id === id);
  const hasMoved = old !== undefined && (old.host !== fields.host || old.port !== fields.port);
  const isOther = old !== undefined && !isSameTarget(old, fields);
  const tested = trustFromProbe(probe, fields.host, fields.port);
  const name = fields.name || fields.host;
  let hasSecret = secret.kind === 'keep' && !isOther && old?.hasSecret === true;
  let warning: string | null = null;
  if (secret.kind === 'set') {
    hasSecret = await storeSecret(id, name, secret.value);
    if (!hasSecret) {
      warning = NOT_SAVED;
      // An older one may still be there.
      await clearSecret(id);
    }
  } else if (old?.hasSecret && !hasSecret && !(await clearSecret(id))) {
    warning = NOT_DELETED;
  }
  // The panel makes the id, so a save repeated after a lost answer does not add a second server.
  await changeServers((servers) => {
    const before = servers.find((server) => server.id === id);
    const saved = { ...fields, name, project, hasSecret, trust: tested ?? ((!hasMoved && before?.trust) || null) };
    return before ? servers.map((server) => (server === before ? saved : server)) : [...servers, saved];
  });
  // An open attempt or question is about the old values. A session stays, and so does the output of an ended one.
  if (isOther && !['connected', 'ended'].includes(entryOf(id).connection.status)) disconnect(id);
  announceState();
  return { warning };
}

async function removeServer(id: string): Promise<ChangeAnswer> {
  const server = findServer(id);
  forgetTransfer(id);
  forgetConnection(id);
  await changeServers((servers) => servers.filter((candidate) => candidate.id !== id));
  announceState();
  // Also without `hasSecret`, because an earlier save may have failed halfway.
  const isCleared = await clearSecret(id);
  return { warning: server.hasSecret && !isCleared ? NOT_DELETED : null };
}

// The host stops the service, and with it every session, when a text route takes 20 seconds. Slow work is
// started here and reported through the state.
const routes = new Map<string, (body: unknown, query: URLSearchParams) => unknown>([
  ['/state', (body) => readState(stateRequest.parse(body).directory)],
  ['/server/save', (body) => saveServer(saveRequest.parse(body))],
  ['/server/remove', (body) => removeServer(serverRequest.parse(body).id)],
  ['/probe/start', (body) => startProbe(probeStartRequest.parse(body))],
  ['/probe/list', (body) => listProbe(probeListRequest.parse(body))],
  ['/probe/close', (body) => {
    closeProbe(probeCloseRequest.parse(body).probe);
  }],
  ['/ssh/suggestions', async () => {
    const [hosts, keys] = await Promise.all([readHosts(), readKeys()]);
    return { hosts, keys };
  }],
  ['/ssh/key', async (body) => ({ key: await readKey(keyRequest.parse(body).path) })],
  ['/connect', (body) => {
    const { id, secret } = connectRequest.parse(body);
    return connect(id, secret);
  }],
  ['/trust', (body) => {
    const { id, fingerprint } = trustRequest.parse(body);
    return trust(id, fingerprint);
  }],
  ['/disconnect', (body) => disconnect(serverRequest.parse(body).id)],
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
