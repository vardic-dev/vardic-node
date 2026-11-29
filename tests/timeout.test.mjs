import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vardic, VardicApiError } from '../index.js';
import { hangingFetch, mockFetch } from './helpers.mjs';

test('times out with code "timeout" and status 0', async () => {
  const v = new Vardic({ apiKey: 'vd_test_abc', fetch: hangingFetch(), timeoutMs: 30 });
  await assert.rejects(v.account(), (e) => e instanceof VardicApiError && e.status === 0 && e.code === 'timeout');
});

test('passes an abort signal to fetch', async () => {
  const f = mockFetch({ body: {} });
  await new Vardic({ apiKey: 'vd_test_abc', fetch: f }).account();
  assert.ok(f.calls[0].signal instanceof AbortSignal);
});
