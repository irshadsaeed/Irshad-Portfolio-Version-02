import { Redis } from '@upstash/redis';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const redis = url && token ? new Redis({ url, token }) : null;

const KEY = 'portfolio:content';

export const DEFAULT_SETTINGS = {
  stats: { projects: 50, years: 5, clients: 30 },
  cvUrl: 'assets/cv/Irshad_Ullah_Full_Stack_Developer.pdf',
  roles: ['Full Stack Developer', 'Laravel Expert', 'React Developer', 'API Architect', 'E-Commerce Specialist'],
  categories: ['Marketplace', 'SaaS', 'E-Commerce', 'Business', 'Web App', 'Portfolio', 'Prestashop Module'],
};

function seed() {
  const file = path.join(process.cwd(), 'data', 'seed.json');
  const s = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { projects: s.projects, settings: DEFAULT_SETTINGS, updatedAt: null };
}

export async function getContent() {
  if (redis) {
    const c = await redis.get(KEY);
    if (c) return { ...c, settings: { ...DEFAULT_SETTINGS, ...(c.settings || {}) } };
  }
  return seed();
}

export async function saveContent(c) {
  if (!redis) throw new Error('Database not connected. Add Upstash Redis in Vercel → Storage.');
  c.updatedAt = new Date().toISOString();
  await redis.set(KEY, c);
  return c;
}

/* ── auth: signed, expiring token in an HttpOnly cookie ── */
const secret = () => process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || '';
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('hex');

export function makeToken() {
  const exp = String(Date.now() + 1000 * 60 * 60 * 12);
  return `${exp}.${sign(exp)}`;
}
export function isAuthed(req) {
  if (!secret()) return false;
  const m = /(?:^|;\s*)admin_token=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
export function checkPassword(pw) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || typeof pw !== 'string') return false;
  const a = crypto.createHash('sha256').update(pw).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export const send = (res, code, data) => { res.status(code).setHeader('Content-Type', 'application/json'); res.send(JSON.stringify(data)); };
export const ip = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
export const today = () => new Date().toISOString().slice(0, 10);

/* basic cleaning so stored text is always plain strings of sane length */
const str = (v, n = 500) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const safeUrl = (v) => { const s = str(v, 600); return /^(https?:\/\/|\/|images\/|assets\/)/i.test(s) ? s : ''; };
export function cleanProject(p, i) {
  return {
    id: str(p.id, 40) || 'p' + Date.now().toString(36) + i,
    title: str(p.title, 140) || 'Untitled project',
    category: str(p.category, 60) || 'Web App',
    label: str(p.label, 40),
    description: str(p.description, 900),
    image: safeUrl(p.image),
    live: safeUrl(p.live),
    github: safeUrl(p.github),
    badge: str(p.badge, 24),
    featured: !!p.featured,
    visible: p.visible !== false,
    tech: Array.isArray(p.tech) ? p.tech.map((t) => str(t, 40)).filter(Boolean).slice(0, 20) : [],
  };
}
export function cleanSettings(s = {}) {
  const n = (v, d) => Math.max(0, Math.min(100000, parseInt(v, 10) || d));
  return {
    stats: { projects: n(s.stats?.projects, 50), years: n(s.stats?.years, 5), clients: n(s.stats?.clients, 30) },
    cvUrl: safeUrl(s.cvUrl) || DEFAULT_SETTINGS.cvUrl,
    roles: Array.isArray(s.roles) ? s.roles.map((r) => str(r, 60)).filter(Boolean).slice(0, 10) : DEFAULT_SETTINGS.roles,
    categories: Array.isArray(s.categories) ? s.categories.map((r) => str(r, 60)).filter(Boolean).slice(0, 20) : DEFAULT_SETTINGS.categories,
  };
}
