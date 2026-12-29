// GET : état · POST {action: "activer"|"entrer"|"sortir"}
import { INI, admin, bloque, connecte, echec, egal, empreinte, hacher, ip, json, memeSite, nouvelAdmin, reussi, temoin, temoinVide } from '../lib/acces.js';
import { modifier } from '../lib/depot.js';
export async function GET(req) { return json({ active: !!(await admin(true)), connecte: await connecte(req) }); }
export async function POST(req) {
  if (!memeSite(req)) return json({ erreur: 'Requête refusée.' }, 403);
  const c = await req.json().catch(() => null); if (!c) return json({ erreur: 'Requête invalide.' }, 400);
  if (c.action === 'sortir') return json({ ok: true }, 200, { 'Set-Cookie': temoinVide });
  const k = ip(req); if (bloque(k)) return json({ erreur: "Trop d'essais. Réessaie dans 15 minutes." }, 429);
  const mdp = String(c.mdp || '').slice(0, 200);
  if (c.action === 'activer') {
    if (await admin(true)) return json({ erreur: 'La gestion est déjà activée. Entre ton mot de passe.' }, 409);
    if (!egal(empreinte(c.code || ''), INI)) { echec(k); return json({ erreur: "Lien d'activation invalide." }, 403); }
    if (mdp.length < 10) return json({ erreur: 'Le mot de passe doit avoir au moins 10 caractères.' }, 400);
    const neuf = await nouvelAdmin(mdp); let fait = false;
    await modifier('admin.json', v => { if (v && v.ini === INI) { fait = false; return undefined; } fait = true; return neuf; });
    if (!fait) return json({ erreur: 'La gestion est déjà activée. Entre ton mot de passe.' }, 409);
    await admin(true); return json({ ok: true }, 200, { 'Set-Cookie': temoin(neuf) });
  }
  if (c.action === 'entrer') {
    const a = await admin(); if (!a) return json({ erreur: "La gestion n'est pas encore activée." }, 409);
    if (!egal(await hacher(mdp, a.sel), a.hash)) { echec(k); await new Promise(r => setTimeout(r, 600)); return json({ erreur: 'Mot de passe incorrect.' }, 401); }
    reussi(k); return json({ ok: true }, 200, { 'Set-Cookie': temoin(a) });
  }
  return json({ erreur: 'Action inconnue.' }, 400);
}
