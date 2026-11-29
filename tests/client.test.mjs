import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Vardic, VardicApiError, VERSION } from '../index.js';
import defaultExport from '../index.js';
import { mockFetch } from './helpers.mjs';

const make = (fetch, opts = {}) => new Vardic({ apiKey: 'vd_test_abc', fetch, ...opts });
const B = 'https://api.vardic.dev';
const last = (f) => f.calls.at(-1);

describe('constructor', () => {
  test('throws without a key', () => {
    const saved = process.env.VARDIC_API_KEY;
    delete process.env.VARDIC_API_KEY;
    try {
      assert.throws(() => new Vardic({ fetch: mockFetch({}) }), /VARDIC_API_KEY/);
    } finally {
      if (saved !== undefined) process.env.VARDIC_API_KEY = saved;
    }
  });

  test('reads VARDIC_API_KEY from the environment', async () => {
    const saved = process.env.VARDIC_API_KEY;
    process.env.VARDIC_API_KEY = 'vd_test_env';
    try {
      const f = mockFetch({ body: {} });
      await new Vardic({ fetch: f }).account();
      assert.equal(f.calls[0].headers['x-api-key'], 'vd_test_env');
    } finally {
      if (saved === undefined) delete process.env.VARDIC_API_KEY; else process.env.VARDIC_API_KEY = saved;
    }
  });

  test('default export is the Vardic class and the namespaces exist', () => {
    assert.equal(defaultExport, Vardic);
    const v = make(mockFetch({}));
    for (const ns of ['vehicle', 'business', 'sanctions', 'monitoring', 'location']) assert.equal(typeof v[ns], 'object');
  });

  test('base URL defaults to production and loses a trailing slash', () => {
    assert.equal(make(mockFetch({})).baseUrl, B);
    assert.equal(make(mockFetch({}), { baseUrl: 'https://example.test///' }).baseUrl, 'https://example.test');
  });

  test('sends the key and a user agent, and no content type on GET', async () => {
    const f = mockFetch({ body: {} });
    await make(f).account();
    const h = last(f).headers;
    assert.equal(h['x-api-key'], 'vd_test_abc');
    assert.equal(h['user-agent'], `vardic-node/${VERSION}`);
    assert.equal(h['content-type'], undefined);
    assert.equal(last(f).body, undefined);
  });
});

describe('vehicle', () => {
  test('get', async () => {
    const f = mockFetch({ body: { data: { make: 'FORD' }, meta: {} } });
    const r = await make(f).vehicle.get('AB12 CDE');
    assert.deepEqual(r, { data: { make: 'FORD' }, meta: {} });
    assert.equal(last(f).url, `${B}/v1/vehicles/AB12%20CDE`);
    assert.equal(last(f).method, 'GET');
  });

  test('bulk', async () => {
    const f = mockFetch({ body: { data: [] } });
    await make(f).vehicle.bulk(['AB12CDE', 'TL12OLD']);
    assert.equal(last(f).url, `${B}/v1/vehicles/bulk`);
    assert.equal(last(f).method, 'POST');
    assert.equal(last(f).headers['content-type'], 'application/json');
    assert.deepEqual(JSON.parse(last(f).body), { registrations: ['AB12CDE', 'TL12OLD'] });
  });
});

