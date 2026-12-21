import { createRsvpHandler } from '../lib/rsvp-handler.mjs';

export default createRsvpHandler({
  requestProtocol: req => req.headers['x-forwarded-proto'] === 'http' ? 'http' : 'https',
  proxyHeader: 'x-vercel-forwarded-for',
});
