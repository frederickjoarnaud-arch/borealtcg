// GET : ajustements lus par le site (public, gardés 15 s) · GET ?direct=1 : version immédiate, pour la gestion
// POST {cle, d?, m?} : enregistre un écart de quantité et/ou un prix manuel (connexion requise)
import { connecte, json, memeSite } from '../lib/acces.js';
import { lire, modifier } from '../lib/depot.js';
const CLE = /^[A-Za-z0-9_.-]{1,80}$/;
export async function GET(req) {
  const direct = new URL(req.url, 'http://x').searchParams.has('direct');
  if (direct && !(await connecte(req))) return json({ erreur: 'Connecte-toi.' }, 401);
  const v = (await lire('stock.json')).val || {};
  if (direct) return json(v);
  const pub = Object.fromEntries(Object.entries(v).map(([k, e]) => [k, { d: e.d, m: e.m }]));
  return json(pub, 200, { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Vercel-CDN-Cache-Control': 'max-age=15' });
}
export async function POST(req) {
  if (!memeSite(req)) return json({ erreur: 'Requête refusée.' }, 403);
  if (!(await connecte(req))) return json({ erreur: 'Session terminée. Entre ton mot de passe.' }, 401);
  const c = await req.json().catch(() => null);
  if (!c || !CLE.test(c.cle || '')) return json({ erreur: 'Carte invalide.' }, 400);
  if ('d' in c && !(Number.isInteger(c.d) && Math.abs(c.d) <= 999)) return json({ erreur: 'Quantité invalide.' }, 400);
  if ('m' in c && c.m !== null && !(typeof c.m === 'number' && c.m > 0 && c.m <= 100000)) return json({ erreur: 'Prix invalide.' }, 400);
  const neuf = await modifier('stock.json', v => {
    v = v || {}; const e = Object.hasOwn(v, c.cle) ? { ...v[c.cle] } : {};
    if ('d' in c) { if (c.d) e.d = c.d; else delete e.d; }
    if ('m' in c) { if (c.m) e.m = Math.round(c.m * 100) / 100; else delete e.m; }
    e.t = Date.now(); if (e.d || e.m) v[c.cle] = e; else delete v[c.cle]; return v;
  });
  return json({ ok: true, e: neuf[c.cle] || {} });
}