describe('business', () => {
  test('check plain', async () => {
    const f = mockFetch({ body: { data: {} } });
    await make(f).business.check('00445790');
    assert.equal(last(f).url, `${B}/v1/companies/00445790`);
  });

  test('check with vat, eori and include as an array', async () => {
    const f = mockFetch({ body: { data: {} } });
    await make(f).business.check('00445790', { vat: 'GB123456789', eori: 'GB123456789000', include: ['officers', 'psc'] });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/companies/00445790');
    assert.equal(u.searchParams.get('vat'), 'GB123456789');
    assert.equal(u.searchParams.get('eori'), 'GB123456789000');
    assert.equal(u.searchParams.get('include'), 'officers,psc');
  });

  test('check with include as a string', async () => {
    const f = mockFetch({ body: {} });
    await make(f).business.check('00445790', { include: 'charges' });
    assert.equal(new URL(last(f).url).searchParams.get('include'), 'charges');
  });

  for (const [method, path] of [['officers', 'officers'], ['psc', 'persons-with-significant-control'], ['charges', 'charges']]) {
    test(method, async () => {
      const f = mockFetch({ body: { data: { items: [] } } });
      await make(f).business[method]('00445790', { page: 2, size: 50 });
      const u = new URL(last(f).url);
      assert.equal(u.pathname, `/v1/companies/00445790/${path}`);
      assert.equal(u.searchParams.get('page'), '2');
      assert.equal(u.searchParams.get('size'), '50');
    });
  }

  test('officers without options sends no query', async () => {
    const f = mockFetch({ body: {} });
    await make(f).business.officers('00445790');
    assert.equal(last(f).url, `${B}/v1/companies/00445790/officers`);
  });

  test('filings with a category', async () => {
    const f = mockFetch({ body: {} });
    await make(f).business.filings('00445790', { category: 'accounts', size: 10 });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/companies/00445790/filing-history');
    assert.equal(u.searchParams.get('category'), 'accounts');
    assert.equal(u.searchParams.get('size'), '10');
  });

  test('ownership', async () => {
    const f = mockFetch({ body: {} });
    await make(f).business.ownership('00445790', { depth: 3, threshold: 90 });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/companies/00445790/ownership');
    assert.equal(u.searchParams.get('depth'), '3');
    assert.equal(u.searchParams.get('threshold'), '90');
  });

  test('search encodes the query', async () => {
    const f = mockFetch({ body: {} });
    await make(f).business.search('marks & spencer');
    assert.equal(last(f).url, `${B}/v1/companies/search?q=marks+%26+spencer`);
  });

  test('eori and vat', async () => {
    const f = mockFetch({ body: {} });
    const v = make(f);
    await v.business.eori('GB123456789000');
    assert.equal(last(f).url, `${B}/v1/eori/GB123456789000`);
    await v.business.vat('GB123456789');
    assert.equal(last(f).url, `${B}/v1/vat/GB123456789`);
  });

  test('vat surfaces the coming_soon 503 without retrying', async () => {
    const f = mockFetch({ status: 503, body: { error: { code: 'coming_soon', message: 'soon' } }, headers: { 'retry-after': '0' } });
    await assert.rejects(make(f).business.vat('GB123456789'), (e) => e.status === 503 && e.code === 'coming_soon');
    assert.equal(f.calls.length, 1);
  });
});

