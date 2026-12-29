// OpenChamber never compiles an extension, so it loads these two bundles.
import { cp } from 'node:fs/promises';

const builds: Bun.BuildConfig[] = [
  {
    entrypoints: ['src/panel/main.tsx'],
    outdir: 'panel',
    naming: 'main.js',
    target: 'browser',
    format: 'iife',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  },
  {
    entrypoints: ['src/service/server.ts'],
    outdir: 'service',
    naming: 'main.js',
    target: 'node',
    format: 'esm',
    // The compiled add-ons of ssh2 run only on the platform they were built on. It works without them.
    external: ['cpu-features', '*.node'],
  },
];

for (const config of builds) {
  const result = await Bun.build(config);
  if (!result.success) throw new AggregateError(result.logs, `failed to build ${config.entrypoints[0]}`);
  console.log(`built ${config.outdir}/main.js, ${Math.round((result.outputs[0]?.size ?? 0) / 1024)} KB`);
}
// Bun writes the full path of a bundled CommonJS file into it, which names the user who built it.
const service = Bun.file('service/main.js');
await Bun.write(service, (await service.text()).replaceAll(process.cwd(), ''));
await cp('node_modules/@xterm/xterm/css/xterm.css', 'panel/xterm.css');
