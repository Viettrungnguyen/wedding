import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { createWeddingServer } from '../server.mjs';

const env = {
  GOOGLE_SHEETS_WEBHOOK_URL: 'https://script.google.com/macros/s/RSVP-test/exec',
  GOOGLE_SHEETS_WEBHOOK_SECRET: 'test-secret',
};
const saved = init => Response.json({ ok: true, requestId: JSON.parse(init.body).row[1] });
const payload = (overrides = {}) => ({ requestId: randomUUID(), name: 'Nguyễn Văn An',
  phone: '0901234567', side: 'Nhà Trai', attendance: 'Có', guests: '2',
  events: ['Lễ Thành Hôn (09:00 ngày 17/01)'], message: 'Chúc hai bạn hạnh phúc ❤️', website: '', ...overrides });

// Exercise the real HTTP handler with Node streams without binding a local port.
async function invoke(handler, target, init = {}, chunks) {
  const targetUrl = new URL(target);
  const req = Readable.from(chunks || [Buffer.from(init.body || '')]);
  req.method = init.method || 'GET';
  req.url = targetUrl.pathname;
  req.headers = Object.fromEntries(new Headers({ host: targetUrl.host, ...init.headers }));
  req.socket = { remoteAddress: '127.0.0.1' };
  let status = 200;
  let headers = {};
  let contents;
  const res = { headersSent: false, destroyed: false,
    writeHead(code, values) { status = code; headers = values; this.headersSent = true; },
    end(body) { contents = body; },
  };
  await handler(req, res);
  return new Response(init.method === 'HEAD' ? null : contents, { status, headers });
}

async function setup(t, options = {}) {
  const calls = [];
  const server = createWeddingServer({ env,
    now: () => Date.parse('2027-01-17T03:30:00Z'), fetchImpl: async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return saved(init);
  }, ...options });
  const url = 'http://localhost:8080';
  const handler = server.listeners('request')[0];
  const localFetch = (target, init, chunks) => invoke(handler, target, init, chunks);
  const post = (data = payload(), headers = {}) => localFetch(url + '/api/rsvp', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
  });
  return { server, url, post, calls, localFetch };
}

test('passes all RSVP fields to Apps Script with the server-side secret', async t => {
  const { post, calls } = await setup(t);
  const data = payload({ message: '=1+1\nChúc mừng ❤️' });
  const response = await post(data);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.equal(String(call.url), env.GOOGLE_SHEETS_WEBHOOK_URL);
  assert.equal(call.headers['Content-Type'], 'application/json');
  assert.equal(call.body.secret, env.GOOGLE_SHEETS_WEBHOOK_SECRET);
  assert.deepEqual(call.body.row, [
    '2027-01-17 10:30:00', data.requestId, data.name, '0901234567', data.side, data.attendance,
    2, data.events[0], data.message,
  ]);
});

test('a decline always reports zero guests and no events', async t => {
  const { post, calls } = await setup(t);
  assert.equal((await post(payload({ attendance: 'Không' }))).status, 200);
  assert.deepEqual(calls[0].body.row.slice(5, 8), ['Không', 0, '']);
});

test('concurrent and subsequent retries with the same ID deliver once', async t => {
  let count = 0;
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  const { post } = await setup(t, { fetchImpl: async (_url, init) => {
    count++; await wait; return saved(init);
  } });
  const data = payload();
  const first = post(data);
  const second = post(data);
  release();
  const results = await Promise.all([first, second]);
  assert.deepEqual(results.map(response => response.status), [200, 200]);
  assert.equal((await post(data)).status, 200);
  assert.equal(count, 1);
  assert.equal((await post({ ...data, name: 'Người khác' })).status, 400);
  assert.equal(count, 1);
});

test('Sheets failures never return success or expose credentials; retries can recover', async t => {
  let failure = true;
  const { post } = await setup(t, { fetchImpl: async (_url, init) => {
    if (failure) throw new Error('script.google.com test-secret');
    return saved(init);
  } });
  const data = payload();
  const response = await post(data);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /test-secret|script.google.com/);
  failure = false;
  assert.equal((await post(data)).status, 200);
});

