import { put } from '@vercel/blob';
import {
  redis, getContent, saveContent, isAuthed, checkPassword, makeToken,
  readJson, send, ip, cleanProject, cleanSettings,
} from './_lib/core.js';

const cookie = (v, age) =>
  `admin_token=${encodeURIComponent(v)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

export default async function handler(req, res) {
  const action = (req.query && req.query.action) || new URL(req.url, 'http://x').searchParams.get('action');
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (action === 'login') {
      if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
      if (!process.env.ADMIN_PASSWORD) return send(res, 500, { error: 'ADMIN_PASSWORD is not set in Vercel environment variables.' });
      if (redis) {
        const k = `rl:login:${ip(req)}`; const n = await redis.incr(k); if (n === 1) await redis.expire(k, 900);
        if (n > 8) return send(res, 429, { error: 'Too many attempts. Wait 15 minutes.' });
      }
      const { password } = await readJson(req);
      if (!checkPassword(password)) return send(res, 401, { error: 'Wrong password' });
      res.setHeader('Set-Cookie', cookie(makeToken(), 60 * 60 * 12));
      return send(res, 200, { ok: true });
    }
    if (action === 'logout') { res.setHeader('Set-Cookie', cookie('', 0)); return send(res, 200, { ok: true }); }

    if (!isAuthed(req)) return send(res, 401, { error: 'Not signed in' });

    switch (action) {
      case 'me':
        return send(res, 200, { ok: true, db: !!redis, blob: !!process.env.BLOB_READ_WRITE_TOKEN });

      case 'content': {
        if (req.method === 'GET') return send(res, 200, await getContent());
        if (req.method === 'PUT') {
          const b = await readJson(req);
          if (!Array.isArray(b.projects)) return send(res, 400, { error: 'Invalid data' });
          const saved = await saveContent({
            projects: b.projects.slice(0, 300).map(cleanProject),
            settings: cleanSettings(b.settings),
          });
          return send(res, 200, saved);
        }
        break;
      }

      case 'messages': {
        if (!redis) return send(res, 200, { messages: [] });
        const list = (await redis.lrange('portfolio:messages', 0, 499)) || [];
        if (req.method === 'GET') return send(res, 200, { messages: list });
        const b = await readJson(req);
        let next = list;
        if (req.method === 'DELETE') next = list.filter((m) => m.id !== b.id);
        if (req.method === 'PATCH') next = list.map((m) => (m.id === b.id || b.all ? { ...m, read: true } : m));
        const p = redis.pipeline(); p.del('portfolio:messages'); if (next.length) p.rpush('portfolio:messages', ...next); await p.exec();
        return send(res, 200, { messages: next });
      }

      case 'stats': {
        const days = [...Array(30)].map((_, i) => new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10));
        if (!redis) return send(res, 200, { total: 0, days: days.map((d) => ({ d, v: 0 })), clicks: {}, unread: 0, messages: 0 });
        const vals = await redis.mget(...days.map((d) => `views:${d}`));
        const [total, clicks, msgs] = await Promise.all([redis.get('views:total'), redis.hgetall('clicks:projects'), redis.lrange('portfolio:messages', 0, 499)]);
        return send(res, 200, {
          total: Number(total) || 0,
          days: days.map((d, i) => ({ d, v: Number(vals[i]) || 0 })),
          clicks: clicks || {},
          messages: (msgs || []).length,
          unread: (msgs || []).filter((m) => !m.read).length,
        });
      }

      case 'upload': {
        if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
        if (!process.env.BLOB_READ_WRITE_TOKEN) return send(res, 500, { error: 'File storage not connected. Add Vercel Blob in Vercel → Storage.' });
        const name = String(req.headers['x-filename'] || 'file').replace(/[^\w.\-]/g, '_').slice(0, 80);
        const type = String(req.headers['content-type'] || '');
        if (!/^(image\/(png|jpeg|webp|avif|gif)|application\/pdf)$/.test(type)) return send(res, 400, { error: 'Only images or PDF files' });
        const chunks = []; let size = 0;
        for await (const ch of req) { size += ch.length; if (size > 4.4e6) return send(res, 413, { error: 'File too large (max 4 MB)' }); chunks.push(ch); }
        const folder = type === 'application/pdf' ? 'cv' : 'projects';
        const blob = await put(`${folder}/${name}`, Buffer.concat(chunks), { access: 'public', contentType: type, addRandomSuffix: true });
        return send(res, 200, { url: blob.url });
      }
    }
    send(res, 404, { error: 'Unknown action' });
  } catch (e) {
    send(res, 500, { error: e.message || 'Server error' });
  }
}
