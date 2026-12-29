// Petit dépôt de données : deux fichiers JSON dans le stockage privé Vercel Blob (gestion-inventaire).
//   stock.json : { "<clé de carte>": { d: écart de quantité, m: prix manuel, t: date } }
//   admin.json : { ini, sel, hash, secret }  (jamais envoyé au navigateur)
// En essai local (DEPOT_LOCAL=dossier), les fichiers sont sur le disque.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { readFile, writeFile } from 'node:fs/promises';
const LOCAL = process.env.VERCEL ? '' : process.env.DEPOT_LOCAL;

export async function lire(nom) {
  if (LOCAL) { try { return { val: JSON.parse(await readFile(`${LOCAL}/${nom}`, 'utf8')) }; } catch (e) { if (e.code === 'ENOENT') return { val: null }; throw e; } }
  const r = await get(nom, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return { val: null };
  return { val: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag };
}
async function ecrire(nom, val, etag) {
  const txt = JSON.stringify(val);
  if (LOCAL) return writeFile(`${LOCAL}/${nom}`, txt);
  // Première écriture : pas d'écrasement permis. Ensuite : seulement si personne n'a écrit entre-temps.
  await put(nom, txt, { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) });
}
/** Lit, transforme et réécrit; recommence si un autre appareil a enregistré en même temps. */
export async function modifier(nom, fn) {
  for (let essai = 0; ; essai++) {
    const { val, etag } = await lire(nom), neuf = await fn(val);
    if (neuf === undefined) return val;
    try { await ecrire(nom, neuf, etag); return neuf; }
    catch (e) { const conflit = e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message); if (!conflit || essai >= 4) throw e; await new Promise(r => setTimeout(r, 80 * (essai + 1))); }
  }
}