describe('sanctions', () => {
  test('screen', async () => {
    const f = mockFetch({ body: { data: { matchCount: 0 } } });
    await make(f).sanctions.screen({ name: 'Example Trading Sanctioned LLC', type: 'entity', threshold: 80, lists: ['uk', 'ofac_sdn'] });
    assert.equal(last(f).url, `${B}/v1/sanctions/screen`);
    assert.equal(last(f).method, 'POST');
    assert.deepEqual(JSON.parse(last(f).body), { name: 'Example Trading Sanctioned LLC', type: 'entity', threshold: 80, lists: ['uk', 'ofac_sdn'] });
  });

  test('screenBulk', async () => {
    const f = mockFetch({ body: { data: [] } });
    await make(f).sanctions.screenBulk([{ name: 'A' }, { name: 'B', dob: '1965' }]);
    assert.equal(last(f).url, `${B}/v1/sanctions/screen/bulk`);
    assert.deepEqual(JSON.parse(last(f).body), { queries: [{ name: 'A' }, { name: 'B', dob: '1965' }] });
  });

  test('screenCsv sends text/csv and returns JSON by default', async () => {
    const f = mockFetch({ body: { data: { rows: 1 } } });
    const csv = 'name,type\nExample Trading Sanctioned LLC,entity\n';
    const r = await make(f).sanctions.screenCsv(csv, { record: true, threshold: 90, lists: ['uk', 'eu'], type: 'entity' });
    assert.deepEqual(r, { data: { rows: 1 } });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/sanctions/screen/csv');
    assert.equal(u.searchParams.get('record'), 'true');
    assert.equal(u.searchParams.get('threshold'), '90');
    assert.equal(u.searchParams.get('lists'), 'uk,eu');
    assert.equal(u.searchParams.get('type'), 'entity');
    assert.equal(last(f).headers['content-type'], 'text/csv');
    assert.equal(last(f).body, csv);
  });

  test('screenCsv with format csv returns the text', async () => {
    const f = mockFetch({ text: 'name,matches\nA,0\n', headers: { 'content-type': 'text/csv' } });
    const r = await make(f).sanctions.screenCsv('name\nA\n', { format: 'csv' });
    assert.equal(r, 'name,matches\nA,0\n');
    assert.equal(new URL(last(f).url).searchParams.get('format'), 'csv');
  });

  test('listChecks, getCheck and deleteCheck', async () => {
    const f = mockFetch({ body: { data: [] } });
    const v = make(f);
    await v.sanctions.listChecks({ limit: 20, before: '2026-11-01T00:00:00.000Z' });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/sanctions/checks');
    assert.equal(u.searchParams.get('limit'), '20');
    assert.equal(u.searchParams.get('before'), '2026-11-01T00:00:00.000Z');
    await v.sanctions.getCheck('chk_1');
    assert.equal(last(f).url, `${B}/v1/sanctions/checks/chk_1`);
    assert.equal(last(f).method, 'GET');
    await v.sanctions.deleteCheck('chk_1');
    assert.equal(last(f).url, `${B}/v1/sanctions/checks/chk_1`);
    assert.equal(last(f).method, 'DELETE');
  });

  test('certificate returns bytes', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.4 test');
    const f = mockFetch({ bytes: pdf, headers: { 'content-type': 'application/pdf' } });
    const r = await make(f).sanctions.certificate('chk_1', { row: 2 });
    assert.ok(r instanceof Uint8Array);
    assert.equal(new TextDecoder().decode(r), '%PDF-1.4 test');
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/sanctions/checks/chk_1/certificate');
    assert.equal(u.searchParams.get('row'), '2');
  });

  test('checkCsv returns text', async () => {
    const f = mockFetch({ text: 'a,b\n1,2\n' });
    assert.equal(await make(f).sanctions.checkCsv('chk_1'), 'a,b\n1,2\n');
    assert.equal(last(f).url, `${B}/v1/sanctions/checks/chk_1/results.csv`);
  });

  test('lists', async () => {
    const f = mockFetch({ body: { data: [] } });
    await make(f).sanctions.lists();
    assert.equal(last(f).url, `${B}/v1/sanctions/lists`);
  });
});

describe('monitoring', () => {
  test('list', async () => {
    const f = mockFetch({ body: { data: [] } });
    await make(f).monitoring.list();
    assert.equal(last(f).url, `${B}/v1/watches`);
    assert.equal(last(f).method, 'GET');
  });

  test('create a vehicle watch', async () => {
    const f = mockFetch({ status: 201, body: { data: { id: 'wch_1' } } });
    const r = await make(f).monitoring.create({ registration: 'AB12CDE', url: 'https://example.com/hook', daysBefore: [30, 7, 1] });
    assert.equal(r.data.id, 'wch_1');
    assert.equal(last(f).method, 'POST');
    assert.equal(last(f).url, `${B}/v1/watches`);
    assert.deepEqual(JSON.parse(last(f).body), { registration: 'AB12CDE', url: 'https://example.com/hook', daysBefore: [30, 7, 1] });
  });

  test('create a company watch with an email digest', async () => {
    const f = mockFetch({ status: 201, body: { data: {} } });
    await make(f).monitoring.create({ companyNumber: '00445790', emailDigest: true, events: ['company.filing'] });
    assert.deepEqual(JSON.parse(last(f).body), { companyNumber: '00445790', emailDigest: true, events: ['company.filing'] });
  });

  test('create a sanctions watch', async () => {
    const f = mockFetch({ status: 201, body: { data: {} } });
    await make(f).monitoring.create({ sanctions: { name: 'Example Trading Sanctioned LLC', type: 'entity' }, url: 'https://example.com/hook' });
    assert.equal(JSON.parse(last(f).body).sanctions.name, 'Example Trading Sanctioned LLC');
  });

  test('createMany', async () => {
    const f = mockFetch({ status: 201, body: { data: { created: [], errors: [] } } });
    await make(f).monitoring.createMany({ companyNumbers: ['00445790', 'SC123456'], url: 'https://example.com/hook', emailDigest: true });
    assert.equal(last(f).url, `${B}/v1/watches/bulk`);
    assert.deepEqual(JSON.parse(last(f).body), { companyNumbers: ['00445790', 'SC123456'], url: 'https://example.com/hook', emailDigest: true });
  });

  test('delete resolves to null on 204', async () => {
    const f = mockFetch({ status: 204 });
    assert.equal(await make(f).monitoring.delete('wch_1'), null);
    assert.equal(last(f).method, 'DELETE');
    assert.equal(last(f).url, `${B}/v1/watches/wch_1`);
  });

  test('testEvent', async () => {
    const f = mockFetch({ body: { data: { ok: true } } });
    const r = await make(f).monitoring.testEvent({ url: 'https://example.com/hook', type: 'company.filing' });
    assert.equal(r.data.ok, true);
    assert.equal(last(f).url, `${B}/v1/watches/test-event`);
    assert.deepEqual(JSON.parse(last(f).body), { url: 'https://example.com/hook', type: 'company.filing' });
  });
});

