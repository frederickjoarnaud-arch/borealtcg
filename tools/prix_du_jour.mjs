/* Mise à jour quotidienne des prix, pour toutes les cartes du site (lancée par .github/workflows/prix-du-jour.yml).
   Règle : prix = médiane des boutiques suivies; TCGplayer seulement si aucune boutique n'a la carte en stock.
   Sources : Snapcaster (boutiques canadiennes, cartes en stock), Card Kingdom (liste officielle), et, pour les cartes d'environ 10 $ et plus,
   lecture directe de Face to Face, 401 Games, Wizard's Tower, Hairy Tarantula et Game Knight. L'Imaginaire refuse la lecture automatique :
   on garde son dernier prix relevé à la main pendant 30 jours.
   Écrit site/data/store-prices.json (lu par le site), data/releve-prix.json (détail par boutique) et data/rapport-prix.json (résumé). */
import { readFile, writeFile } from 'node:fs/promises';
const lire = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch (e) { if (e.code === 'ENOENT' && d !== undefined) return d; throw e; } };
const UA = 'LaTableMythique/1.0 (+https://borealtcg.vercel.app)', USDCAD_TCG = 1.38, JOUR = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Toronto' });
const nap = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), dit = (...a) => console.log(((Date.now() - T0) / 1000 | 0) + 's', ...a);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), z = s => String(s || '').replace(/^0+/, '').toLowerCase();
const med = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const affiche = b => Math.max(.25, Math.ceil(b * 4) / 4 - .01), age = d => (new Date(JOUR) - new Date(d)) / 864e5;
async function api(u, o = {}, essais = 3) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(u, { ...o, headers: { 'User-Agent': UA, Accept: 'application/json', ...o.headers }, signal: AbortSignal.timeout(o.delai || 30000) });
      if (r.ok) return await r.json(); if (r.status === 429 && o.lent) { o.lent(+r.headers.get('retry-after') || 20); throw new Error('HTTP 429'); } if (r.status === 404 || r.status === 403) throw Object.assign(new Error('HTTP ' + r.status), { fin: true }); throw new Error('HTTP ' + r.status); }
    catch (e) { if (e.fin || i >= essais) throw e; await nap(/429/.test(e.message) ? 15000 * i : 3000 * i); }
  }
}
/* Rythme commun : une demande à la fois toutes les « pas » ms; on ralentit dès que le service le demande (429) */
let pas = 420, libre = 0, freins = 0; const rythme = async () => { const t = Math.max(Date.now(), libre); libre = t + pas; await nap(t - Date.now()); };
const lent = s => { if (Date.now() + s * 1000 > libre) { libre = Date.now() + Math.min(s, 90) * 1000; pas = Math.min(1500, pas * 1.12); freins++; } };
async function parLots(liste, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await fn(liste[i++]); })); }

/* ---------- Cartes du site ---------- */
const inv = await lire('site/data/inventory.json'), avant = await lire('site/data/store-prices.json'), brut = await lire('data/releve-prix.json', { cartes: {}, attente: {} });
const cartes = new Map();
for (const c of inv) { const k = c.key.slice(0, 36) + (c.foil ? '|F' : '|N'); if (c.qty > 0 && !cartes.has(k)) cartes.set(k, { k, id: k.slice(0, 36), f: !!c.foil, mb: c.mb, usd: c.foil ? c.usd_foil || c.usd : c.usd }); }
const L = [...cartes.values()], ids = [...new Set(L.map(c => c.id))], sf = {};
for (let i = 0; i < ids.length; i += 75) {
  const j = await api('https://api.scryfall.com/cards/collection', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifiers: ids.slice(i, i + 75).map(id => ({ id })) }) , lent: () => {} }, 6);
  j.data.forEach(x => sf[x.id] = x); await nap(600);
}
for (const c of L) {
  const x = sf[c.id]; if (!x) continue; const p = x.prices, v = c.f ? p.usd_foil || p.usd_etched || p.usd : p.usd;
  if (v) c.usd = +v; const etched = c.f && !x.finishes.includes('foil') && x.finishes.includes('etched');
  Object.assign(c, { ok: true, n: x.name.split(' // ')[0], set: x.set.toUpperCase(), sn: x.set_name, num: x.collector_number, tcg: etched && x.tcgplayer_etched_id || x.tcgplayer_id,
    isVar: x.border_color === 'borderless' || x.full_art || (x.frame_effects || []).some(e => ['showcase', 'extendedart', 'etched', 'inverted'].includes(e)) });
  c.ref = c.usd ? +(c.usd * USDCAD_TCG).toFixed(2) : c.mb || null;
}
const T = L.filter(c => c.ok); dit(L.length, 'cartes différentes,', T.length, 'reconnues par Scryfall');
const off = Object.fromEntries(L.map(c => [c.k, {}])), etat = {};          // off[k][boutique] = [prix, en stock]

