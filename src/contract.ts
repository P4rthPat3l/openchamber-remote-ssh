import { z } from 'zod';

const id = z.string().regex(/^[\w-]{1,64}$/);
const line = z.string().trim().max(1000).regex(/^\P{Cc}*$/u, 'Remove the line breaks and control characters.');
const size = { cols: z.number().int().min(1).max(1000), rows: z.number().int().min(1).max(1000) };
const remotePath = z.string().min(1).max(4096).startsWith('/');
const bookmarkKinds = ['folder', 'file'] as const;
const bookmarkSchema = z.object({ path: remotePath, kind: z.enum(bookmarkKinds) });
export type Bookmark = z.infer<typeof bookmarkSchema>;

const serverFields = {
  id,
  name: line,
  host: line.min(1, 'Enter a host name or IP address.').regex(/^[^\s@/-][^\s@/]*$/, 'Enter only the host name or IP address.'),
  port: z.number({ error: 'Enter a port from 1 to 65535.' }).int('Enter a port from 1 to 65535.').min(1, 'Enter a port from 1 to 65535.').max(65535, 'Enter a port from 1 to 65535.'),
  user: line.min(1, 'Enter a user name.'),
  auth: z.enum(['key', 'password', 'agent']),
  /** Empty for a password or SSH agent. */
  keyPath: line,
  /** Where Terminal and Files open. Empty is the home folder. */
  folder: line,
  /** The saved server this one connects through, or null. */
  jumpId: id.nullable().default(null),
};

export const stateRequest = z.object({ directory: z.string().nullable() });
export const saveRequest = z
  .object({
    ...serverFields,
    directory: z.string().nullable(),
    /** The temporary connection of the form that saved it, if any. */
    probe: id.nullable().default(null),
    secret: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('keep') }),
      z.object({ kind: z.literal('forget') }),
      z.object({ kind: z.literal('set'), value: z.string().min(1, 'Type it here, or untick Save.') }),
    ]),
  })
  // Checked together with the other fields, so all mistakes show at once.
  .refine(({ auth, keyPath }) => auth !== 'key' || keyPath, { path: ['keyPath'], message: 'Choose a key or type its path.', when: () => true })
  .refine(({ auth, secret }) => auth !== 'agent' || secret.kind !== 'set', { path: ['secret'], message: 'SSH agent sign-in does not use a password.' })
  .refine(({ auth, keyPath }) => auth !== 'agent' || keyPath === '', { path: ['keyPath'], message: 'SSH agent sign-in does not use a key file.' });
export const probeStartRequest = z
  .object({
    id,
    probe: id,
    host: serverFields.host,
    port: serverFields.port,
    user: serverFields.user,
    auth: serverFields.auth,
    keyPath: serverFields.keyPath,
    secret: z.discriminatedUnion('kind', [z.object({ kind: z.literal('none') }), z.object({ kind: z.literal('saved') }), z.object({ kind: z.literal('typed'), value: z.string().min(1) })]),
    acceptFingerprint: z.string().min(1).nullable().default(null),
    jumpId: id.nullable().default(null),
    jumpSecret: z.discriminatedUnion('kind', [z.object({ kind: z.literal('none') }), z.object({ kind: z.literal('typed'), value: z.string().min(1), identity: z.string().min(1) })]).default({ kind: 'none' }),
  })
  .refine(({ auth, keyPath }) => auth !== 'key' || keyPath, { path: ['keyPath'], message: 'Choose a key or type its path.', when: () => true });
