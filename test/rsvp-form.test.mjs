import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';

const source = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');

// Minimal form controls let us exercise the actual submit handler without a browser.
function formFixture(fetchImpl) {
  const control = (value = '') => ({ value, disabled: false, checked: true,
    handlers: {}, addEventListener(type, handler) { this.handlers[type] = handler; },
    focus() { this.focused = true; } });
  const name = control('Nguyễn Văn An');
  const phone = control('0901234567');
  const message = control('Chúc mừng ❤️');
  const website = control();
  const guests = control('2');
  const attendance = control('Có');
  const side = control('Nhà Gái');
  const events = [control('Lễ Thành Hôn (10h30 ngày 17/01)')];
  const label = { textContent: 'Gửi Xác Nhận Tham Dự' };
  const button = { ...control(), querySelector: () => label };
  const status = { textContent: '', dataset: {} };
  const form = { ...control(), action: 'http://localhost/api/rsvp', resetCount: 0,
    elements: [name, phone, message, website, guests, attendance, side, ...events, button],
    querySelector(selector) {
      if (selector.includes('button')) return button;
      return selector.includes('attendance') ? attendance : side;
    },
    querySelectorAll(selector) { return selector.includes('rsvp-event') ? events : [attendance]; },
    setAttribute() {}, removeAttribute() {},
    reset() { this.resetCount++; name.value = ''; message.value = ''; attendance.value = 'Có'; },
  };
  const ids = { 'rsvp-form': form, 'rsvp-name': name, 'rsvp-phone': phone, 'rsvp-message': message,
    'rsvp-website': website, 'rsvp-guests': guests, 'rsvp-status': status };
  let celebrations = 0;
  const context = vm.createContext({ document: { addEventListener() {}, getElementById: id => ids[id] },
    window: {},
    crypto: webcrypto, AbortController, setTimeout, clearTimeout, fetch: fetchImpl,
    confetti() { celebrations++; } });
  vm.runInContext(source + '\ninitRsvp();', context);
  return { form, name, message, guests, events, attendance, button, status,
    celebrations: () => celebrations, submit: () => form.handlers.submit({ preventDefault() {} }) };
}

test('form locks while sending, retains data on failure, and reuses its ID on retry', async () => {
  const calls = [];
  let reply;
  const fixture = formFixture(async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Promise(resolve => { reply = resolve; });
  });
  const first = fixture.submit();
  assert.equal(fixture.button.disabled, true);
  assert.equal(fixture.status.dataset.state, 'pending');
  await fixture.submit();
  assert.equal(calls.length, 1, 'a second tap must not submit again');
  reply(Response.json({ error: 'Thử lại sau' }, { status: 502 }));
  await first;
  assert.equal(fixture.button.disabled, false);
  assert.equal(fixture.name.value, 'Nguyễn Văn An');
  assert.equal(fixture.message.value, 'Chúc mừng ❤️');
  assert.equal(fixture.form.resetCount, 0);
  assert.equal(fixture.status.dataset.state, 'error');
  assert.equal(fixture.celebrations(), 0);
  const retry = fixture.submit();
  assert.equal(calls[0].requestId, calls[1].requestId);
  assert.match(calls[0].requestId, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(calls[0].side, 'Nhà Gái');
  reply(Response.json({ ok: true }));
  await retry;
  assert.equal(fixture.status.dataset.state, 'success');
  assert.equal(fixture.form.resetCount, 1);
  assert.equal(fixture.celebrations(), 1);
});

test('changed content receives a new ID and a declined RSVP reports zero guests', async () => {
  const calls = [];
  const fixture = formFixture(async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return Response.json({ error: 'Thử lại' }, { status: 502 });
  });
  await fixture.submit();
  fixture.attendance.value = 'Không';
  fixture.attendance.handlers.change();
  assert.equal(fixture.guests.disabled, true);
  assert.equal(fixture.events[0].disabled, true);
  await fixture.submit();
  assert.notEqual(calls[0].requestId, calls[1].requestId);
  assert.equal(calls[1].guests, '0');
  assert.deepEqual(calls[1].events, []);
  assert.equal(fixture.guests.disabled, true, 'restore attendance-specific disabled state');
});

test('a blank name or no selected events never sends a request', async () => {
  let sends = 0;
  const fixture = formFixture(async () => { sends++; });
  fixture.name.value = '  ';
  await fixture.submit();
  assert.equal(fixture.status.dataset.state, 'error');
  fixture.name.value = 'An';
  fixture.events[0].checked = false;
  await fixture.submit();
  assert.equal(sends, 0);
  assert.equal(fixture.events[0].focused, true);
});

test('a static host HTML error cannot be mistaken for success', async () => {
  const fixture = formFixture(async () => new Response('<html>Not found</html>', { status: 404 }));
  await fixture.submit();
  assert.equal(fixture.status.dataset.state, 'error');
  assert.equal(fixture.form.resetCount, 0);
  assert.equal(fixture.button.disabled, false);
});
