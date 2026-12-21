import assert from 'node:assert/strict';
import test from 'node:test';
import { createPwaServer } from '../src/server.js';

test('PWA server serves health, index, manifest, and service worker', async (t) => {
  const server = createPwaServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });

  const index = await fetch(`${base}/`);
  assert.equal(index.status, 200);
  assert.match(await index.text(), /CarePulse Mobile/);

  const manifest = await fetch(`${base}/manifest.webmanifest`);
  assert.equal(manifest.status, 200);
  assert.match(manifest.headers.get('content-type') ?? '', /manifest\+json/);

  const sw = await fetch(`${base}/sw.js`);
  assert.equal(sw.status, 200);
});