export const probeListRequest = z.object({ probe: id, path: z.string() });
export const probeCloseRequest = z.object({ probe: id, keepTrust: z.boolean().default(false) });
export const serverRequest = z.object({ id });
export const connectRequest = z.object({ id, secret: z.object({ value: z.string(), isSaved: z.boolean() }).nullable(), challenge: id.nullable().default(null) });
export const filesRequest = z.object({ id, path: z.string() });
const fileName = z.string().refine((name) => !['', '.', '..'].includes(name) && !/[/\0]/.test(name), 'A name cannot be empty, . or .., or hold /.');
/** One item of one folder, so that nothing else can be meant, such as the folder itself or one above it. */
const item = { id, folder: z.string().startsWith('/'), name: fileName };
export const renameRequest = z.object({ ...item, newName: fileName });
/** Creates a folder or an empty file inside a listed folder. */
export const nameRequest = z.object(item);
/** `kind` is what the user confirmed. A link is a `link`, whatever it points to. */
export const deleteRequest = z.object({ ...item, kind: z.enum(['file', 'folder', 'link', 'other']) });
export const uploadCheckRequest = z.object({ id, folder: z.string().min(1), names: z.array(fileName) });
export const uploadRequest = z.object({
  id,
  folder: z.string().min(1),
  files: z.array(z.object({ name: fileName, size: z.number().int().min(0) })).min(1),
  /** The files the user agreed to replace, as they were when asked. */
  replace: z.array(z.object({ name: z.string(), version: z.string() })),
});
/** Stands in the URL, because the body is the part itself. */
export const partQuery = z.object({ transfer: id, file: z.coerce.number().int().min(0), offset: z.coerce.number().int().min(0) });
/** The body of `/files/save` is the UTF-8 text with Unix line breaks. */
export const fileSaveQuery = z.object({
  id,
  path: z.string().startsWith('/'),
  version: z.string().regex(/^[0-9a-f]{64}$/),
  lineEnding: z.enum(['lf', 'crlf', 'none']),
  bom: z.enum(['0', '1']),
  overwrite: z.enum(['0', '1']).default('0'),
});
export const terminalLogQuery = z.object({ server: z.string().max(1000) });
export const localRequest = z.object({ folder: z.string().nullable() });
export const localFolderRequest = z.object({ folder: z.string().startsWith('/'), name: fileName });
export const localFilesRequest = z.object({ path: line.nullable() });
export const downloadRequest = z.object({ id, path: z.string(), folder: z.string().startsWith('/'), isReplacing: z.boolean() });
export const transferRequest = z.object({ id });
export const keyRequest = z.object({ path: line });
export const trustRequest = z.object({ id, fingerprint: z.string() });
export const bookmarkRequest = z.object({ id, path: remotePath, kind: z.enum(bookmarkKinds), isOn: z.boolean() });
export const recentRequest = z.object({ id, path: remotePath });
export const overviewRequest = z.object({ id });
export const reconnectHoldRequest = z.object({ id, isHeld: z.boolean() });
export const readRequest = z.object({ id, shell: id, after: z.number().int().min(0) });
export const inputRequest = z.object({ id, shell: id, viewer: id, ...size, data: z.string() });
export const sizeRequest = z.object({ id, shell: id, viewer: id, ...size, isFocused: z.boolean() });

/** `directory` is the open folder for This project, and null for All projects. */
export type SaveRequest = z.infer<typeof saveRequest>;
/** A password or passphrase typed for one attempt. `isSaved` keeps it once the server took it. */
export type TypedSecret = NonNullable<z.infer<typeof connectRequest>['secret']>;
export type ProbeSecret = z.infer<typeof probeStartRequest>['secret'];
export type ProbeStartRequest = z.infer<typeof probeStartRequest>;
export type ProbeListRequest = z.infer<typeof probeListRequest>;
export type ProbeAnswer =
  | { status: 'connected' }
  | { status: 'trust'; fingerprint: string; trusted: { fingerprint: string; at: number } | null }
  | { status: 'jump-secret'; kind: 'password' | 'passphrase'; isWrong: boolean; identity: string }
  | { status: 'failed'; title: string; message: string };
