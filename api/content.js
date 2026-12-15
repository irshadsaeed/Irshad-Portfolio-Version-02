import { getContent, send } from './_lib/core.js';

export default async function handler(req, res) {
  try {
    const c = await getContent();
    res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=300');
    send(res, 200, { projects: c.projects.filter((p) => p.visible !== false), settings: c.settings, updatedAt: c.updatedAt });
  } catch (e) {
    send(res, 500, { error: 'Could not load content' });
  }
}