test('Apps Script must confirm the same response ID', async t => {
  for (const reply of [() => Response.json({ ok: false }),
    () => new Response('Bad gateway'), () => Response.json({ ok: true, requestId: 'another-id' })]) {
    const { post } = await setup(t, { fetchImpl: async () => reply() });
    assert.equal((await post()).status, 502);
  }
});

test('missing configuration reports unavailable', async t => {
  const { post, calls } = await setup(t, { env: {} });
  assert.equal((await post()).status, 503);
  assert.equal(calls.length, 0);
});

test('invalid input and honeypot submissions cannot write to Sheets', async t => {
  const { post, calls } = await setup(t);
  for (const data of [null, payload({ name: '  ' }), payload({ name: 'An\nKhách: B' }),
    payload({ events: [] }), payload({ events: ['Sự kiện lạ'] }), payload({ guests: '999' }),
    payload({ message: 'x'.repeat(1001) }), payload({ website: 'spam' }), payload({ requestId: 'invalid' })]) {
    assert.equal((await post(data)).status, 400);
  }
  assert.equal(calls.length, 0);
});

test('rejects cross-site requests and unsupported methods or content', async t => {
  const { url, post, calls, localFetch } = await setup(t);
  assert.equal((await post(payload(), { Origin: 'https://other.example' })).status, 403);
  assert.equal((await post(payload(), { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await post(payload(), { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await localFetch(url + '/api/rsvp')).status, 405);
  const bad = await localFetch(url + '/api/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(bad.status, 400);
  assert.equal((await post(payload({ message: 'x'.repeat(13000) }))).status, 413);
  assert.equal(calls.length, 0);
});

test('allows the configured HTTPS public origin behind a proxy', async t => {
  const { post } = await setup(t, { env: { ...env, SITE_ORIGIN: 'https://wedding.example' } });
  assert.equal((await post(payload(), { Origin: 'https://wedding.example' })).status, 200);
});

test('Vercel function accepts its HTTPS host and limits requests by the platform IP', async t => {
  const settings = [...Object.keys(env), 'SITE_ORIGIN'];
  const previous = settings.map(key => [key, process.env[key]]);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  delete process.env.SITE_ORIGIN;
  const sheets = t.mock.method(globalThis, 'fetch', async (_url, init) => saved(init));
  const { default: handler } = await import('../api/rsvp.mjs');
  const origin = 'https://wedding-example.vercel.app';
  const post = (headers = {}) => invoke(handler, origin + '/api/rsvp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, 'x-vercel-forwarded-for': '192.0.2.1', ...headers },
    body: JSON.stringify(payload()),
  });
  assert.equal((await post({ Origin: 'https://other.example' })).status, 403);
  assert.equal((await invoke(handler, origin + '/api/rsvp')).status, 405);
  for (let i = 0; i < 10; i++) assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 429);
  assert.equal((await post({ 'x-vercel-forwarded-for': '192.0.2.2' })).status, 200);
  assert.equal(sheets.mock.callCount(), 11);
});

test('limits repeated requests and ignores untrusted forwarding headers', async t => {
  const { post } = await setup(t);
  for (let i = 0; i < 10; i++) assert.equal((await post(payload(), { 'X-Forwarded-For': `192.0.2.${i}` })).status, 200);
  const response = await post();
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '600');
});

test('serves public assets while keeping secrets and backend source private', async t => {
  const { url, localFetch } = await setup(t);
  for (const path of ['/', '/js/app.js', '/css/style.css', '/assets/wedding-hero.webp']) {
    assert.equal((await localFetch(url + path)).status, 200, path);
  }
  for (const path of ['/.env', '/.env.example', '/server.mjs', '/package.json', '/test/rsvp.test.mjs', '/.git/config', '/assets/../server.mjs']) {
    assert.equal((await localFetch(url + path)).status, 404, path);
  }
  const head = await localFetch(url + '/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

test('preserves Vietnamese text when UTF-8 bytes arrive in separate chunks', async t => {
  const { url, calls, localFetch } = await setup(t);
  const bytes = Buffer.from(JSON.stringify(payload()));
  const split = bytes.indexOf(Buffer.from('ễ')) + 1;
  const response = await localFetch(url + '/api/rsvp', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
  }, [bytes.subarray(0, split), bytes.subarray(split)]);
  assert.equal(response.status, 200);
  assert.equal(calls[0].body.row[2], 'Nguyễn Văn An');
});
