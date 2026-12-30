import type { HostThemeTokens } from '@openchamber/sdk';
import { RiArrowLeftLine, RiErrorWarningLine, RiLoader4Line, RiMoreFill, RiShutDownLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { JumpInfo, Server, Transfer, TypedSecret } from '../contract.ts';
import type { Run } from './App.tsx';
import { below } from './ContextMenu.tsx';
import { Dialog } from './Dialog.tsx';
import { SecretField } from './Field.tsx';
import { FilesView } from './FilesView.tsx';
import { Button, Fingerprint, IconButton, Message } from './kit.tsx';
import { statusOf, type OpenMenu } from './Servers.tsx';
import type { Host } from './service.ts';
import { TerminalView } from './TerminalView.tsx';

export type Tab = 'terminal' | 'files';
const TABS = [
  { tab: 'terminal', label: 'Terminal' },
  { tab: 'files', label: 'Files' },
] as const;

export function ServerView(props: {
  host: Host;
  server: Server;
  canSaveSecrets: boolean;
  theme: HostThemeTokens;
  run: Run;
  transfer: Transfer | null;
  directory: string | null;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onBack: () => void;
  onEdit: () => void;
  onMenu: OpenMenu;
  /** The open file's name when it has changes not yet on the server. */
  dirtyFile: string | null;
  onDirtyChange: (name: string | null) => void;
}) {
  const { server, run, tab } = props;
  const { connection, shell, id } = server;
  const [isTargetSecretSaved, setIsTargetSecretSaved] = useState(server.hasSecret);
  const lastSecretRole = useRef<'jump' | 'target' | null>(null);
  const secretRole = connection.status === 'secret' ? (connection.jump ? 'jump' : 'target') : null;
  useEffect(() => {
    if (secretRole) {
      if (lastSecretRole.current !== secretRole) {
        if (secretRole === 'target') setIsTargetSecretSaved(server.hasSecret);
        lastSecretRole.current = secretRole;
      }
    } else if (connection.status !== 'connecting') {
      lastSecretRole.current = null;
    }
  }, [secretRole, connection.status, server.hasSecret]);
  const [isAskingToLeave, setIsAskingToLeave] = useState(false);
  const [isAskingToReconnect, setIsAskingToReconnect] = useState(false);
  const status = statusOf(server) ?? { text: 'Not connected', tone: 'muted' };
  const tabs = useRef<HTMLDivElement>(null);
  // Files stays once opened, and a new session reads the folder that was shown last.
  const hasFiles = useRef(false);
  hasFiles.current ||= tab === 'files';
  const folder = useRef(server.folder || '~');
  return (
    <div className="server-view" data-testid="server">
      <header className="header">
        <IconButton testId="server-back-button" label="Back to servers" onClick={() => (props.dirtyFile ? setIsAskingToLeave(true) : props.onBack())}>
          <RiArrowLeftLine />
        </IconButton>
        <h1 title={server.name}>{server.name}</h1>
        <span className={`status ${status.tone}`} data-testid="server-status">
          {status.text}
        </span>
        <IconButton testId="server-menu-button" label="Server menu" onClick={(event) => props.onMenu(server, below(event.currentTarget))}>
          <RiMoreFill />
        </IconButton>
      </header>
      {connection.status === 'ended' ? (
        <div className="notice" role="status" data-testid="server-ended">
          <span>
            {connection.reason === 'exit' ? 'Session ended' : 'Connection lost'} at {new Date(connection.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <Button
            testId="server-reconnect-button"
            label={connection.reason === 'exit' ? 'Connect' : 'Reconnect'}
            onClick={() => (props.dirtyFile ? setIsAskingToReconnect(true) : void run('/connect', { id, secret: null }))}
          />
        </div>
      ) : null}
      {shell ? (
        <>
          <div
            className="switch tabs"
            role="tablist"
            ref={tabs}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault();
              [...event.currentTarget.querySelectorAll('button')].find((button) => button !== event.target)?.focus();
            }}
          >
            {TABS.map((option) => (
              <button
                key={option.tab}
                type="button"
                role="tab"
                data-testid={`server-tabs-${option.tab}`}
                aria-selected={tab === option.tab}
                tabIndex={tab === option.tab ? 0 : -1}
                onClick={() => props.onTab(option.tab)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="layers">
            <div className="layer" role="tabpanel" aria-label="Terminal" data-hidden={tab !== 'terminal'}>
              <TerminalView
                key={shell.id}
                host={props.host}
                serverId={id}
                serverName={server.name}
                shell={shell}
                theme={props.theme}
                isShown={tab === 'terminal'}
                isConnected={connection.status === 'connected'}
                onLeave={() => tabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()}
              />
            </div>
            {hasFiles.current ? (
              <div className="layer" role="tabpanel" aria-label="Files" data-hidden={tab !== 'files'}>
                <FilesView
                  key={shell.id}
                  host={props.host}
                  serverId={id}
                  serverName={server.name}
                  isConnected={connection.status === 'connected'}
                  transfer={props.transfer}
                  directory={props.directory}
                  folder={folder.current}
                  onFolder={(path) => {
                    folder.current = path;
                  }}
                  onDirtyChange={props.onDirtyChange}
                />
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <ConnectionState
          server={server}
          canSaveSecrets={props.canSaveSecrets}
          isTargetSecretSaved={isTargetSecretSaved}
          onTargetSecretSavedChange={setIsTargetSecretSaved}
          run={run}
          onBack={props.onBack}
          onEdit={props.onEdit}
        />
      )}
      {isAskingToLeave && props.dirtyFile ? (
        <Dialog
          testId="server-leave-unsaved"
          title="Leave with unsaved changes?"
          body={`Your changes to ${props.dirtyFile} have not been saved to the server. Save the file before leaving, or discard them.`}
          confirmLabel="Discard and leave"
          isDestructive
          onCancel={() => setIsAskingToLeave(false)}
          onConfirm={() => {
            setIsAskingToLeave(false);
            props.onBack();
          }}
        />
      ) : null}
      {isAskingToReconnect && props.dirtyFile ? (
        <Dialog
          testId="server-reconnect-unsaved"
          title="Reconnect and discard changes?"
          body={`Reconnecting starts a new session and discards your unsaved changes to ${props.dirtyFile}. Save the file first to keep them.`}
          confirmLabel="Discard and reconnect"
          isDestructive
          onCancel={() => setIsAskingToReconnect(false)}
          onConfirm={() => {
            setIsAskingToReconnect(false);
            void run('/connect', { id, secret: null });
          }}
        />
      ) : null}
    </div>
  );
}

/** What stands in the place of the terminal until there is one. */
function ConnectionState({
  server,
  canSaveSecrets,
  isTargetSecretSaved,
  onTargetSecretSavedChange,
  run,
  onBack,
  onEdit,
}: {
  server: Server;
  canSaveSecrets: boolean;
  isTargetSecretSaved: boolean;
  onTargetSecretSavedChange: (isSaved: boolean) => void;
  run: Run;
  onBack: () => void;
  onEdit: () => void;
}) {
  const { id, host, connection } = server;
  const connect = () => void run('/connect', { id, secret: null });
  const cancel = () => {
    void run('/disconnect', { id });
    onBack();
  };
  if (connection.status === 'connecting') {
    return (
      <Message testId="server-connecting" icon={<RiLoader4Line className="spinning" />} title={`Connecting to ${host}`} body="This usually takes a second or two.">
        <Button testId="server-connecting-cancel-button" label="Cancel" variant="outline" onClick={cancel} />
      </Message>
    );
  }
  if (connection.status === 'trust') {
    const { fingerprint, trusted } = connection;
    const trust = () => void run('/trust', { id, fingerprint });
    if (!trusted) {
      return (
        <Dialog
          testId="server-trust"
          title="Is this the right server?"
          body={`This is your first connection to ${host}. Compare this fingerprint with the one shown by your hosting provider.`}
          confirmLabel="Trust and connect"
          onCancel={cancel}
          onConfirm={trust}
        >
          <Fingerprint value={fingerprint} />
        </Dialog>
      );
    }
    const day = new Date(trusted.at).toLocaleDateString([], { month: 'long', day: 'numeric' });
    return (
      <Message
        testId="server-changed"
        icon={<RiErrorWarningLine className="error" />}
        title="This may not be your server"
        body={`The fingerprint is different from the one you trusted on ${day}. This is normal after a reinstall. If you did not expect it, do not connect.`}
        details={
          <>
            <Fingerprint label="Trusted" value={trusted.fingerprint} />
            <Fingerprint label="Now" value={fingerprint} />
          </>
        }
      >
        <Button testId="server-changed-trust-button" label="Trust new fingerprint" variant="outline" onClick={trust} />
        <Button testId="server-changed-cancel-button" label="Do not connect" onClick={cancel} />
      </Message>
    );
  }
  if (connection.status === 'secret') {
    return (
      <SecretDialog
        key={connection.challenge}
        server={server}
        jump={connection.jump}
        isWrong={connection.isWrong}
        canSaveSecrets={canSaveSecrets}
        isSecretSaved={isTargetSecretSaved}
        onSecretSavedChange={onTargetSecretSavedChange}
        onCancel={cancel}
        onConnect={(secret) => void run('/connect', { id, secret, challenge: connection.challenge })}
      />
    );
  }
  if (connection.status === 'failed') {
    return (
      <Message testId="server-failed" icon={<RiErrorWarningLine className="error" />} title={connection.title} body={connection.message}>
        <Button testId="server-edit-button" label="Edit server" variant="outline" onClick={onEdit} />
        <Button testId="server-retry-button" label="Try again" onClick={connect} />
      </Message>
    );
  }
  return (
    <Message testId="server-idle" icon={<RiShutDownLine />} title="Not connected" body={`The connection to ${host} is closed.`}>
      <Button testId="server-connect-button" label="Connect" onClick={connect} />
    </Message>
  );
}

/** Asks for what is not saved, or was wrong. */
function SecretDialog(props: {
  server: Server;
  jump?: JumpInfo;
  isWrong: boolean;
  canSaveSecrets: boolean;
  isSecretSaved: boolean;
  onSecretSavedChange: (isSaved: boolean) => void;
  onCancel: () => void;
  onConnect: (secret: TypedSecret) => void;
}) {
  const { server, jump, isWrong, canSaveSecrets, isSecretSaved, onCancel } = props;
  const [value, setValue] = useState('');
  const auth = jump ? jump.auth : server.auth;
  const keyPath = jump ? jump.keyPath : server.keyPath;
  const jumpName = jump ? jump.name || jump.host : '';
  const noun = auth === 'key' ? 'passphrase' : 'password';
  const connect = () => {
    if (value) props.onConnect({ value, isSaved: jump ? false : isSecretSaved && canSaveSecrets });
  };
  const mistake =
    auth === 'key'
      ? jump
        ? "This passphrase does not open the jump host's key. Try again."
        : 'This passphrase does not open the key. Try again.'
      : jump
        ? 'The jump host did not accept this password. Try again.'
        : 'The server did not accept this password. Try again.';
  return (
    <Dialog
      testId="server-secret"
      title={
        jump
          ? auth === 'key'
            ? `Passphrase for jump host ${jumpName}`
            : `Password for jump host ${jumpName}`
          : auth === 'key'
            ? `Passphrase for ${keyPath}`
            : `Password for ${server.name}`
      }
      body={jump ? `Jump host for ${server.name}. Signing in as ${jump.user} on ${jump.host}.` : `Signing in as ${server.user} on ${server.host}.`}
      confirmLabel="Connect"
      onCancel={onCancel}
      onConfirm={connect}
    >
      <SecretField
        testId="server-secret-value"
        label={auth === 'key' ? 'Passphrase' : 'Password'}
        noun={noun}
        value={value}
        onChange={setValue}
        mistake={isWrong && !value ? mistake : undefined}
        hasFocus
        onEnter={connect}
        isSaved={jump ? false : isSecretSaved}
        canSave={canSaveSecrets}
        onSavedChange={props.onSecretSavedChange}
        hideSave={Boolean(jump)}
      />
    </Dialog>
  );
}