/* ---------- Card Kingdom : liste officielle, convertie au taux du jour de la Banque du Canada ---------- */
const CK = 'Card Kingdom (≈ $ CA)'; let taux = brut.taux || 1.44;
try { const o = (await api('https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1')).observations[0].FXUSDCAD.v; if (o > 1 && o < 2) taux = +o; } catch (e) { dit('taux de change : on garde', taux, e.message); }
try {
  const M = new Map(); for (const p of (await api('https://api.cardkingdom.com/api/v2/pricelist', { delai: 180000 })).data) if (p.scryfall_id) { const k = p.scryfall_id + (p.is_foil === 'true' ? '|F' : '|N'); if (!M.has(k)) M.set(k, p); }
  let n = 0; for (const c of T) { const p = M.get(c.k); if (!p) continue; const v = +(p.condition_values?.nm_price || p.price_retail); if (v > 0) { off[c.k][CK] = [+(v * taux).toFixed(2), (p.condition_values?.nm_qty ?? p.qty_retail) > 0]; n++; } }
  etat[CK] = n; dit('Card Kingdom', n);
} catch (e) { etat[CK] = 'indisponible : ' + e.message; }

/* Les cinq sites sont chez Shopify, qui compte les demandes ensemble : rythme commun, longue pause au premier refus */
let pasB = 550, libreB = 0; const rythmeB = async () => { const t = Math.max(Date.now(), libreB); libreB = t + pasB; await nap(t - Date.now()); };
const lentB = () => { if (Date.now() + 5000 > libreB) { libreB = Date.now() + 60000; pasB = Math.min(1500, pasB * 1.2); dit('grandes boutiques : pause, pas', pasB | 0); } };
const BOUT = [['f2f', 'Face to Face', 'facetofacegames.com'], ['401', '401 Games', 'store.401games.ca'], ['wt', "Wizard's Tower", 'wizardtower.com'], ['hg', 'Hairy Tarantula', 'hairyt.com'], ['hg', 'Game Knight', 'gameknight.ca']];
const cheres = T.filter(c => Math.max(c.mb || 0, c.ref || 0) >= 9.75 || Object.keys(brut.cartes[c.k] || {}).length);
/* ---------- Snapcaster : toutes les cartes ---------- */
const NOMS = [[/^401 games/i, '401 Games'], [/^face to face/i, 'Face to Face'], [/^game ?knight/i, 'Game Knight'], [/^hairy tarantula/i, 'Hairy Tarantula'], [/^wizard.?s tower/i, "Wizard's Tower"]];
const S = 'https://api.snapcaster.ca/api/v1/', VN = {}; for (const v of (await api(S + 'vendor/vendors?is_active=true')).data || []) VN[v.slug] = (NOMS.find(([r]) => r.test(v.name)) || [, v.name.trim()])[1];
const parNom = {}; T.forEach(c => (parNom[c.n] ??= []).push(c)); const valeur = c => Math.max(c.ref || 0, c.mb || 0), noms = Object.keys(parNom).sort((a, b) => Math.max(...parNom[b].map(valeur)) - Math.max(...parNom[a].map(valeur))), stock = {}; let errS = 0, faits = 0, rates = [];
const chercher = async nom => {
  try {
    const vus = parNom[nom], hit = Object.fromEntries(vus.map(c => [c.k, {}]));
    for (let p = 1; p <= 12; p++) {
      await rythme(); const rs = (await api(S + `catalog/search?region=ca&mode=singles&tcg=mtg&keyword=${encodeURIComponent(nom)}&sortBy=price-asc&maxResultsPerPage=100&pageNumber=${p}`, { lent }, 6)).data?.results || [];
      for (const r of rs) {
        if ((r.condition && !/^(NM|Near)/i.test(r.condition)) || (r.language && !/^(EN|English)$/i.test(r.language)) || !(r.price > 0)) continue;
        const pr = String(r.printing || ''), foil = /foil|etched/i.test(pr) && !/non/i.test(pr);
        for (const c of vus) { if (foil !== c.f || !(r.tcgplayer_product_id ? r.tcgplayer_product_id == c.tcg : String(r.set_abbreviation || '').toUpperCase() === c.set && z(r.collector_number) === z(c.num))) continue;
          const v = VN[r.vendor] || r.vendor, h = hit[c.k]; if (!(v in h) || r.price < h[v]) h[v] = r.price; }
      }
      if (rs.length < 100) break;
    }
    Object.assign(stock, hit);
  } catch (e) { errS++; rates.push(nom); if (errS < 5) dit('Snapcaster', nom, e.message); }
  if (++faits % 500 === 0) dit('Snapcaster', faits, '/', noms.length, '· pas', pas | 0, '· freins', freins);
};
const grandes = lireGrandes();   // en même temps que Snapcaster
await parLots(noms, 3, chercher); if (rates.length) { dit('deuxième passage', rates.length); await nap(60000); const l = rates; rates = []; errS = 0; await parLots(l, 2, chercher); }
if (errS > noms.length * .05) throw new Error(`Snapcaster : ${errS} erreurs sur ${noms.length}. Les prix restent ceux d'hier.`);
etat.Snapcaster = Object.values(stock).filter(h => Object.keys(h).length).length; dit('Snapcaster', etat.Snapcaster, 'cartes trouvées,', errS, 'erreurs');

