import { createServiceHost } from '@openchamber/sdk';
import type { ChangedEvent } from '../contract.ts';

const host = createServiceHost({ env: process.env });
// The host drops a service's events above 30 a second.
const INTERVAL = 40;

let next: ChangedEvent = { terminals: {}, isStateChanged: false };
let timer: NodeJS.Timeout | null = null;
let sentAt = 0;

function send() {
  timer = null;
  sentAt = Date.now();
  const event = next;
  next = { terminals: {}, isStateChanged: false };
  // A lost event is made up for by the panel's own regular read of the state.
  host.emit('changed', event).catch(() => {});
}

function schedule() {
  timer ??= setTimeout(send, Math.max(0, sentAt + INTERVAL - Date.now()));
}

/** Shown once in the open panels, for something that happened after its request was answered. */
export function warn(message: string) {
  host.emit('warning', message).catch(() => {});
}

export function announceState() {
  next.isStateChanged = true;
  schedule();
}

export function announceOutput(id: string, end: number) {
  next.terminals[id] = end;
  schedule();
}
