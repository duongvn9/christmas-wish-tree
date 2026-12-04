import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canRead } from '../lib/privacy.mjs';

const created = '2026-12-01T00:00:00Z';
const priv = { is_public: false };

test('public wish is readable by anyone', () => {
  assert.equal(canRead({ is_public: true }, false, created, new Date('2026-12-02')), true);
});

test('private wish: hidden from visitors, even after Christmas', () => {
  assert.equal(canRead(priv, false, created, new Date('2026-12-30')), false);
});

test('private wish: owner waits until 25/12 00:00 Vietnam time', () => {
  assert.equal(canRead(priv, true, created, new Date('2026-12-24T16:59:59Z')), false);
  assert.equal(canRead(priv, true, created, new Date('2026-12-24T17:00:00Z')), true);
});

test('tree created after Christmas opens immediately for owner', () => {
  assert.equal(canRead(priv, true, '2026-12-26T00:00:00Z', new Date('2026-12-26T01:00:00Z')), true);
});