/* ---------- Grandes boutiques, lecture directe : cartes d'environ 10 $ et plus ---------- */
async function lireGrandes() { return Promise.all(BOUT.map(async ([mode, nom, dom]) => {
  const B = 'https://' + dom, H = { headers: { Cookie: 'localization=CA; cart_currency=CAD' } }, g = async u => { await rythmeB(); return api(B + u, { ...H, lent: lentB }, 5); };
  let err = 0, n = 0, faits = 0;
  try {
    if ((await g('/cart.js')).currency !== 'CAD') throw new Error('prix pas en dollars canadiens');
    for (const c of cheres) {
      try {
        const nN = norm(c.n), sN = norm(c.sn), pad = c.num.padStart(4, '0'); let hit = null;
        for (const q of (mode === '401' || mode === 'wt' ? [c.n + ' ' + c.set, c.n] : [c.n + ' ' + c.sn, c.n])) {
          const ps = ((await g('/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=10')).resources.results.products || []).filter(p => norm(p.title).startsWith(nN)); let cand;
          if (mode === 'f2f') cand = ps.filter(p => p.title.includes('[' + c.num + ']') && (c.f ? /\[Foil\]/ : /\[Non-Foil\]/).test(p.title));
          else {
            const base = ps.filter(p => mode === 'hg' ? (m => m && norm(m[1]) === sN)(p.title.match(/\[([^\]]+)\]\s*$/)) : p.title.includes('(' + c.set + ')') && (mode === 'wt' ? /- Foil\s*$/ : /\(Foil\)/).test(p.title) === c.f);
            cand = mode === '401' ? base : base.filter(p => p.title.includes('(' + pad + ')'));
            if (!cand.length && !c.isVar) cand = base.filter(p => !/\(\d{4}\)/.test(p.title) && !/Showcase|Borderless|Extended|Etched|Retro|Promo|Prerelease|Serialized|Art Card|Display/i.test(p.title));
          }
          for (const p of cand) {
            if (mode === 'f2f') { hit = [+p.price_max, !!p.available]; break; }
            const js = await g('/products/' + p.handle + '.js'); if (mode === '401' && !(js.tags || []).includes('TCG_' + c.tcg)) continue;
            const v = js.variants.find(v => /^(NM|Near Mint)/i.test(v.title) && (mode !== 'hg' || /Foil/i.test(v.title) === c.f)); if (v) { hit = [v.price / 100, v.available]; break; }
          }
          if (hit) break;
        }
        if (hit && hit[0] > 0) { off[c.k][nom] = hit; n++; }
      } catch (e) { if (++err > 25 && err > faits * .2) throw new Error(err + ' erreurs (' + e.message + ')'); }
      faits++;
    }
    etat[nom] = n;
  } catch (e) { etat[nom] = 'indisponible : ' + e.message; }
  dit(nom, etat[nom]);
})); }
await grandes;

