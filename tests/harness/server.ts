// Serves the panel with a stand-in host, and passes its requests to the built service running on Node.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import type { ChangedEvent } from '../../src/contract.ts';
import { startAgent, startService, startSshd } from '../service/harness.ts';

const root = join(import.meta.dirname, '../..');

const bundle = await Bun.build({ entrypoints: [join(import.meta.dirname, 'main.tsx')], target: 'browser', format: 'iife' });
const script = bundle.outputs[0];
if (!script) throw new AggregateError(bundle.logs, 'failed to build the harness');

const sshd = await startSshd();
const agent = await startAgent([sshd.keyPath]);
let service = await startService(undefined, { agentSocket: agent.socket });
process.on('SIGTERM', () => {
  service.stop();
  agent.stop();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
  process.exit();
});

const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/xterm.css"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/harness.js"></script>`;

const encoder = new TextEncoder();
// A sandboxed frame has an opaque origin, so the stand-in host answers its cross-origin requests like OpenChamber's.
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};
const html = (body: string) => new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', ...cors } });

Bun.serve({
  port: 4189,
  hostname: '127.0.0.1',
  idleTimeout: 0,
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const { pathname, search } = new URL(request.url);
    if (pathname === '/') return html(page);
    // The panel inside a sandboxed frame, as OpenChamber holds it.
    if (pathname === '/framed') {
      return html(
        `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}</style><body><div data-testid="host-pane" style="height:100%"><iframe sandbox="allow-scripts" src="/${search}" style="width:100%;height:100%;border:0"></iframe></div>`,
      );
    }
    if (pathname === '/harness.js') return new Response(script, { headers: { 'content-type': 'text/javascript', ...cors } });
    if (pathname === '/style.css' || pathname === '/xterm.css') return new Response(Bun.file(join(root, 'panel', pathname)), { headers: cors });
    if (pathname === '/sshd') return Response.json({ port: sshd.port, keyPath: sshd.keyPath, lockedKeyPath: sshd.lockedKeyPath, home: service.home }, { headers: cors });
    if (pathname === '/restart-service' && request.method === 'POST') {
      const folder = service.dataFolder;
      service.stop();
      await new Promise((resolve) => setTimeout(resolve, 150));
      service = await startService(folder, { agentSocket: agent.socket });
      return Response.json({ ok: true }, { headers: cors });
    }
    if (pathname === '/events') {
      let listener: (event: ChangedEvent) => void;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          listener = (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          controller.enqueue(encoder.encode(': open\n\n'));
          service.listen(listener);
        },
        cancel: () => void service.unlisten(listener),
      });
      return new Response(stream, { headers: { 'content-type': 'text/event-stream', ...cors } });
    }
    if (pathname.startsWith('/service/')) {
      const path = `${pathname.slice('/service'.length)}${search}`;
      let answer;
      if (request.headers.get('content-type') === 'application/octet-stream') answer = await service.bytes(path, new Uint8Array(await request.arrayBuffer()));
      else {
        const text = await request.text();
        // As the host does.
        if (text.length > 64_000) return Response.json({ status: 413, body: '{}' }, { headers: cors });
        answer = await service.post(path, JSON.parse(text));
      }
      return Response.json({ status: answer.status, body: JSON.stringify(answer.body) }, { headers: cors });
    }
    return new Response('not found', { status: 404, headers: cors });
  },
});
