import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseManifestJson } from '@openchamber/sdk/schemas';

test('the manifest opts the panel into the OpenChamber phone app', () => {
  const parsed = parseManifestJson(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) return;
  expect(parsed.manifest.contributes.panel?.mobile).toBe(true);
});
