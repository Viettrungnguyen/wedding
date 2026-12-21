import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { InputError, validate } from './rsvp.mjs';
import { createSheetsWriter } from './rsvp-sheets.mjs';

export function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(JSON.stringify(body));
}

// Limits and deduplication are scoped to one running instance.
export function createRsvpHandler({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = Date.now,
  requestProtocol = () => 'http',
  proxyHeader = env.TRUST_PROXY === 'true' ? 'x-forwarded-for' : null,
} = {}) {
  const submissions = new Map();
  const limits = new Map();
  let total = { start: now(), count: 0 };
  const siteOrigin = env.SITE_ORIGIN ? new URL(env.SITE_ORIGIN).origin : null;
  const writeRsvp = createSheetsWriter(env, { fetchImpl, now });

  return async function handleRsvp(req, res) {
    try {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'Chỉ hỗ trợ gửi biểu mẫu.' }, { Allow: 'POST' });
      const origin = req.headers.origin;
      const allowed = siteOrigin || `${requestProtocol(req)}://${req.headers.host}`;
      if (req.headers['sec-fetch-site'] === 'cross-site' || (origin && origin !== allowed)) {
        return sendJson(res, 403, { error: 'Vui lòng gửi từ trang thiệp cưới.' });
      }
      if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return sendJson(res, 415, { error: 'Định dạng gửi không hợp lệ.' });
      }
      const timestamp = now();
      for (const [ip, value] of limits) if (timestamp - value.start >= 600_000) limits.delete(ip);
      const forwarded = proxyHeader && req.headers[proxyHeader]?.split(',').at(-1).trim();
      const ip = isIP(forwarded || '') ? forwarded : req.socket.remoteAddress;
      const limit = limits.get(ip) || { start: timestamp, count: 0 };
      if (timestamp - total.start >= 600_000) total = { start: timestamp, count: 0 };
      if (limit.count >= 10 || total.count >= 100 || limits.size >= 5000) {
        return sendJson(res, 429, { error: 'Bạn đã gửi nhiều lần. Vui lòng thử lại sau ít phút.' }, { 'Retry-After': '600' });
      }
      limit.count++; total.count++; limits.set(ip, limit);

      const chunks = [];
      let bytes = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length;
        if (bytes > 12_000) {
          req.resume();
          throw new InputError('Nội dung gửi quá dài.', 413);
        }
        chunks.push(chunk);
      }
      // Decode once so UTF-8 characters split across chunks stay intact.
      let input;
      try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new InputError('Nội dung gửi không hợp lệ.'); }
      if (typeof input?.website !== 'string' || input.website !== '') {
        throw new InputError('Không thể gửi biểu mẫu. Vui lòng tải lại trang.');
      }
      if (typeof input.requestId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(input.requestId)) {
        throw new InputError('Mã phản hồi không hợp lệ. Vui lòng tải lại trang.');
      }
      const data = validate(input);
      const hash = createHash('sha256').update(JSON.stringify(data)).digest('hex');
      for (const [key, entry] of submissions) if (timestamp - entry.created >= 3_600_000) submissions.delete(key);
      const previous = submissions.get(input.requestId);
      if (previous && previous.hash !== hash) throw new InputError('Nội dung phản hồi đã thay đổi. Vui lòng tải lại trang.');
      if (previous) {
        const result = await previous.promise;
        return sendJson(res, result.status, result.body);
      }
      if (!writeRsvp) {
        return sendJson(res, 503, { error: 'Chưa thể nhận phản hồi lúc này. Vui lòng thử lại sau.' });
      }
      if (submissions.size >= 1000) return sendJson(res, 503, { error: 'Hệ thống đang bận. Vui lòng thử lại sau.' });

      const delivery = (async () => {
        try {
          await writeRsvp(data, input.requestId);
          return { status: 200, body: { ok: true } };
        } catch {
          // Storage errors can contain credentials or guest details.
          return { status: 502, body: { error: 'Chưa xác nhận được việc gửi. Vui lòng thử lại sau ít phút.' } };
        }
      })();
      submissions.set(input.requestId, { hash, created: timestamp, promise: delivery });
      const result = await delivery;
      if (result.status !== 200) submissions.delete(input.requestId);
      return sendJson(res, result.status, result.body);
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      const status = error instanceof InputError ? error.status : 500;
      return sendJson(res, status, {
        error: error instanceof InputError ? error.message : 'Không thể xử lý yêu cầu lúc này.',
      });
    }
  };
}
