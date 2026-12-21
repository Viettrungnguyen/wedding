import { createRsvpHandler, sendJson } from './lib/rsvp-handler.mjs';
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const MIME = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml',
  mp3: 'audio/mpeg', m4a: 'audio/mp4',
};

export function createWeddingServer(options) {
  const rsvp = createRsvpHandler(options);

  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/api/rsvp') return await rsvp(req, res);
      if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' });
      const asset = path === '/' || path === '/index.html' ? 'index.html' : path.slice(1);
      if (asset !== 'index.html' && !/^music\.(mp3|m4a)$/.test(asset) &&
          !/^(?:css\/[\w-]+\.css|js\/[\w-]+\.js|assets\/[\w-]+\.(?:png|jpe?g|webp|svg))$/.test(asset)) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      const file = await realpath(join(ROOT, asset));
      if (!file.startsWith(ROOT + sep)) return sendJson(res, 404, { error: 'Not found' });
      const contents = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[asset.split('.').pop()],
        'Content-Length': contents.length, 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : contents);
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      const status = error.code === 'ENOENT' ? 404 : 500;
      sendJson(res, status, { error: 'Không thể xử lý yêu cầu lúc này.' });
    }
  });
  server.requestTimeout = 15_000;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8080);
  createWeddingServer().listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log(`Thiệp cưới đang chạy tại http://localhost:${port}`);
    if (!process.env.GOOGLE_SHEETS_WEBHOOK_URL || !process.env.GOOGLE_SHEETS_WEBHOOK_SECRET) {
      console.log('RSVP chưa kết nối: cần điền URL và khóa Apps Script trong .env.');
    }
  });
}
