// Accès à la gestion : mot de passe haché (scrypt), session signée dans un témoin HttpOnly.
import { scrypt, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { lire } from './depot.js';
const sc = promisify(scrypt), JOURS = 30, NOM = 'ltm_gestion';
// Empreinte du code d'activation à usage unique. Mot de passe oublié : en générer un nouveau et remplacer cette empreinte.
export const INI = process.env.VERCEL ? '253d1ab1fe214a1b07d2f637423f09572a7e70b2cbb8d24e267c3ddb80db106c' : (process.env.INI_TEST || '253d1ab1fe214a1b07d2f637423f09572a7e70b2cbb8d24e267c3ddb80db106c');
export const egal = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const empreinte = s => createHash('sha256').update(String(s)).digest('hex');
export async function hacher(mdp, sel) { return (await sc(String(mdp).normalize('NFC'), sel, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })).toString('hex'); }
export async function nouvelAdmin(mdp) { const sel = randomBytes(16).toString('hex'); return { ini: INI, sel, hash: await hacher(mdp, sel), secret: randomBytes(32).toString('hex') }; }

let cache = null, quand = 0;
export async function admin(frais) { if (frais || !cache || Date.now() - quand > 30000) { cache = (await lire('admin.json')).val; quand = Date.now(); } return cache && cache.ini === INI ? cache : null; }

const signer = (exp, a) => createHmac('sha256', a.secret).update(String(exp)).digest('hex');
export const temoin = a => { const exp = Date.now() + JOURS * 864e5; return `${NOM}=${exp}.${signer(exp, a)}; Path=/api; Max-Age=${JOURS * 86400}; HttpOnly; Secure; SameSite=Strict`; };
export const temoinVide = `${NOM}=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
export async function connecte(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${NOM}=(\\d+)\\.([0-9a-f]{64})`)); if (!m || +m[1] < Date.now()) return false;
  const a = await admin(); return !!a && egal(m[2], signer(m[1], a));
}
/** Refuse les requêtes venues d'un autre site. */
export const memeSite = req => { const o = req.headers.get('origin'); try { return !!o && new URL(o).host === req.headers.get('host') && /^application\/json/.test(req.headers.get('content-type') || ''); } catch { return false; } };
export const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });

// Frein aux essais de mot de passe : 8 échecs par adresse, puis 15 minutes d'attente.
const echecs = new Map();
export const ip = req => (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '?').split(',')[0].trim();
export const bloque = k => { const e = echecs.get(k); if (e && Date.now() > e.fin) { echecs.delete(k); return false; } return !!e && e.n >= 8; };
export const echec = k => { const e = echecs.get(k) || { n: 0 }; e.n++; e.fin = Date.now() + 9e5; echecs.set(k, e); if (echecs.size > 5000) echecs.delete(echecs.keys().next().value); };
export const reussi = k => echecs.delete(k);