export type FilesRequest = z.infer<typeof filesRequest>;
export type RenameRequest = z.infer<typeof renameRequest>;
export type NameRequest = z.infer<typeof nameRequest>;
export type DeleteRequest = z.infer<typeof deleteRequest>;
export type UploadCheckRequest = z.infer<typeof uploadCheckRequest>;
export type UploadRequest = z.infer<typeof uploadRequest>;
export type PartQuery = z.infer<typeof partQuery>;
export type FileSaveQuery = z.infer<typeof fileSaveQuery>;
export type FileSaveAnswer = { version: string; size: number };
export type DownloadRequest = z.infer<typeof downloadRequest>;
export type LocalFolderRequest = z.infer<typeof localFolderRequest>;
export type ReadRequest = z.infer<typeof readRequest>;
export type InputRequest = z.infer<typeof inputRequest>;
export type SizeRequest = z.infer<typeof sizeRequest>;

/** `servers.json`. A null project is All projects. */
export const storeSchema = z.object({
  version: z.literal(1),
  /** The local folder of the last download. Missing in files saved before there were downloads. */
  lastFolder: z.string().nullable().default(null),
  servers: z.array(
    z.object({
      ...serverFields,
      // Version 0.1.0 had neither.
      auth: serverFields.auth.default('key'),
      hasSecret: z.boolean().default(false),
      secretRevision: z.number().int().min(0).default(0),
      project: z.string().nullable(),
      trust: z.object({ type: z.string(), fingerprint: z.string(), at: z.number() }).nullable(),
      bookmarks: z.array(bookmarkSchema).max(100).default([]),
      recents: z.array(remotePath).max(8).default([]),
    }),
  ),
});

export type StoredServer = z.infer<typeof storeSchema>['servers'][number];

export type JumpInfo = {
  id: string;
  name: string;
  host: string;
  port: number;
  user: string;
  auth: StoredServer['auth'];
  keyPath: string;
  hasSecret: boolean;
  trust: StoredServer['trust'];
  jumpId: string | null;
};

export const jumpInfoOf = (server: StoredServer): JumpInfo => ({
  id: server.id,
  name: server.name,
  host: server.host,
  port: server.port,
  user: server.user,
  auth: server.auth,
  keyPath: server.keyPath,
  hasSecret: server.hasSecret,
  trust: server.trust,
  jumpId: server.jumpId,
});

/** The jump configuration a typed or saved jump secret belongs to. */
export const jumpIdentityOf = (jump: Pick<JumpInfo, 'id' | 'host' | 'port' | 'user' | 'auth' | 'keyPath' | 'trust'>): string =>
  JSON.stringify([jump.id, jump.host, jump.port, jump.user, jump.auth, jump.keyPath, jump.trust?.fingerprint ?? null]);

const panelTabs = ['terminal', 'files', 'overview'] as const;
export type PanelTab = (typeof panelTabs)[number];
export const savedSessionSchema = z.object({
  serverId: id,
  tab: z.enum(panelTabs),
  folder: z.string().max(4096),
  wantsConnection: z.boolean(),
});
export type SavedSession = z.infer<typeof savedSessionSchema>;

export type Connection =
  | { status: 'idle' }
  | { status: 'connecting'; isReconnecting?: boolean }
  | { status: 'reconnecting'; at: number; attempt: number }
  | { status: 'trust'; fingerprint: string; trusted: { fingerprint: string; at: number } | null }
  /** Waits for a password or passphrase that is not saved, or was wrong. `jump` marks the jump host's question. */
  | { status: 'secret'; isWrong: boolean; challenge: string; jump?: JumpInfo }
  | { status: 'connected' }
  | { status: 'failed'; title: string; message: string }
  | { status: 'ended'; reason: 'lost' | 'exit'; at: number };

export type Server = StoredServer & {
  connection: Connection;
  /** `end` is the position after the last character of its output. */
  shell: { id: string; end: number } | null;
  /** The jump server this one uses, when it still exists. */
  jump: JumpInfo | null;
};

