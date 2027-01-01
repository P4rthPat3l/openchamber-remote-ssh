import type { HostThemeTokens } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';
import { RiErrorWarningLine } from '@remixicon/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { jumpInfoOf, savedSessionSchema, type ChangeAnswer, type ChangedEvent, type SavedSession, type Server, type State, type Transfer, type TypedSecret } from '../contract.ts';
import { ContextMenu, type MenuAt } from './ContextMenu.tsx';
import { Dialog } from './Dialog.tsx';
import { Button, Message, Spinner } from './kit.tsx';
import { ServerForm } from './ServerForm.tsx';
import { Servers, type OpenMenu } from './Servers.tsx';
import { ServerView, type Tab } from './ServerView.tsx';
import { copy, messageOf, post, type Host } from './service.ts';
import { sshCommand } from './ssh-command.ts';
import { TransferBar } from './TransferBar.tsx';

type View = { name: 'list' } | { name: 'form'; isForProject: boolean; serverId?: string } | { name: 'server'; id: string; tab: Tab };
export type Run = (path: string, body: { id: string; fingerprint?: string; secret?: TypedSecret | null; challenge?: string | null }) => Promise<boolean>;

// Events announce every change. This covers one that was lost.
const REFRESH = 10_000;
const SESSION_KEY = 'session';