/* ---------- Calcul ---------- */
const GRANDES = ['Face to Face', '401 Games', "L'Imaginaire", "Wizard's Tower", 'Hairy Tarantula', 'Game Knight', CK];
const prix = {}, tcg = {}, oos = [], cartesBrut = {}, attente = {}, retenus = [], bouge = []; let vieux = 0;
const ancien = k => { const s = avant.prices?.[k]; return s == null ? null : typeof s === 'number' ? s : med(Object.values(s)); };
for (const c of L) {
  if (c.usd) tcg[c.k] = c.usd; if (!c.ok || !stock[c.k]) { const a = ancien(c.k); if (a) prix[c.k] = a; continue; }
  const o = off[c.k], sc = { ...(stock[c.k] || {}) }, prec = brut.cartes[c.k] || {};
  for (const g of GRANDES) {
    if (!o[g] && sc[g]) o[g] = [sc[g], true]; delete sc[g];
    if (!o[g] && prec[g] && (g === "L'Imaginaire" || typeof etat[g] === 'string') && age(prec[g][2]) <= 30) { o[g] = [prec[g][0], prec[g][1], prec[g][2]]; vieux++; }   // boutique illisible aujourd'hui
  }
  let l = GRANDES.filter(g => o[g]).map(g => [g, o[g][0], o[g][1]]);
  if (l.length) cartesBrut[c.k] = Object.fromEntries(GRANDES.filter(g => o[g] && g !== CK).map(g => [g, [o[g][0], o[g][1] ? 1 : 0, o[g][2] || JOUR]]));
  l.push(...Object.entries(sc).sort((a, b) => a[1] - b[1]).slice(0, Math.max(0, 11 - l.length)).map(([n, p]) => [n, p, true]));
  if (c.ref) l = l.filter(x => x[1] >= .4 * c.ref && x[1] <= Math.max(2.5 * c.ref, c.ref + 1.5));                 // mauvaises correspondances (marge élargie pour les cartes à quelques cents)
  const a = ancien(c.k); let neuf = null;
  if (l.some(x => x[2])) { const bas = l.filter(x => !x[2]).sort((x, y) => x[1] - y[1]).slice(0, 3); neuf = med(l.filter(x => !bas.includes(x)).map(x => x[1])); }  // 3 plus bas en rupture : exclus
  const cible = neuf ?? (c.usd ? c.usd * USDCAD_TCG : null);
  /* Garde-fou : un saut de plus de 60 % sur une carte de 10 $ et plus attend d'être confirmé le lendemain */
  if (a && cible && Math.max(a, cible) >= 10 && (cible > a * 1.6 || cible < a / 1.6)) {
    const w = brut.attente?.[c.k]; if (!(w && w[1] !== JOUR && Math.abs(w[0] / cible - 1) <= .15)) { attente[c.k] = w && Math.abs(w[0] / cible - 1) <= .15 ? w : [+cible.toFixed(2), JOUR]; retenus.push([c.n, c.set, c.num, c.f ? 'foil' : '', +a.toFixed(2), +cible.toFixed(2)]); prix[c.k] = a; continue; }
  }
  if (neuf != null) prix[c.k] = +neuf.toFixed(3); else oos.push(c.k);
  if (cible && a && affiche(a) !== affiche(cible)) bouge.push([c.n, c.set, c.num, c.f ? 'foil' : '', +affiche(a).toFixed(2), +affiche(cible).toFixed(2)]);
}
const nAvant = Object.keys(avant.prices || {}).length, n = Object.keys(prix).length;
if (n < nAvant * .7) throw new Error(`Seulement ${n} cartes avec prix de boutique (${nAvant} hier). Les prix restent ceux d'hier.`);
const lignes = o => '{\n' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',\n') + '\n}';
await writeFile('site/data/store-prices.json', `{"date":"${JOUR}","oos":${JSON.stringify(oos.sort())},"tcg":${lignes(tcg)},"prices":${lignes(prix)}}\n`);
await writeFile('data/releve-prix.json', `{"date":"${JOUR}","taux":${taux},"attente":${JSON.stringify(attente)},"cartes":${lignes(cartesBrut)}}\n`);
bouge.sort((a, b) => Math.abs(b[5] - b[4]) - Math.abs(a[5] - a[4]));
const rapport = { date: JOUR, duree_s: (Date.now() - T0) / 1000 | 0, taux_usd_cad: taux, cartes: L.length, prix_boutiques: n, prix_tcgplayer: oos.length, prix_changes: bouge.length, valeurs_reprises: vieux, sources: etat, a_confirmer_demain: retenus, plus_gros_changements: bouge.slice(0, 40) };
await writeFile('data/rapport-prix.json', JSON.stringify(rapport, null, 1) + '\n'); console.log(JSON.stringify(rapport));
