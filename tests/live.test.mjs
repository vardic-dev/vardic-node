// Optional smoke tests against the sandbox. Skipped unless VARDIC_TEST_KEY is set to a vd_test_ key
// (free at https://vardic.dev/signup). Sandbox calls are never counted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vardic, VardicApiError } from '../index.js';

const key = process.env.VARDIC_TEST_KEY;
const skip = key ? false : 'set VARDIC_TEST_KEY to a vd_test_ key to run';
const client = () => new Vardic({ apiKey: key, baseUrl: process.env.VARDIC_BASE_URL });

test('sandbox: vehicle', { skip }, async () => {
  const { data } = await client().vehicle.get('AB12CDE');
  assert.ok(data.make);
});

test('sandbox: ZZ99ZZZ gives vehicle_not_found', { skip }, async () => {
  await assert.rejects(client().vehicle.get('ZZ99ZZZ'), (e) => e instanceof VardicApiError && e.code === 'vehicle_not_found');
});

test('sandbox: company check and unknown company', { skip }, async () => {
  const v = client();
  assert.ok((await v.business.check('00445790')).data.company.name);
  await assert.rejects(v.business.check('00000000'), (e) => e.code === 'company_not_found');
});

test('sandbox: sanctions screening', { skip }, async () => {
  const { data } = await client().sanctions.screen({ name: 'Example Trading Sanctioned LLC', type: 'entity' });
  assert.ok(data.matchCount > 0);
});

test('sandbox: postcode and fuel', { skip }, async () => {
  const v = client();
  assert.ok((await v.location.postcode('SW1A 1AA')).data.areas);
  assert.ok((await v.location.fuelNearest({ postcode: 'SW1A 1AA' })).data.items.length > 0);
});

test('sandbox: account', { skip }, async () => {
  assert.equal((await client().account()).data.mode, 'test');
});
