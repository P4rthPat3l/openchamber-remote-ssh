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
const service = await startService(undefined, { agentSocket: agent.socket });
process.on('SIGTERM', () => {
  service.stop();
  agent.stop();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
  process.exit();
});

const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/xterm.css"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/harness.js"></script>`;

const encoder = new TextEncoder();

Bun.serve({
  port: 4189,
  hostname: '127.0.0.1',
  idleTimeout: 0,
  async fetch(request) {
    const { pathname, search } = new URL(request.url);
    if (pathname === '/') return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (pathname === '/harness.js') return new Response(script, { headers: { 'content-type': 'text/javascript' } });
    if (pathname === '/style.css' || pathname === '/xterm.css') return new Response(Bun.file(join(root, 'panel', pathname)));
    if (pathname === '/sshd') return Response.json({ port: sshd.port, keyPath: sshd.keyPath, lockedKeyPath: sshd.lockedKeyPath, home: service.home });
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
      return new Response(stream, { headers: { 'content-type': 'text/event-stream' } });
    }
    if (pathname.startsWith('/service/')) {
      const path = `${pathname.slice('/service'.length)}${search}`;
      let answer;
      if (request.headers.get('content-type') === 'application/octet-stream') answer = await service.bytes(path, new Uint8Array(await request.arrayBuffer()));
      else {
        const text = await request.text();
        // As the host does.
        if (text.length > 64_000) return Response.json({ status: 413, body: '{}' });
        answer = await service.post(path, JSON.parse(text));
      }
      return Response.json({ status: answer.status, body: JSON.stringify(answer.body) });
    }
    return new Response('not found', { status: 404 });
  },
});
