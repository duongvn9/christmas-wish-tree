import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

const list = (dir, ext) => readdirSync(new URL(`../public/ornaments/${dir}`, import.meta.url)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort();

test('every ornament has its 3D-view shadow (run scripts/ornament-shadows.mjs)', () => {
  assert.deepEqual(list('shadows/', '.webp'), list('', '.svg'));
});
