import { RiAddLine, RiErrorWarningLine, RiFolderLine, RiLoader4Line, RiMoreFill, RiServerLine } from '@remixicon/react';
import type { Server, State } from '../contract.ts';
import { below, longPressMenu, type MenuAt } from './ContextMenu.tsx';
import { Button, IconButton, Message } from './kit.tsx';
import type { Tab } from './ServerView.tsx';

export type OpenMenu = (server: Server, at: Omit<MenuAt, 'items'>) => void;

const addressOf = ({ user, host, port }: Server) => `${user}@${host}${port === 22 ? '' : `:${port}`}`;

/** What a row and the header say about a server. An idle server says nothing. */
export function statusOf({ connection }: Server): { text: string; tone: 'success' | 'error' | 'muted' } | null {
  switch (connection.status) {
    case 'idle':
      return null;
    case 'connecting':
      return { text: connection.isReconnecting ? 'Reconnecting…' : 'Connecting…', tone: 'muted' };
    case 'reconnecting':
      return { text: 'Reconnecting…', tone: 'muted' };
    case 'trust':
      return connection.trusted ? { text: 'Fingerprint changed', tone: 'error' } : { text: 'Waiting for you', tone: 'muted' };
    case 'secret':
      return { text: 'Waiting for you', tone: 'muted' };
    case 'connected':
      return { text: 'Connected', tone: 'success' };
    case 'failed':
      return { text: connection.title, tone: 'error' };
    case 'ended':
      return { text: 'Not connected', tone: 'muted' };
    default:
      return connection satisfies never;
  }
}

export function Servers(props: { state: State; onAdd: (isForProject: boolean) => void; onOpen: (server: Server, tab: Tab) => void; onMenu: OpenMenu }) {
  const { servers, project } = props.state;
  if (servers.length === 0) {
    return (
      <Message testId="servers-empty" icon={<RiServerLine />} title="No servers yet" body="Add a server to open a terminal on it.">
        <Button testId="servers-add-button" label="Add server" onClick={() => props.onAdd(project !== null)} />
      </Message>
    );
  }
  const group = (title: string, isForProject: boolean) => {
    const list = servers.filter((server) => (server.project !== null) === isForProject);
    const testId = isForProject ? 'servers-project' : 'servers-all';
    return (
      <section data-testid={`${testId}-group`} aria-label={title}>
        <div className="group-heading">
          <h2>{title}</h2>
          <IconButton testId={`${testId}-add-button`} label={`Add server to ${title}`} onClick={() => props.onAdd(isForProject)}>
            <RiAddLine />
          </IconButton>
        </div>
        {list.length === 0 ? <p className="group-empty muted">No servers here yet</p> : null}
        {list.map((server) => (
          <ServerRow key={server.id} server={server} onOpen={(tab) => props.onOpen(server, tab)} onMenu={props.onMenu} />
        ))}
      </section>
    );
  };
  return (
    <div className="servers" data-testid="servers">
      {project !== null ? group('This project', true) : null}
      {group('All projects', false)}
    </div>
  );
}

function ServerRow({ server, onOpen, onMenu }: { server: Server; onOpen: (tab: Tab) => void; onMenu: OpenMenu }) {
  const status = statusOf(server);
  const isWaiting = server.connection.status === 'connecting' || server.connection.status === 'reconnecting';
  const Icon = isWaiting ? RiLoader4Line : status?.tone === 'error' ? RiErrorWarningLine : RiServerLine;
  return (
    <div
      className="server-row"
      onContextMenu={(event) => {
        event.preventDefault();
        const origin = event.currentTarget.querySelector('button') ?? event.currentTarget;
        // The menu key gives no position of its own.
        onMenu(server, event.clientX || event.clientY ? { x: event.clientX, y: event.clientY, origin } : below(origin));
      }}
    >
      <button
        type="button"
        className="server-open"
        data-testid={`servers-row-${server.id}`}
        onClick={() => onOpen('terminal')}
        title={`${server.name}\n${addressOf(server)}`}
        {...longPressMenu((x, y, origin) => onMenu(server, { x, y, origin }))}
      >
        <Icon className={isWaiting ? 'spinning' : status?.tone} />
        <span className="server-text">
          <span className="server-name">{server.name}</span>
          <span className="server-address muted">{addressOf(server)}</span>
        </span>
        {status ? <span className={`status ${status.tone}`}>{status.text}</span> : null}
      </button>
      <IconButton testId={`servers-row-files-button-${server.id}`} label="Open files" onClick={() => onOpen('files')}>
        <RiFolderLine />
      </IconButton>
      <IconButton testId={`servers-row-menu-button-${server.id}`} label="More actions" onClick={(event) => onMenu(server, below(event.currentTarget))}>
        <RiMoreFill />
      </IconButton>
    </div>
  );
}
