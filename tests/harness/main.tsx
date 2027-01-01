// A stand-in for OpenChamber: the real panel, with host calls answered in the page.
import type { HostThemeTokens } from '@openchamber/sdk';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/panel/App.tsx';
import type { Host } from '../../src/panel/service.ts';

declare global {
  interface Window {
    harness: { clipboard: string[]; toasts: string[] };
  }
}

const shared = {
  font: 'Inter, system-ui, sans-serif',
  mono: 'ui-monospace, "JetBrains Mono", monospace',
  radius: '8px',
  // OpenChamber's phone shell sets its body text to 1rem (16px) and passes that as the frame root.
  fontSize: window.matchMedia('(pointer: coarse)').matches ? '16px' : '14px',
  primary: '#da7c47',
  success: '#76ad4f',
  warning: '#c67f13',
  error: '#da5b4a',
  info: '#479cb1',
  primaryForeground: '#ffffff',
};
const themes: Record<'dark' | 'light', HostThemeTokens> = {
  dark: {
    ...shared,
    background: '#120f0e',
    subtle: '#171616',
    elevated: '#1b1918',
    elevatedForeground: '#dbd7cc',
    mutedSurface: '#1b1918',
    foreground: '#dbd7cc',
    muted: '#9a978d',
    border: '#242323bf',
    hover: '#ffffff0f',
    active: '#ffffff1a',
    selection: '#c8c6c52b',
    selectionForeground: '#dbd7cc',
    focus: '#da7c47',
    primaryText: '#e7a071',
    successText: '#98c77b',
    warningText: '#d9a23f',
    errorText: '#e88b7f',
    infoText: '#63b4c9',
  },
  light: {
    ...shared,
    background: '#fdfcf9',
    subtle: '#f5f3ee',
    elevated: '#ffffff',
    elevatedForeground: '#22201d',
    mutedSurface: '#efece5',
    foreground: '#22201d',
    muted: '#6d6a62',
    border: '#e2ded5',
    hover: '#0000000a',
    active: '#00000014',
    selection: '#0000001a',
    selectionForeground: '#22201d',
    focus: '#b85c2a',
    primaryText: '#a34f1f',
    successText: '#3f7a1f',
    warningText: '#8a5a00',
    errorText: '#b3382a',
    infoText: '#1d6f85',
  },
};

const params = new URLSearchParams(location.search);
const mode = params.get('theme') === 'light' ? 'light' : 'dark';
const directory = params.get('dir');
window.harness = { clipboard: [], toasts: [] };
const events = new EventSource('/events');
const storageFallback = new Map<string, string>();
const storageKey = (key: string) => `remote-ssh-harness:${key}`;

const host: Host = {
  storage: {
    get: async (key) => {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(storageKey(key));
      } catch {
        raw = storageFallback.get(key) ?? null;
      }
      return raw === null ? undefined : JSON.parse(raw);
    },
    set: async (key, value) => {
      const raw = JSON.stringify(value);
      try {
        localStorage.setItem(storageKey(key), raw);
      } catch {
        storageFallback.set(key, raw);
      }
    },
    delete: async (key) => {
      try {
        localStorage.removeItem(storageKey(key));
      } catch {
        // The in-memory fallback has no browser storage to clear.
      }
      storageFallback.delete(key);
    },
  },
  onReady: (listener) => {
    listener({ theme: { mode, tokens: themes[mode] }, locale: 'en', directory, session: null, surface: 'panel', connection: { connected: false, account: '' }, settings: {}, item: null });
    return () => {};
  },
  onDirectory: (listener) => {
    listener(directory);
    return () => {};
  },
  onServiceEvent: (listener) => {
    const receive = (event: MessageEvent<string>) => listener({ topic: 'changed', data: JSON.parse(event.data) });
    events.addEventListener('message', receive);
    return () => events.removeEventListener('message', receive);
  },
  writeClipboard: async (text) => {
    window.harness.clipboard.push(text);
  },
  toast: async ({ message }) => {
    window.harness.toasts.push(message);
  },
  // As the host does: bytes are the raw body, and the query stands in the URL.
  serviceRequest: async ({ path, query, body, bytes }) =>
    (
      await fetch(`/service${path}${query ? `?${new URLSearchParams(query)}` : ''}`, { method: 'POST', body: bytes ?? body, headers: bytes ? { 'content-type': 'application/octet-stream' } : undefined })
    ).json(),
};

const container = document.getElementById('root');
if (container) createRoot(container).render(<App host={host} />);