export type State = { project: string | null; canSaveSecrets: boolean; servers: Server[]; transfer: Transfer | null };

/** The one upload, download or delete, while it runs and until it is dismissed. */
export type Transfer = {
  id: string;
  kind: 'upload' | 'download' | 'delete';
  serverId: string;
  serverName: string;
  /** The file that is being moved, or that failed. For a delete, what the user chose. */
  name: string;
  /** Bytes of all files. An upload counts what reached the server. A delete counts items, and has no total. */
  done: number;
  total: number;
  index: number;
  count: number;
  status: 'running' | 'done' | 'failed';
  /** Why it failed. */
  message: string;
  /** Where the files go: a folder on the server, or one on this computer as shown to the user. For a delete, where they were. */
  folder: string;
  canRetry: boolean;
};
/** `taken` are the files the folder already has. */
export type UploadCheckAnswer = { taken: UploadRequest['replace'] };
export type TransferAnswer = { transfer: string };
/** `folders` are the names of the folders in `folder`. */
export type LocalAnswer = { folder: string; folders: string[]; downloads: string; home: string };
export type LocalFileEntry = { name: string; kind: 'folder' | 'file' };
/** `folder` holds `entries`, `selected` is the file the requested path named, and `more` counts entries left out. */
export type LocalFilesAnswer = { folder: string; entries: LocalFileEntry[]; more: number; selected: string | null; home: string; sshFolder: string | null };

/** A warning says that a password could not be saved or deleted. The rest was done. */
export type ChangeAnswer = { warning: string | null };

/** A host of `~/.ssh/config`. One behind a jump host or proxy is not supported. */
export type KnownHost = { name: string; host: string; port: number; user: string; keyPath: string | null; isSupported: boolean };
export type KnownKey = { path: string; isEncrypted: boolean };
export type SuggestionsAnswer = { hosts: KnownHost[]; keys: KnownKey[] };
export type KeyAnswer = { key: KnownKey | null };

export type FileEntry = { name: string; kind: 'folder' | 'file' | 'other'; isLink: boolean; size: number; modifiedAt: number };
/** `path` is absolute. `more` counts the entries left out of a long folder. */
export type ListAnswer = { path: string; entries: FileEntry[]; more: number };
export type OverviewDisk = { mount: string; filesystem: string; used: number; total: number };
export type OverviewUser = { name: string; terminal: string };
export type ServerOverview = {
  os: string | null;
  uptimeSeconds: number | null;
  loadAverage: [number, number, number] | null;
  /** Online CPUs from `/proc/stat`, for comparing with the load average. */
  cpuCount: number | null;
  memory: { used: number; total: number } | null;
  disks: OverviewDisk[];
  /** Null when the server could not report its TCP tables. */
  listeningPorts: number[] | null;
  /** Null when the server could not run `who`. */
  users: OverviewUser[] | null;
  collectedAt: number;
};
export type LineEnding = 'lf' | 'crlf' | 'cr' | 'mixed' | 'none';
export type FileAnswer = { path: string; size: number } & (
  | { kind: 'text'; text: string; version: string; lineEnding: LineEnding; hasBom: boolean }
  | { kind: 'large' | 'binary' }
);

/** `seen` is how far any window had read before. */
export type ReadAnswer = { from: number; data: string; seen: number };

/** What the service announces under the topic `changed`: the new `end` of each shell by server id. */
export type ChangedEvent = { terminals: Record<string, number>; isStateChanged: boolean };
export type TerminalLogAnswer = { folder: string; name: string };

export type ErrorCode = 'BAD_FIELD' | 'BAD_REQUEST' | 'BAD_STORE' | 'BUSY' | 'CONFLICT' | 'EXISTS' | 'NOT_FOUND' | 'DENIED' | 'TIMEOUT' | 'STALE' | 'FAILED';
export type ErrorAnswer = { error: { code: ErrorCode; message: string; fields?: Record<string, string> } };
