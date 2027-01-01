import { RiErrorWarningLine, RiRefreshLine, RiServerLine } from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { ServerOverview } from '../contract.ts';
import { sizeText } from './FileReader.tsx';
import { Button, IconButton, Message, Spinner } from './kit.tsx';
import { messageOf, post, ServiceFailure, type Host } from './service.ts';

type Props = {
  host: Host;
  serverId: string;
  isConnected: boolean;
  isShown: boolean;
};

const REFRESH = 15_000;

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [
    days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : '',
    hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '',
    days === 0 && minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : '',
  ].filter(Boolean);
  return parts.join(', ') || 'Less than a minute';
}

export function OverviewView({ host, serverId, isConnected, isShown }: Props) {
  const [overview, setOverview] = useState<ServerOverview>();
  const [failure, setFailure] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const latest = useRef(0);
  const isLoadingRef = useRef(false);

  const load = async () => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    const request = ++latest.current;
    setIsLoading(true);
    try {
      const answer = await post<ServerOverview>(host, '/overview', { id: serverId });
      if (request !== latest.current) return;
      setOverview(answer);
      setFailure(undefined);
    } catch (error) {
      if (request !== latest.current) return;
      setOverview(undefined);
      setFailure(error instanceof ServiceFailure && error.code === 'STALE' ? 'Connect to this server to see its overview.' : messageOf(error));
    } finally {
      if (request === latest.current) {
        isLoadingRef.current = false;
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!isShown || !isConnected) {
      latest.current += 1;
      isLoadingRef.current = false;
      setIsLoading(false);
      return;
    }
    void load();
    const timer = setInterval(() => void load(), REFRESH);
    return () => clearInterval(timer);
  }, [host, serverId, isShown, isConnected]);

  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  if (!isConnected) {
    return (
      <div className="overview-view" data-testid="overview-not-connected">
        <Message testId="overview-not-connected-message" icon={<RiServerLine />} title="Not connected" body="Connect to this server to see its overview." />
      </div>
    );
  }
  if (failure !== undefined) {
    return (
      <div className="overview-view" data-testid="overview-error">
        <Message testId="overview-error-message" icon={<RiErrorWarningLine className="error" />} title="Could not load the overview" body={failure}>
          <Button testId="overview-retry-button" label="Try again" onClick={() => void load()} />
        </Message>
      </div>
    );
  }
  if (!overview) {
    return (
      <div className="overview-view loading" data-testid="overview-loading">
        <Spinner />
      </div>
    );
  }
  const { os, uptimeSeconds, loadAverage, memory, disks, listeningPorts, users } = overview;
  return (
    <div className="overview-view" data-testid="overview">
      <div className="overview-head">
        <span className="overview-os muted" data-testid="overview-os">
          {os ?? 'Not reported'}
        </span>
        <IconButton testId="overview-refresh-button" label="Refresh overview" disabled={isLoading} onClick={() => void load()}>
          <RiRefreshLine className={isLoading ? 'spinning' : undefined} />
        </IconButton>
      </div>
      <div className="overview-grid">
        <section className="overview-card" data-testid="overview-uptime">
          <span className="overview-label">Uptime</span>
          <span className="overview-value">{uptimeSeconds === null ? 'Not reported' : formatUptime(uptimeSeconds)}</span>
        </section>
        <section className="overview-card" data-testid="overview-load">
          <span className="overview-label">Load average</span>
          <span className="overview-value">{loadAverage ? loadAverage.map((value) => value.toFixed(2)).join(' ') : 'Not reported'}</span>
        </section>
        <section className="overview-card" data-testid="overview-memory">
          <span className="overview-label">Memory</span>
          <span className="overview-value">{memory ? `${sizeText(memory.used)} of ${sizeText(memory.total)}` : 'Not reported'}</span>
        </section>
        <section className="overview-card" data-testid="overview-ports">
          <span className="overview-label">Listening ports</span>
          <span className="overview-value">{listeningPorts === null ? 'Not reported' : listeningPorts.length > 0 ? listeningPorts.join(', ') : 'None reported'}</span>
        </section>
        <section className="overview-card overview-wide" data-testid="overview-disks">
          <span className="overview-label">Disks</span>
          {disks.length === 0 ? (
            <span className="overview-value">Not reported</span>
          ) : (
            <div className="overview-list">
              {disks.map((disk) => {
                const percent = disk.total > 0 ? Math.round((disk.used / disk.total) * 100) : 0;
                return (
                  <div key={disk.mount} className="overview-disk">
                    <span className="overview-path" title={`${disk.filesystem} on ${disk.mount}`}>
                      {disk.mount}
                    </span>
                    <span className="muted">
                      {sizeText(disk.used)} of {sizeText(disk.total)} ({percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <section className="overview-card overview-wide" data-testid="overview-users">
          <span className="overview-label">Logged in users</span>
          {users === null ? (
            <span className="overview-value">Not reported</span>
          ) : users.length === 0 ? (
            <span className="overview-value">No one is logged in</span>
          ) : (
            <div className="overview-list">
              {users.map((user) => (
                <div key={`${user.name}:${user.terminal}`} className="overview-user">
                  <span>{user.name}</span>
                  <span className="muted">{user.terminal}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
