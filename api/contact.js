import { redis, readJson, send, ip } from './_lib/core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  try {
    const b = await readJson(req);
    if (b.website) return send(res, 200, { ok: true }); // honeypot: bots fill hidden field
    const name = String(b.name || '').trim().slice(0, 100);
    const email = String(b.email || '').trim().slice(0, 150);
    const subject = String(b.subject || '').trim().slice(0, 200);
    const message = String(b.message || '').trim().slice(0, 4000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2)
      return send(res, 400, { error: 'Please enter your name, a valid email and a message.' });
    if (!redis) return send(res, 503, { error: 'Messages are not available right now. Please email me directly.' });
    const rl = `rl:contact:${ip(req)}`;
    const n = await redis.incr(rl); if (n === 1) await redis.expire(rl, 3600);
    if (n > 5) return send(res, 429, { error: 'Too many messages. Please try again later.' });
    const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, email, subject, message, date: new Date().toISOString(), read: false };
    await redis.lpush('portfolio:messages', msg);
    await redis.ltrim('portfolio:messages', 0, 499);
    send(res, 200, { ok: true });
  } catch (e) {
    send(res, 500, { error: 'Could not send message' });
  }
}
