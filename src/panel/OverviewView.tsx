import {
  RiCpuLine,
  RiErrorWarningLine,
  RiHardDrive2Line,
  RiPlugLine,
  RiRam2Line,
  RiRefreshLine,
  RiServerLine,
  RiTimeLine,
  RiUserLine,
} from '@remixicon/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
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

function percentOf(used: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

function CardHead({ icon, title, tag }: { icon: ReactNode; title: string; tag?: string }) {
  return (
    <div className="overview-card-head">
      <h2 className="overview-card-title">
        {icon}
        {title}
      </h2>
      {tag ? <span className="overview-tag">{tag}</span> : null}
    </div>
  );
}

function NotReported() {
  return <span className="overview-value overview-missing">Not reported</span>;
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
  const { os, uptimeSeconds, loadAverage, cpuCount, memory, disks, listeningPorts, users, collectedAt } = overview;
  const coreLabel = cpuCount === null ? undefined : `${cpuCount} CPU ${cpuCount === 1 ? 'core' : 'cores'}`;
  const loadNote =
    cpuCount === null
      ? 'Average number of tasks using or waiting for the CPU over the last 1, 5 and 15 minutes, not a percentage. Above the number of CPU cores, the CPU has more work than it can run at once.'
      : `Average number of tasks using or waiting for the CPU over the last 1, 5 and 15 minutes, not a percentage. Above ${cpuCount}.00, there is more work than the ${coreLabel} can run at once.`;
  const memoryPercent = memory ? percentOf(memory.used, memory.total) : 0;
  const memoryNote = memory
    ? `RAM is the server's working memory. ${sizeText(Math.max(0, memory.total - memory.used))} is available for programs.`
    : "RAM is the server's working memory.";
  const diskUsed = disks.reduce((sum, disk) => sum + disk.used, 0);
  const diskTotal = disks.reduce((sum, disk) => sum + disk.total, 0);
  const diskPercent = percentOf(diskUsed, diskTotal);
  return (
    <div className="overview-view" data-testid="overview">
      <div className="overview-head">
        <div className="overview-head-text">
          <span className="overview-os" data-testid="overview-os">
            {os ?? 'Not reported'}
          </span>
          <span className="overview-updated">
            Updated at {new Date(collectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}. Refreshes every {REFRESH / 1000} seconds.
          </span>
        </div>
        <IconButton testId="overview-refresh-button" label="Refresh overview" disabled={isLoading} onClick={() => void load()}>
          <RiRefreshLine className={isLoading ? 'spinning' : undefined} />
        </IconButton>
      </div>
      <div className="overview-grid">
        <section className="overview-card" data-testid="overview-uptime">
          <CardHead icon={<RiTimeLine aria-hidden />} title="Uptime" />
          {uptimeSeconds === null ? <NotReported /> : <p className="overview-value">{formatUptime(uptimeSeconds)}</p>}
          <p className="overview-note">Time since the server last started.</p>
        </section>
        <section className="overview-card" data-testid="overview-load">
          <CardHead icon={<RiCpuLine aria-hidden />} title="Load average" tag={coreLabel} />
          {loadAverage === null ? (
            <NotReported />
          ) : (
            <div className="overview-load">
              <div className="overview-load-item">
                <span className="overview-load-period">1 min</span>
                <span className="overview-load-value">{loadAverage[0].toFixed(2)}</span>
              </div>
              <div className="overview-load-item">
                <span className="overview-load-period">5 min</span>
                <span className="overview-load-value">{loadAverage[1].toFixed(2)}</span>
              </div>
              <div className="overview-load-item">
                <span className="overview-load-period">15 min</span>
                <span className="overview-load-value">{loadAverage[2].toFixed(2)}</span>
              </div>
            </div>
          )}
          <p className="overview-note">{loadNote}</p>
        </section>
        <section className="overview-card" data-testid="overview-memory">
          <CardHead icon={<RiRam2Line aria-hidden />} title="RAM" />
          {memory ? (
            <>
              <p className="overview-value">{memoryPercent}% used</p>
              <div className="overview-meter" aria-hidden="true">
                <div style={{ width: `${memoryPercent}%` }} />
              </div>
              <p className="overview-detail">
                {sizeText(memory.used)} used of {sizeText(memory.total)} total
              </p>
            </>
          ) : (
            <NotReported />
          )}
          <p className="overview-note">{memoryNote}</p>
        </section>
        <section className="overview-card" data-testid="overview-disks">
          <CardHead
            icon={<RiHardDrive2Line aria-hidden />}
            title="Disk space"
            tag={disks.length === 0 ? undefined : `${disks.length} ${disks.length === 1 ? 'filesystem' : 'filesystems'}`}
          />
          {disks.length === 0 ? (
            <NotReported />
          ) : (
            <>
              <div className="overview-disk-head">
                <p className="overview-value">{sizeText(diskTotal)} total</p>
                <span className="overview-disk-percent">{diskPercent}% used</span>
              </div>
              <div className="overview-meter" aria-hidden="true">
                <div style={{ width: `${diskPercent}%` }} />
              </div>
              <p className="overview-detail">{sizeText(diskUsed)} used</p>
              <div className="overview-disk-breakdown">
                <h3 className="overview-breakdown-label">Mounted filesystems</h3>
                <div className="overview-disks">
                  {disks.map((disk) => {
                    const percent = percentOf(disk.used, disk.total);
                    return (
                      <div key={disk.mount} className="overview-disk">
                        <div className="overview-disk-head">
                          <span className="overview-path" title={`${disk.filesystem} on ${disk.mount}`}>
                            {disk.mount}
                          </span>
                          <span className="overview-disk-percent">{percent}% used</span>
                        </div>
                        <div className="overview-disk-meter">
                          <div className="overview-meter" aria-hidden="true">
                            <div style={{ width: `${percent}%` }} />
                          </div>
                          <span className="overview-disk-size">
                            {sizeText(disk.used)} of {sizeText(disk.total)} used
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
          <p className="overview-note">Total is for mounted filesystems only. Unmounted disks and swap are not included.</p>
        </section>
        <section className="overview-card" data-testid="overview-ports">
          <CardHead icon={<RiPlugLine aria-hidden />} title="Listening ports" tag={listeningPorts === null ? undefined : `${listeningPorts.length} open`} />
          {listeningPorts === null ? (
            <NotReported />
          ) : listeningPorts.length === 0 ? (
            <span className="overview-value overview-empty">No TCP ports are open.</span>
          ) : (
            <div className="overview-ports">
              {listeningPorts.map((port) => (
                <span key={port} className="overview-port">
                  {port}
                </span>
              ))}
            </div>
          )}
          <p className="overview-note">TCP ports where programs on this server accept connections.</p>
        </section>
        <section className="overview-card" data-testid="overview-users">
          <CardHead
            icon={<RiUserLine aria-hidden />}
            title="Logged in users"
            tag={users === null ? undefined : `${users.length} ${users.length === 1 ? 'session' : 'sessions'}`}
          />
          {users === null ? (
            <NotReported />
          ) : users.length === 0 ? (
            <span className="overview-value overview-empty">No one is logged in.</span>
          ) : (
            <div className="overview-users">
              {users.map((user) => (
                <div key={`${user.name}:${user.terminal}`} className="overview-user">
                  <span className="overview-user-name">{user.name}</span>
                  {user.terminal ? <span className="overview-user-terminal">terminal {user.terminal}</span> : null}
                </div>
              ))}
            </div>
          )}
          <p className="overview-note">People with an open terminal session on this server.</p>
        </section>
      </div>
    </div>
  );
}
