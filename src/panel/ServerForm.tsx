import { RiArrowLeftLine, RiFolderOpenLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import { jumpIdentityOf, type ChangeAnswer, type JumpInfo, type KeyAnswer, type ProbeAnswer, type ProbeSecret, type ProbeStartRequest, type SaveRequest, type Server, type SuggestionsAnswer, type TypedSecret } from '../contract.ts';
import { Dialog } from './Dialog.tsx';
import { Field, SecretField, SelectField, Switch } from './Field.tsx';
import { FolderPicker } from './FolderPicker.tsx';
import { KeyPicker } from './KeyPicker.tsx';
import { Button, Fingerprint, IconButton } from './kit.tsx';
import { messageOf, post, randomId, ServiceFailure, type Host } from './service.ts';

type Values = Record<'host' | 'port' | 'user' | 'keyPath' | 'name' | 'folder' | 'secret', string>;
type ProbeAction = 'test' | 'browse';
type TestState =
  | { status: 'testing' }
  | { status: 'trust'; action: ProbeAction; fingerprint: string; trusted: { fingerprint: string; at: number } | null }
  | { status: 'jump-secret'; action: ProbeAction; kind: 'password' | 'passphrase'; isWrong: boolean; identity: string }
  | { status: 'connected' }
  | { status: 'failed'; title: string; message: string };

type TypedJumpSecret = { value: string; identity: string };

export function ServerForm(props: {
  host: Host;
  /** The server to edit. Without one the form adds a server. */
  server?: Server;
  /** The visible saved servers offered as jump hosts. */
  jumpOptions: JumpInfo[];
  /** Null where only All projects can be chosen. */
  directory: string | null;
  isForProject: boolean;
  canSaveSecrets: boolean;
  onClose: () => void;
  onSaved: () => void;
  onConnect: (id: string, secret: TypedSecret | null) => void;
}) {
  const { host, server } = props;
  // Made here, so pressing Save again after a lost answer does not add a second server.
  const [id] = useState(server?.id ?? randomId);
  // The temporary connection of this form, started by Test or Browse and closed when the form closes.
  const [probe] = useState(randomId);
  const hasProbe = useRef(false);
  const closing = useRef<Promise<void>>(Promise.resolve());
  const attempt = useRef(0);
  const [values, setValues] = useState<Values>({
    host: server?.host ?? '',
    port: String(server?.port ?? 22),
    user: server?.user ?? '',
    keyPath: server?.keyPath ?? '',
    name: server?.name ?? '',
    folder: server?.folder ?? '',
    secret: '',
  });
  const [auth, setAuth] = useState(server?.auth ?? 'key');
  const [jumpId, setJumpId] = useState(server?.jumpId ?? '');
  const [jumpSecret, setJumpSecret] = useState<TypedJumpSecret | null>(null);
  const [jumpSecretInput, setJumpSecretInput] = useState('');
  const [scope, setScope] = useState<'project' | 'all'>(props.isForProject && props.directory !== null ? 'project' : 'all');
  const [isSecretSaved, setIsSecretSaved] = useState(server?.hasSecret ?? true);
  const [mistakes, setMistakes] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [test, setTest] = useState<TestState>();
  const [isPicking, setIsPicking] = useState(false);
  const [isPickingKey, setIsPickingKey] = useState(false);
  const [{ hosts, keys }, setSuggestions] = useState<SuggestionsAnswer>({ hosts: [], keys: [] });
  const keyInfo = useKeyInfo(host, auth === 'key' ? values.keyPath : '', keys);
  const isEncrypted = keyInfo.isEncrypted;
  const selectedJump = jumpId ? (props.jumpOptions.find((jump) => jump.id === jumpId) ?? (server?.jump?.id === jumpId ? server.jump : undefined)) : undefined;
  const selectedJumpIdentity = selectedJump ? jumpIdentityOf(selectedJump) : '';
  const previousJump = useRef({ id: jumpId, identity: selectedJumpIdentity });

  useEffect(() => {
    // The form works without suggestions, so a failure needs no message.
    post<SuggestionsAnswer>(host, '/ssh/suggestions', {}).then(setSuggestions, () => {});
  }, [host]);

  // A test connection left open by a closed form ends. The service closes an idle one after ten minutes.
  useEffect(
    () => () => {
      attempt.current += 1;
      if (!hasProbe.current) return;
      hasProbe.current = false;
      void post(host, '/probe/close', { probe }).catch(() => {});
    },
    [host, probe],
  );

  const closeProbe = async (keepTrust = false) => {
    if (hasProbe.current) {
      hasProbe.current = false;
      closing.current = post(host, '/probe/close', { probe, keepTrust }).then(
        () => {},
        () => {},
      );
    }
    await closing.current;
  };
  const resetTest = () => {
    attempt.current += 1;
    setTest(undefined);
  };
  const changeJump = (next: string) => {
    setJumpId(next);
    setJumpSecret(null);
    setJumpSecretInput('');
    setMistakes((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== 'jumpId')));
    resetTest();
    void closeProbe(true);
  };
  useEffect(() => {
    const previous = previousJump.current;
    if (previous.id === jumpId && jumpId && previous.identity !== selectedJumpIdentity) {
      setJumpSecret(null);
      setJumpSecretInput('');
      resetTest();
      void closeProbe(true);
    }
    previousJump.current = { id: jumpId, identity: selectedJumpIdentity };
  }, [jumpId, selectedJumpIdentity]);
  const change = (changed: Partial<Values>) => {
    setValues((previous) => ({ ...previous, ...changed }));
    setMistakes((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => !(key in changed))));
    // Trust belongs to a host and port, so only a change to either ends it.
    if ('host' in changed || 'port' in changed) {
      resetTest();
      void closeProbe();
    } else if (['user', 'keyPath', 'secret'].some((key) => key in changed)) {
      resetTest();
    }
  };
  useEffect(() => {
    if (keyInfo.resolvedPath) change({ keyPath: keyInfo.resolvedPath });
  }, [keyInfo.resolvedPath]);
  const port = Number(values.port);
  // The service forgets the saved one with any of these, because it was saved for them.
  const isSame =
    server !== undefined && server.host === values.host.trim() && server.port === port && server.user === values.user.trim() && server.auth === auth && (auth !== 'key' || server.keyPath === values.keyPath.trim());
  const hasKept = isSame && server.hasSecret;
  // A key with a saved passphrase needs one, also before it was looked at.
  const hasSecretField = auth === 'password' || (auth === 'key' && (isEncrypted || hasKept));
  const isKept = hasKept && !values.secret;
  const isStored = hasSecretField && isSecretSaved && props.canSaveSecrets;
  const isTesting = test?.status === 'testing';
  const isBusy = isSaving || isTesting || test?.status === 'trust' || test?.status === 'jump-secret';

  const probeSecret = (): ProbeSecret => (values.secret ? { kind: 'typed', value: values.secret } : hasKept ? { kind: 'saved' } : { kind: 'none' });

  const runProbe = async (action: ProbeAction, acceptFingerprint: string | null = null, jumpSecretOverride: TypedJumpSecret | null = null) => {
    const request = ++attempt.current;
    setMistakes({});
    setTest({ status: 'testing' });
    // A close of the previous connection must reach the service before this one starts.
    await closing.current;
    if (request !== attempt.current) return;
    const hadProbe = hasProbe.current;
    hasProbe.current = true;
    const storedJumpSecret = jumpSecret && jumpSecret.identity === selectedJumpIdentity ? jumpSecret : null;
    const sentJumpSecret = jumpSecretOverride ?? storedJumpSecret;
    const jumpSecretRequest: ProbeStartRequest['jumpSecret'] = sentJumpSecret ? { kind: 'typed', ...sentJumpSecret } : { kind: 'none' };
    try {
      const answer = await post<ProbeAnswer>(host, '/probe/start', {
        id,
        probe,
        host: values.host,
        port,
        user: values.user,
        auth,
        keyPath: auth === 'key' ? values.keyPath : '',
        secret: probeSecret(),
        acceptFingerprint,
        jumpId: jumpId || null,
        jumpSecret: jumpSecretRequest,
      });
      if (request !== attempt.current) return;
      if (answer.status === 'trust') {
        setTest({ status: 'trust', action, fingerprint: answer.fingerprint, trusted: answer.trusted });
        return;
      }
      if (answer.status === 'jump-secret') {
        if (answer.isWrong) setJumpSecret(null);
        setJumpSecretInput('');
        setTest({ status: 'jump-secret', action, kind: answer.kind, isWrong: answer.isWrong, identity: answer.identity });
        return;
      }
      if (answer.status === 'failed') {
        setTest({ status: 'failed', title: answer.title, message: answer.message });
        return;
      }
      setTest({ status: 'connected' });
      if (action === 'browse') setIsPicking(true);
    } catch (error) {
      if (request !== attempt.current) return;
      if (error instanceof ServiceFailure && error.code === 'BAD_FIELD') {
        if (!hadProbe) hasProbe.current = false;
        setMistakes(error.fields);
        setTest(undefined);
        return;
      }
      if (error instanceof ServiceFailure && error.code === 'STALE') {
        if (hadProbe) void closeProbe();
        else hasProbe.current = false;
        setTest(undefined);
        return;
      }
      setTest({ status: 'failed', title: 'Could not test the connection', message: messageOf(error) });
    }
  };
  const cancelTrust = () => {
    resetTest();
    void closeProbe();
  };
  const cancelJumpSecret = () => {
    setJumpSecret(null);
    setJumpSecretInput('');
    resetTest();
    void closeProbe();
  };
  const submitJumpSecret = () => {
    if (!jumpSecretInput || test?.status !== 'jump-secret') return;
    const typedJumpSecret = { value: jumpSecretInput, identity: test.identity };
    setJumpSecret(typedJumpSecret);
    setJumpSecretInput('');
    void runProbe(test.action, null, typedJumpSecret);
  };
  const leave = () => {
    void closeProbe();
    props.onClose();
  };

  const save = async (then: (secret: TypedSecret | null) => void) => {
    setIsSaving(true);
    setFailure(undefined);
    const request: SaveRequest = {
      id,
      name: values.name,
      host: values.host,
      port,
      user: values.user,
      auth,
      keyPath: auth === 'key' ? values.keyPath : '',
      folder: values.folder,
      jumpId: jumpId || null,
      directory: scope === 'project' ? props.directory : null,
      probe: hasProbe.current ? probe : null,
      secret: !isStored ? { kind: 'forget' } : isKept ? { kind: 'keep' } : { kind: 'set', value: values.secret },
    };
    try {
      const { warning } = await post<ChangeAnswer>(host, '/server/save', request);
      await closeProbe();
      if (warning) void host.toast({ kind: 'error', message: warning });
      props.onSaved();
      // One that is not in the keyring is used for this connection only.
      then(hasSecretField && values.secret && (!isStored || warning) ? { value: values.secret, isSaved: false } : null);
    } catch (error) {
      setMistakes(error instanceof ServiceFailure ? error.fields : {});
      if (!(error instanceof ServiceFailure) || error.code !== 'BAD_FIELD') setFailure(messageOf(error));
      setIsSaving(false);
    }
  };
  const field = (name: keyof Values, label: string, placeholder: string) => ({
    testId: `server-form-${name}`,
    label,
    placeholder,
    mistake: mistakes[name],
    value: values[name],
    onChange: (value: string) => change({ [name]: value }),
  });
  const typed = values.host.trim().toLowerCase();
  const isListed = (path: string) => keys.some((key) => key.path === path);
  const jumpChoices = props.jumpOptions.filter((jump) => jump.id !== id);
  if (server?.jump && !jumpChoices.some((jump) => jump.id === server.jump?.id)) jumpChoices.push(server.jump);
  const jumpSelectOptions = [
    { value: '', label: 'None' },
    ...jumpChoices.map((jump) => {
      const suffix = jump.jumpId !== null ? ' (uses a jump host)' : jump.trust === null ? ' (not trusted yet)' : '';
      return {
        value: jump.id,
        label: `${jump.name || jump.host} (${jump.user}@${jump.host})${suffix}`,
        isDisabled: jump.id !== jumpId && (jump.jumpId !== null || jump.trust === null),
      };
    }),
  ];
  if (jumpId && !jumpSelectOptions.some((option) => option.value === jumpId)) {
    jumpSelectOptions.push({ value: jumpId, label: 'Missing saved server', isDisabled: true });
  }
  const jumpName = selectedJump?.name || selectedJump?.host || 'jump host';
  return (
    <div className="form-view" data-testid="server-form">
      <header className="header">
        <IconButton testId="server-form-back-button" label="Back to servers" onClick={leave}>
          <RiArrowLeftLine />
        </IconButton>
        <h1>{server ? 'Edit server' : 'Add server'}</h1>
      </header>
      <div className="form">
        <div className="form-row">
          <Field
            {...field('host', 'Host', 'shop.example.com')}
            suggestions={hosts
              .filter((known) => typed && `${known.name} ${known.host}`.toLowerCase().includes(typed))
              .map((known) => ({
                id: known.name,
                title: known.name,
                detail: known.isSupported ? `${known.user}@${known.host}` : 'ProxyJump or ProxyCommand is not imported; add the jump host as a saved server',
                isDisabled: !known.isSupported,
              }))}
            onPick={(name) => {
              const known = hosts.find((candidate) => candidate.name === name);
              if (!known) return;
              if (known.keyPath) setAuth('key');
              change({ host: known.host, port: String(known.port), user: known.user, name: known.name, ...(known.keyPath ? { keyPath: known.keyPath } : {}) });
            }}
          />
          <Field {...field('port', 'Port', '22')} isNumber />
        </div>
        <Field {...field('user', 'User name', 'root, deploy, ubuntu')} />
        <Switch
          testId="server-form-auth"
          label="Sign in with"
          value={auth}
          options={[
            { value: 'key', label: 'Private key' },
            { value: 'password', label: 'Password' },
            { value: 'agent', label: 'SSH agent' },
          ]}
          onChange={(next) => {
            setAuth(next);
            change({ secret: '' });
          }}
        />
        {auth === 'key' ? (
          <Field
            {...field('keyPath', 'Private key', 'Choose a key or type its path')}
            // A chosen key does not narrow the list, so another one can be chosen.
            suggestions={keys.filter(({ path }) => isListed(values.keyPath) || path.includes(values.keyPath)).map(({ path }) => ({ id: path, title: path }))}
            onPick={(keyPath) => change({ keyPath })}
            trailing={
              <IconButton testId="server-form-key-browse-button" label="Browse key files" disabled={isBusy} onClick={() => setIsPickingKey(true)}>
                <RiFolderOpenLine />
              </IconButton>
            }
          />
        ) : null}
        {hasSecretField ? (
          <SecretField
            {...field('secret', auth === 'key' ? 'Passphrase for this key' : 'Password', hasKept ? 'Saved' : '')}
            help={hasKept ? 'Type a new one to replace it.' : undefined}
            noun={auth === 'key' ? 'passphrase' : 'password'}
            isSaved={isSecretSaved}
            canSave={props.canSaveSecrets}
            onSavedChange={(isSaved) => {
              setIsSecretSaved(isSaved);
              setMistakes((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== 'secret')));
            }}
          />
        ) : null}
        <SelectField
          testId="server-form-jump"
          label="Jump host"
          value={jumpId}
          options={jumpSelectOptions}
          help="Connect through another saved server."
          mistake={mistakes.jumpId}
          onChange={changeJump}
        />
        <Field {...field('name', 'Name', 'Same as host')} />
        <Field
          {...field('folder', 'Folder on the server', 'Home folder')}
          help="Terminal and Files open here."
          trailing={
            <IconButton testId="server-form-folder-browse-button" label="Browse folders" disabled={isBusy} onClick={() => void runProbe('browse')}>
              <RiFolderOpenLine />
            </IconButton>
          }
        />
        <Switch
          testId="server-form-scope"
          label="Show in"
          value={scope}
          options={[
            { value: 'project', label: 'This project', isDisabled: props.directory === null },
            { value: 'all', label: 'All projects' },
          ]}
          onChange={setScope}
        />
        <p className="help muted">Saved by OpenChamber on this computer. Nothing is added to the project folder.</p>
        <div className="connection-test">
          <Button testId="server-form-test-button" label={isTesting ? 'Testing…' : 'Test connection'} variant="outline" disabled={isBusy} onClick={() => void runProbe('test')} />
          {test?.status === 'connected' ? (
            <p className="help success" role="status" data-testid="server-form-test-result">
              Connected to {values.host.trim()} as {values.user.trim()}.
            </p>
          ) : null}
          {test?.status === 'failed' ? (
            <p className="help error" role="alert" data-testid="server-form-test-error">
              {test.title}. {test.message}
            </p>
          ) : null}
        </div>
        {failure ? (
          <p className="help error" role="alert" data-testid="server-form-error">
            {failure}
          </p>
        ) : null}
      </div>
      <footer className="form-actions">
        <Button testId="server-form-save-button" label="Save" variant="outline" disabled={isBusy} onClick={() => void save(props.onClose)} />
        <Button testId="server-form-save-connect-button" label="Save and connect" disabled={isBusy} onClick={() => void save((secret) => props.onConnect(id, secret))} />
      </footer>
      {test?.status === 'trust' && !test.trusted ? (
        <Dialog
          testId="server-form-trust"
          title="Is this the right server?"
          body={`This is your first connection to ${values.host.trim()}. Compare this fingerprint with the one shown by your hosting provider.`}
          confirmLabel={test.action === 'browse' ? 'Trust and browse' : 'Trust and test'}
          onCancel={cancelTrust}
          onConfirm={() => void runProbe(test.action, test.fingerprint)}
        >
          <Fingerprint value={test.fingerprint} />
        </Dialog>
      ) : null}
      {test?.status === 'trust' && test.trusted ? (
        <Dialog
          testId="server-form-changed-trust"
          title="This may not be your server"
          body={`The fingerprint is different from the one you trusted on ${new Date(test.trusted.at).toLocaleDateString([], { month: 'long', day: 'numeric' })}. This is normal after a reinstall. If you did not expect it, do not connect.`}
          confirmLabel={test.action === 'browse' ? 'Trust new fingerprint and browse' : 'Trust new fingerprint and test'}
          cancelLabel={test.action === 'browse' ? 'Do not browse' : 'Do not test'}
          onCancel={cancelTrust}
          onConfirm={() => void runProbe(test.action, test.fingerprint)}
        >
          <Fingerprint label="Trusted" value={test.trusted.fingerprint} />
          <Fingerprint label="Now" value={test.fingerprint} />
        </Dialog>
      ) : null}
      {test?.status === 'jump-secret' ? (
        <Dialog
          testId="server-form-jump-secret"
          title={test.kind === 'passphrase' ? `Passphrase for jump host ${jumpName}` : `Password for jump host ${jumpName}`}
          body={`Jump host for ${values.name.trim() || values.host.trim() || 'this server'}. Signing in as ${selectedJump?.user ?? ''} on ${selectedJump?.host ?? ''}.`}
          confirmLabel="Connect"
          confirmDisabled={!jumpSecretInput}
          onCancel={cancelJumpSecret}
          onConfirm={submitJumpSecret}
        >
          <Field
            testId="server-form-jump-secret"
            label={test.kind === 'passphrase' ? 'Passphrase' : 'Password'}
            value={jumpSecretInput}
            onChange={setJumpSecretInput}
            placeholder={test.kind === 'passphrase' ? (selectedJump?.keyPath ?? '') : ''}
            mistake={
              test.isWrong
                ? test.kind === 'passphrase'
                  ? "This passphrase does not open the jump host's key. Try again."
                  : 'The jump host did not accept this password. Try again.'
                : undefined
            }
            isSecret
            hasFocus
            onEnter={submitJumpSecret}
          />
        </Dialog>
      ) : null}
      {isPicking ? (
        <FolderPicker
          host={host}
          probe={probe}
          hostName={values.host.trim()}
          user={values.user.trim()}
          initialFolder={values.folder}
          onPick={(folder) => {
            change({ folder });
            setIsPicking(false);
          }}
          onStale={() => setTest(undefined)}
          onClose={() => setIsPicking(false)}
        />
      ) : null}
      {isPickingKey ? (
        <KeyPicker
          host={host}
          initialPath={values.keyPath}
          onPick={(keyPath) => {
            change({ keyPath });
            setIsPickingKey(false);
          }}
          onClose={() => setIsPickingKey(false)}
        />
      ) : null}
    </div>
  );
}

/** Whether the key needs a passphrase, and the private key a public key path resolves to. */
function useKeyInfo(host: Host, path: string, keys: SuggestionsAnswer['keys']): { isEncrypted: boolean; resolvedPath: string | null } {
  const [checked, setChecked] = useState<{ requested: string; key: KeyAnswer['key'] } | null>(null);
  const listed = keys.find((key) => key.path === path);
  const isListed = listed !== undefined;
  useEffect(() => {
    if (!path || isListed || checked?.requested === path || checked?.key?.path === path) return;
    let isLatest = true;
    const timer = setTimeout(() => {
      post<KeyAnswer>(host, '/ssh/key', { path }).then(
        ({ key }) => isLatest && setChecked({ requested: path, key }),
        () => {},
      );
    }, 200);
    return () => {
      isLatest = false;
      clearTimeout(timer);
    };
  }, [host, path, isListed, checked]);
  const found = isListed ? listed : checked && (checked.requested === path || (checked.key !== null && checked.key.path === path)) ? checked.key : null;
  return { isEncrypted: found?.isEncrypted ?? false, resolvedPath: found && found.path !== path ? found.path : null };
}
