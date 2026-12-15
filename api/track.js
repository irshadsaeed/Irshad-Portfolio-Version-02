import { redis, send, today, readJson } from './_lib/core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST' || !redis) return send(res, 200, { ok: true });
  try {
    let b = {}; try { b = await readJson(req); } catch {}
    const d = today();
    const p = redis.pipeline();
    p.incr('views:total'); p.incr(`views:${d}`); p.expire(`views:${d}`, 60 * 60 * 24 * 120);
    if (b.project) p.hincrby('clicks:projects', String(b.project).slice(0, 40), 1);
    await p.exec();
  } catch {}
  send(res, 200, { ok: true });
}
