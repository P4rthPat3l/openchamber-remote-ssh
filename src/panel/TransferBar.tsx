import { RiCloseLine } from '@remixicon/react';
import type { Transfer } from '../contract.ts';
import { sizeText } from './FileReader.tsx';
import { Button, IconButton } from './kit.tsx';

/** Such as "18 of 28 MB", with the unit once when both have the same. */
function movedText(done: number, total: number): string {
  const [from, all] = [sizeText(done), sizeText(total)];
  const unit = all.slice(all.indexOf(' '));
  return `${from.endsWith(unit) ? from.slice(0, -unit.length) : from} of ${all}`;
}

export function TransferBar({ transfer, onAction }: { transfer: Transfer; onAction: (action: 'cancel' | 'retry' | 'dismiss') => void }) {
  const { kind, status, name, index, count, done, total, folder, serverName } = transfer;
  const isUpload = kind === 'upload';
  const isDelete = kind === 'delete';
  const percent = total ? Math.round((done / total) * 100) : 0;
  const isRunning = status === 'running';
  const close = isRunning ? 'cancel' : 'dismiss';
  return (
    <div className="transfer-bar" data-testid="transfer-bar" data-status={status}>
      <div className="transfer-text">
        <div className="transfer-head">
          {/* The numbers stand outside, so a screen reader is not told of every step. */}
          <div role="status">
            {status === 'failed' ? (
              <p className="error">{transfer.message}</p>
            ) : status === 'done' ? (
              <p className="transfer-title">{isDelete ? `Deleted ${name}` : isUpload ? `Uploaded ${count > 1 ? `${count} files` : name}` : `Saved ${name}`}</p>
            ) : (
              <p className="transfer-title">
                {isDelete ? 'Deleting' : isUpload ? 'Uploading' : 'Downloading'} {count > 1 ? `${index + 1} of ${count}: ` : ''}
                {name}
              </p>
            )}
          </div>
          {isRunning ? (
            <p className="transfer-count muted" data-testid="transfer-bar-progress">
              {/* How many items there are is not known without reading everything first. */}
              {isDelete ? `${done.toLocaleString('en')} ${done === 1 ? 'item' : 'items'} deleted` : movedText(done, total)}
            </p>
          ) : null}
        </div>
        {isRunning && !isDelete ? (
          <div className="transfer-line" role="progressbar" aria-label="Progress" aria-valuenow={percent}>
            <div style={{ width: `${percent}%` }} />
          </div>
        ) : status === 'done' ? (
          <p className="muted">{isDelete ? `from ${folder} on ${serverName}` : isUpload ? `to ${folder} on ${serverName}` : folder}</p>
        ) : null}
      </div>
      {transfer.canRetry ? <Button testId="transfer-bar-retry-button" label="Try again" variant="outline" onClick={() => onAction('retry')} /> : null}
      <IconButton testId={`transfer-bar-${close}-button`} label={isRunning ? 'Cancel' : 'Dismiss'} onClick={() => onAction(close)}>
        <RiCloseLine />
      </IconButton>
    </div>
  );
}