describe('location', () => {
  test('postcode', async () => {
    const f = mockFetch({ body: { data: {} } });
    await make(f).location.postcode('SW1A 1AA', { include: ['areas', 'flood'], schools: 3, phase: 'primary' });
    const u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/postcodes/SW1A%201AA');
    assert.equal(u.searchParams.get('include'), 'areas,flood');
    assert.equal(u.searchParams.get('schools'), '3');
    assert.equal(u.searchParams.get('phase'), 'primary');
  });

  test('fuelNearest by postcode and by coordinates', async () => {
    const f = mockFetch({ body: { data: {} } });
    const v = make(f);
    await v.location.fuelNearest({ postcode: 'SW1A 1AA', fuel: 'E10', radius: 5, sort: 'price', limit: 3 });
    let u = new URL(last(f).url);
    assert.equal(u.pathname, '/v1/fuel/nearest');
    assert.deepEqual(Object.fromEntries(u.searchParams), { postcode: 'SW1A 1AA', fuel: 'E10', radius: '5', sort: 'price', limit: '3' });
    await v.location.fuelNearest({ lat: 51.5, lng: -0.14 });
    u = new URL(last(f).url);
    assert.deepEqual(Object.fromEntries(u.searchParams), { lat: '51.5', lng: '-0.14' });
  });

  test('fuelStation and fuelHistory', async () => {
    const f = mockFetch({ body: { data: {} } });
    const v = make(f);
    await v.location.fuelStation('abc123');
    assert.equal(last(f).url, `${B}/v1/fuel/stations/abc123`);
    await v.location.fuelHistory('abc123', { days: 14 });
    assert.equal(last(f).url, `${B}/v1/fuel/stations/abc123/history?days=14`);
  });
});

describe('account and status', () => {
  test('account', async () => {
    const f = mockFetch({ body: { data: { webhookSecret: 'whsec_x' } } });
    assert.equal((await make(f).account()).data.webhookSecret, 'whsec_x');
    assert.equal(last(f).url, `${B}/v1/account`);
  });

  test('status', async () => {
    const f = mockFetch({ body: { data: { api: 'operational' } } });
    assert.equal((await make(f).status()).data.api, 'operational');
    assert.equal(last(f).url, `${B}/v1/status`);
  });
});

describe('errors', () => {
  test('maps an error response to VardicApiError with the request id', async () => {
    const f = mockFetch({ status: 404, headers: { 'x-request-id': 'req_9' }, body: { error: { code: 'vehicle_not_found', message: 'No vehicle found.' }, meta: { requestId: 'req_body' } } });
    await assert.rejects(make(f).vehicle.get('ZZ99ZZZ'), (e) => {
      assert.ok(e instanceof VardicApiError);
      assert.ok(e instanceof Error);
      assert.equal(e.name, 'VardicApiError');
      assert.equal(e.status, 404);
      assert.equal(e.code, 'vehicle_not_found');
      assert.equal(e.message, 'No vehicle found.');
      assert.equal(e.requestId, 'req_9');
      assert.equal(e.body.error.code, 'vehicle_not_found');
      return true;
    });
    assert.equal(f.calls.length, 1);
  });

  test('falls back to meta.requestId and to http_error for a non-JSON body', async () => {
    const f1 = mockFetch({ status: 400, body: { error: { code: 'invalid_query', message: 'x' }, meta: { requestId: 'req_body' } } });
    await assert.rejects(make(f1).business.search('a'), (e) => e.requestId === 'req_body');
    const f2 = mockFetch({ status: 500, invalidJson: true });
    await assert.rejects(make(f2).account(), (e) => e.code === 'http_error' && e.message === 'HTTP 500' && e.requestId === null);
  });

  test('does not retry 400, 401, 404', async () => {
    for (const status of [400, 401, 404]) {
      const f = mockFetch({ status, body: { error: { code: 'x', message: 'm' } } });
      await assert.rejects(make(f).account(), (e) => e.status === status);
      assert.equal(f.calls.length, 1);
    }
  });

  test('a response that is not JSON on success throws invalid_response', async () => {
    const f = mockFetch({ status: 200, invalidJson: true });
    await assert.rejects(make(f).account(), (e) => e.code === 'invalid_response');
  });

  test('network failure becomes network_error and is not retried', async () => {
    const f = mockFetch(new TypeError('fetch failed'));
    await assert.rejects(make(f).account(), (e) => e instanceof VardicApiError && e.status === 0 && e.code === 'network_error' && /fetch failed/.test(e.message));
    assert.equal(f.calls.length, 1);
  });
});

