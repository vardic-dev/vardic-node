import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { verifyWebhook, Vardic } from '../index.js';
import { sign } from './helpers.mjs';

const SECRET = 'whsec_test_secret';
const BODY = JSON.stringify({ id: 'evt_1', type: 'vehicle.mot_due', data: { registration: 'AB12CDE' } });

describe('verifyWebhook', () => {
  test('accepts a correctly signed webhook', async () => {
    assert.equal(await verifyWebhook(BODY, sign(BODY, SECRET), SECRET), true);
  });

  test('accepts bytes as well as a string', async () => {
    assert.equal(await verifyWebhook(new TextEncoder().encode(BODY), sign(BODY, SECRET), SECRET), true);
    assert.equal(await verifyWebhook(Buffer.from(BODY), sign(BODY, SECRET), SECRET), true);
  });

  test('is also available as Vardic.verifyWebhook', async () => {
    assert.equal(await Vardic.verifyWebhook(BODY, sign(BODY, SECRET), SECRET), true);
  });

  test('rejects a wrong secret', async () => {
    assert.equal(await verifyWebhook(BODY, sign(BODY, 'other'), SECRET), false);
  });

  test('rejects a body changed after signing', async () => {
    assert.equal(await verifyWebhook(`${BODY} `, sign(BODY, SECRET), SECRET), false);
  });

  test('rejects a tampered signature', async () => {
    const h = sign(BODY, SECRET);
    assert.equal(await verifyWebhook(BODY, h.slice(0, -1) + (h.endsWith('0') ? '1' : '0'), SECRET), false);
  });

  test('rejects a signature of the wrong length', async () => {
    assert.equal(await verifyWebhook(BODY, `t=${Math.floor(Date.now() / 1000)},v1=abcd`, SECRET), false);
  });

  test('rejects an old timestamp unless the tolerance is wider', async () => {
    const old = sign(BODY, SECRET, Math.floor(Date.now() / 1000) - 3600);
    assert.equal(await verifyWebhook(BODY, old, SECRET), false);
    assert.equal(await verifyWebhook(BODY, old, SECRET, 7200), true);
  });

  test('rejects a timestamp from the future', async () => {
    assert.equal(await verifyWebhook(BODY, sign(BODY, SECRET, Math.floor(Date.now() / 1000) + 3600), SECRET), false);
  });

  test('rejects malformed or missing headers', async () => {
    for (const h of ['', 'garbage', 't=abc,v1=ff', 'v1=ff', `t=${Math.floor(Date.now() / 1000)}`, undefined, null]) {
      assert.equal(await verifyWebhook(BODY, h, SECRET), false, String(h));
    }
  });
});