export function App({ host }: { host: Host }) {
  const [theme, setTheme] = useState<HostThemeTokens>();
  const [directory, setDirectory] = useState<string | null>();
  const { state, failure, refresh } = useServers(host, directory);
  const [view, setView] = useState<View>();
  const [session, setSession] = useState<SavedSession | null>();
  const [menu, setMenu] = useState<MenuAt>();
  const [closeMenu] = useState(() => () => setMenu(undefined));
  const [removing, setRemoving] = useState<Server>();
  const [disconnecting, setDisconnecting] = useState<Server>();
  const [dirtyFile, setDirtyFile] = useState<string | null>(null);
  const [guarding, setGuarding] = useState<{ body: string; label: string; action: () => void }>();
  // An open menu keeps the functions it was made with, and a job may start after it opened.
  const latestTransfer = useRef<Transfer | null>(null);
  const hasRestored = useRef(false);
  const sessionReadFailed = useRef(false);
  const previousConnection = useRef<{ serverId: string; key: string } | null>(null);

  // A file dropped beside the list would otherwise load in place of the panel.
  useEffect(() => {
    const refuse = (event: DragEvent) => {
      if (event.defaultPrevented || !event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', refuse);
    window.addEventListener('drop', refuse);
    return () => {
      window.removeEventListener('dragover', refuse);
      window.removeEventListener('drop', refuse);
    };
  }, []);

  useEffect(
    () =>
      host.onReady((context) => {
        applyHostReady(context, document.documentElement);
        setTheme(context.theme.tokens);
        setDirectory(context.directory);
      }),
    [host],
  );
  useEffect(() => host.onDirectory(setDirectory), [host]);

  useEffect(() => {
    let isLive = true;
    let reading: ReturnType<Host['storage']['get']>;
    try {
      reading = host.storage.get(SESSION_KEY);
    } catch {
      sessionReadFailed.current = true;
      setSession(null);
      return;
    }
    reading.then(
      (value) => {
        if (!isLive) return;
        const parsed = savedSessionSchema.safeParse(value);
        setSession(parsed.success ? parsed.data : null);
      },
      () => {
        if (!isLive) return;
        sessionReadFailed.current = true;
        setSession(null);
      },
    );
    return () => {
      isLive = false;
    };
  }, [host]);

  useEffect(() => {
    if (session === undefined) return;
    if (session === null) {
      if (sessionReadFailed.current) return;
      void host.storage.delete(SESSION_KEY).catch(() => {});
    } else {
      sessionReadFailed.current = false;
      void host.storage.set(SESSION_KEY, session).catch(() => {});
    }
  }, [host, session]);

  const connected = state?.servers.filter(({ connection }) => connection.status === 'connected') ?? [];
  const shown: View = view ?? { name: 'list' };

  // Restore the open server, tab and folder after a reload or OpenChamber restart.
  useEffect(() => {
    if (!state || view || session === undefined || hasRestored.current) return;
    hasRestored.current = true;
    const savedServer = session ? state.servers.find(({ id }) => id === session.serverId) : undefined;
    if (session && savedServer) {
      setView({ name: 'server', id: savedServer.id, tab: session.tab });
      if (session.wantsConnection && (savedServer.connection.status === 'idle' || (savedServer.connection.status === 'ended' && savedServer.connection.reason === 'lost'))) {
        void post(host, '/connect', { id: savedServer.id, secret: null }).catch(() => {}).finally(refresh);
      }
      return;
    }
    if (!session && connected.length === 1 && connected[0]) {
      setView({ name: 'server', id: connected[0].id, tab: 'terminal' });
      setSession({ serverId: connected[0].id, tab: 'terminal', folder: '', wantsConnection: true });
      return;
    }
    if (session) setSession(null);
    setView({ name: 'list' });
  }, [state, session, view, host, refresh]);

  // Keep the session's connection wish in step with connection changes the user makes.
  useEffect(() => {
    if (!state || !session) return;
    const server = state.servers.find(({ id }) => id === session.serverId);
    if (!server) return;
    const { connection } = server;
    const key = connection.status === 'ended' ? `ended:${connection.reason}` : connection.status;
    const previous = previousConnection.current;
    previousConnection.current = { serverId: session.serverId, key };
    if (!previous || previous.serverId !== session.serverId || previous.key === key) return;
    let wantsConnection = session.wantsConnection;
    if (key === 'idle' || key === 'failed' || key === 'ended:exit') wantsConnection = false;
    else if (key === 'connected' || key === 'connecting' || key === 'reconnecting' || key === 'trust' || key === 'secret' || key === 'ended:lost') wantsConnection = true;
    if (wantsConnection !== session.wantsConnection) setSession({ ...session, wantsConnection });
  }, [state, session]);

  const run: Run = async (path, body) => {
    let isDone = false;
    try {
      const { warning } = await post<Partial<ChangeAnswer>>(host, path, body);
      if (warning) await host.toast({ kind: 'error', message: warning });
      isDone = true;
    } catch (error) {
      await host.toast({ kind: 'error', message: messageOf(error) });
    }
    refresh();
    return isDone;
  };

  if (!theme || (!state && !failure) || session === undefined) {
    return (
      <div className="app loading" data-testid="app-loading">
        <Spinner />
      </div>
    );
  }
  if (!state) {
    return (
      <div className="app">
        <Message testId="app-error" icon={<RiErrorWarningLine className="error" />} title="Remote SSH is not available" body={failure ?? ''}>
          <Button testId="app-error-retry-button" label="Try again" onClick={refresh} />
        </Message>
      </div>
    );
  }
  const openServer = shown.name === 'server' ? state.servers.find(({ id }) => id === shown.id) : undefined;
  const editingServer = shown.name === 'form' && shown.serverId ? state.servers.find(({ id }) => id === shown.serverId) : undefined;
  const connect = (id: string, secret: TypedSecret | null = null, tab: Tab = 'terminal') => {
    setView({ name: 'server', id, tab });
    setSession((previous) => ({ serverId: id, tab, folder: previous?.serverId === id ? previous.folder : '', wantsConnection: true }));
    void run('/connect', { id, secret });
  };
  const open = ({ id, connection }: Server, tab: Tab) => {
    // Connecting clears the terminal, and an ended one may still be read.
    if (connection.status === 'ended') {
      setView({ name: 'server', id, tab });
      setSession((previous) => ({ serverId: id, tab, folder: previous?.serverId === id ? previous.folder : '', wantsConnection: connection.reason === 'lost' }));
    } else connect(id, null, tab);
  };
  const { transfer } = state;
  latestTransfer.current = transfer;
  /** The job that disconnecting this server would stop. */
  const stoppedBy = (server: Server): Transfer | null => {
    const job = latestTransfer.current;
    return job?.status === 'running' && job.serverId === server.id ? job : null;
  };
  const disconnect = (server: Server) => {
    setSession((previous) => (previous && previous.serverId === server.id ? { ...previous, wantsConnection: false } : previous));
    void run('/disconnect', { id: server.id });
  };
  const backToList = () => {
    setView({ name: 'list' });
    setSession(null);
  };
  const edit = (server: Server) => setView({ name: 'form', isForProject: server.project !== null, serverId: server.id });
  const unsavedFor = (server: Server) => (openServer?.id === server.id ? dirtyFile : null);
  const openMenu: OpenMenu = (server, at) => {
    const dirty = unsavedFor(server);
    return setMenu({
      ...at,
      items: [
        {
          id: 'edit',
          label: 'Edit server',
          onPick: () =>
            dirty
              ? setGuarding({
                  body: `Editing ${server.name} closes its open files. Your unsaved changes to ${dirty} will be lost.`,
                  label: 'Discard and edit',
                  action: () => edit(server),
                })
              : edit(server),
        },
        {
          id: 'copy',
          label: 'Copy SSH command',
          onPick: () => {
            const result = sshCommand(server);
            if ('error' in result) void host.toast({ kind: 'error', message: result.error });
            else void copy(host, result.command);
          },
        },
        ...(['connecting', 'reconnecting', 'connected'].includes(server.connection.status)
          ? [{ id: 'disconnect', label: 'Disconnect', onPick: () => (stoppedBy(server) || dirty ? setDisconnecting(server) : disconnect(server)) }]
          : []),
        { id: 'remove', label: 'Remove server', isDestructive: true, onPick: () => setRemoving(server) },
      ],
    });
  };
  const stopping = disconnecting && stoppedBy(disconnecting);
  const unsavedDisconnecting = disconnecting && unsavedFor(disconnecting);
  // The job ended while the question was open, so there is nothing left to ask.
  if (disconnecting && !stopping && !unsavedDisconnecting) setDisconnecting(undefined);
  const disconnectingText =
    disconnecting && (stopping || unsavedDisconnecting)
      ? `${stopping ? (stopping.kind === 'delete' ? `Disconnecting from ${disconnecting.name} stops deleting ${stopping.name}. What is deleted already stays deleted.` : `Disconnecting from ${disconnecting.name} stops ${stopping.name}.`) : `Disconnecting from ${disconnecting.name} closes the connection.`}${unsavedDisconnecting ? ` Your unsaved changes to ${unsavedDisconnecting} will be lost.` : ''}`
      : '';
  return (
    <div className="app">
      {shown.name === 'form' ? (
        <ServerForm
          host={host}
          server={editingServer}
          jumpOptions={state.servers.map(jumpInfoOf)}
          directory={state.project === null ? null : (directory ?? null)}
          isForProject={shown.isForProject}
          canSaveSecrets={state.canSaveSecrets}
          onClose={backToList}
          onSaved={refresh}
          onConnect={connect}
        />
      ) : openServer ? (
        <ServerView
          key={openServer.id}
          host={host}
          server={openServer}
          canSaveSecrets={state.canSaveSecrets}
          theme={theme}
          run={run}
          transfer={transfer}
          directory={directory ?? null}
          tab={shown.name === 'server' ? shown.tab : 'terminal'}
          onTab={(tab) => {
            setView({ name: 'server', id: openServer.id, tab });
            setSession((previous) => (previous && previous.serverId === openServer.id ? { ...previous, tab } : previous));
          }}
          onBack={backToList}
          onEdit={() => edit(openServer)}
          onMenu={openMenu}
          initialFolder={session?.serverId === openServer.id ? session.folder : undefined}
          onFolder={(path) => setSession((previous) => (previous && previous.serverId === openServer.id ? { ...previous, folder: path } : previous))}
          dirtyFile={dirtyFile}
          onDirtyChange={setDirtyFile}
        />
      ) : (
        <Servers state={state} onAdd={(isForProject) => setView({ name: 'form', isForProject })} onOpen={open} onMenu={openMenu} />
      )}
      {transfer ? <TransferBar transfer={transfer} onAction={(action) => void run(`/transfer/${action}`, { id: transfer.id })} /> : null}
      {menu ? <ContextMenu testId="server-menu" at={menu} onClose={closeMenu} /> : null}
      {disconnecting && (stopping || unsavedDisconnecting) ? (
        <Dialog
          testId="server-disconnect"
          title={stopping ? (stopping.kind === 'delete' ? 'Stop deleting?' : `Stop the ${stopping.kind}?`) : 'Discard unsaved changes?'}
          body={disconnectingText}
          confirmLabel="Disconnect"
          isDestructive
          onCancel={() => setDisconnecting(undefined)}
          onConfirm={() => {
            setDisconnecting(undefined);
            setDirtyFile(null);
            disconnect(disconnecting);
          }}
        />
      ) : null}
      {guarding ? (
        <Dialog
          testId="server-guard-unsaved"
          title="Discard unsaved changes?"
          body={guarding.body}
          confirmLabel={guarding.label}
          isDestructive
          onCancel={() => setGuarding(undefined)}
          onConfirm={() => {
            const action = guarding.action;
            setGuarding(undefined);
            setDirtyFile(null);
            action();
          }}
        />
      ) : null}
      {removing ? (
        <Dialog
          testId="server-remove"
          title={`Remove ${removing.name}?`}
          body={`The connection closes, and its address and any saved password are deleted from this computer. Your key file and the server itself are not touched.${stoppingText(stoppedBy(removing))}${unsavedFor(removing) ? ` Your unsaved changes to ${unsavedFor(removing)} will be lost.` : ''}`}
          confirmLabel="Remove"
          isDestructive
          onCancel={() => setRemoving(undefined)}
          onConfirm={() => {
            const server = removing;
            setRemoving(undefined);
            void run('/server/remove', { id: server.id }).then((isRemoved) => {
              if (!isRemoved) return;
              setDirtyFile(null);
              setSession((previous) => (previous?.serverId === server.id ? null : previous));
              setView({ name: 'list' });
            });
          }}
        />
      ) : null}
    </div>
  );
}

/** What a question about removing a server adds when a job of it runs. */
function stoppingText(job: Transfer | null): string {
  if (!job) return '';
  return job.kind === 'delete' ? ` Deleting ${job.name} stops.` : ` The ${job.kind} of ${job.name} stops.`;
}

function useServers(host: Host, directory: string | null | undefined) {
  const [state, setState] = useState<State>();
  const [failure, setFailure] = useState<string>();
  const latest = useRef(0);
  const applied = useRef(0);

  const refresh = useCallback(() => {
    if (directory === undefined) return;
    const request = ++latest.current;
    post<State>(host, '/state', { directory }).then(
      (answer) => {
        // Progress asks often. Only an answer older than the one shown is dropped, or a slow link would show none.
        if (request < applied.current) return;
        applied.current = request;
        setState(answer);
        setFailure(undefined);
      },
      // What is shown stays. Only a panel with nothing to show reports it.
      (error) => request === latest.current && setFailure(messageOf(error)),
    );
  }, [host, directory]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH);
    const stop = host.onServiceEvent(({ topic, data }) => {
      // The service ships with this panel, so its events are not validated.
      if (topic === 'warning') void host.toast({ kind: 'error', message: String(data) });
      if (topic === 'changed' && (data as unknown as ChangedEvent).isStateChanged) refresh();
    });
    return () => {
      clearInterval(timer);
      stop();
    };
  }, [host, refresh]);

  return { state, failure, refresh };
}