describe('retries', () => {
  test('retries a 429 and a 503, honouring Retry-After, then succeeds', async () => {
    const f = mockFetch(
      { status: 429, headers: { 'retry-after': '0' }, body: { error: { code: 'rate_limited', message: 'slow down' } } },
      { status: 503, headers: { 'retry-after': '0' }, body: { error: { code: 'upstream_unavailable', message: 'down' } } },
      { body: { data: { ok: true } } },
    );
    const r = await make(f).account();
    assert.deepEqual(r, { data: { ok: true } });
    assert.equal(f.calls.length, 3);
  });

  test('gives up after two retries and throws the last error', async () => {
    const f = mockFetch({ status: 503, headers: { 'retry-after': '0' }, body: { error: { code: 'upstream_unavailable', message: 'down' } } });
    await assert.rejects(make(f).account(), (e) => e.status === 503 && e.code === 'upstream_unavailable' && e.retryAfter === 0);
    assert.equal(f.calls.length, 3);
  });

  test('maxRetries 0 turns retries off', async () => {
    const f = mockFetch({ status: 429, headers: { 'retry-after': '0' }, body: { error: { code: 'rate_limited', message: 'x' } } });
    await assert.rejects(make(f, { maxRetries: 0 }).account(), (e) => e.code === 'rate_limited');
    assert.equal(f.calls.length, 1);
  });

  test('does not retry quota_exceeded', async () => {
    const f = mockFetch({ status: 429, headers: { 'retry-after': '0' }, body: { error: { code: 'quota_exceeded', message: 'used all' } } });
    await assert.rejects(make(f).vehicle.get('AB12CDE'), (e) => e.code === 'quota_exceeded');
    assert.equal(f.calls.length, 1);
  });

  test('does not wait for a Retry-After above 30 seconds', async () => {
    const f = mockFetch({ status: 503, headers: { 'retry-after': '120' }, body: { error: { code: 'upstream_unavailable', message: 'down' } } });
    await assert.rejects(make(f).account(), (e) => e.retryAfter === 120);
    assert.equal(f.calls.length, 1);
  });

  test('waits for Retry-After before retrying', async () => {
    const f = mockFetch({ status: 429, headers: { 'retry-after': '1' }, body: { error: { code: 'rate_limited', message: 'x' } } }, { body: {} });
    const t0 = Date.now();
    await make(f).account();
    assert.ok(Date.now() - t0 >= 900);
  });

  test('understands a Retry-After date', async () => {
    const date = new Date(Date.now() - 5000).toUTCString();
    const f = mockFetch({ status: 429, headers: { 'retry-after': date }, body: { error: { code: 'rate_limited', message: 'x' } } }, { body: {} });
    await make(f).account();
    assert.equal(f.calls.length, 2);
  });

  test('retries a POST with the same body', async () => {
    const f = mockFetch({ status: 429, headers: { 'retry-after': '0' }, body: { error: { code: 'rate_limited', message: 'x' } } }, { body: { data: {} } });
    await make(f).sanctions.screen({ name: 'Example Trading Sanctioned LLC' });
    assert.equal(f.calls.length, 2);
    assert.equal(f.calls[0].body, f.calls[1].body);
  });
});
