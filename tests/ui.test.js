import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('Mobile UI shell includes viewport, manifest link, and touch-sized controls', () => {
  const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve('public/styles.css'), 'utf8');

  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /id="vital-form"/);
  assert.match(html, /id="med-form"/);
  assert.match(css, /min-height:\s*44px/);
});
