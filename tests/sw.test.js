import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CACHE_VERSION, PRECACHE_ASSETS, resolveCacheStrategy } from '../src/pwa/sw-logic.js';

test('PWA manifest is valid JSON with standalone display', () => {
  const manifestPath = path.resolve('public/manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.short_name, 'CarePulse');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 1);
});

test('Service worker strategy routes static assets cache-first and API network-first', () => {
  assert.ok(CACHE_VERSION.startsWith('carepulse-'));
  assert.ok(PRECACHE_ASSETS.includes('/manifest.webmanifest'));
  assert.equal(resolveCacheStrategy('POST', '/api/sync'), 'network-only');
  assert.equal(resolveCacheStrategy('GET', '/api/vitals'), 'network-first');
  assert.equal(resolveCacheStrategy('GET', '/app.js'), 'cache-first');
});
