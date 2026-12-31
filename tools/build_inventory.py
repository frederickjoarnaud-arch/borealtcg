"""Met à jour l'inventaire de La Table Mythique à partir d'un CSV de l'outil d'import (ou d'un export ManaBox brut).
Usage (depuis la racine du dépôt) : python3 tools/build_inventory.py fichier.csv [--replace]
- sans --replace : les quantités s'ajoutent à l'inventaire actuel (inventory.json)
- avec --replace : le fichier devient tout l'inventaire
- avec --remove : les quantités du fichier sont retirées (cartes vendues)
Écrit site/data/inventory.json et site/img/<scryfall_id>.jpg, puis met à jour data/inventory-state.json."""
import json, re, sys, os, time, datetime, urllib.request
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(REPO, 'site')
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', re.I)
CM = {'near_mint': 'NM', 'lightly_played': 'LP', 'moderately_played': 'MP', 'heavily_played': 'HP', 'damaged': 'DMG'}
RATE = 1.38

def lire(req, essais=7):
    """Lit une page de Scryfall; attend et recommence si le service est occupé (429) ou en panne passagère."""
    for n in range(1, essais + 1):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except urllib.error.HTTPError as e:
            if n == essais or (e.code != 429 and e.code < 500): raise
            time.sleep(max(15 * n, int(e.headers.get('Retry-After') or 0)))
        except (urllib.error.URLError, TimeoutError):
            if n == essais: raise
            time.sleep(5 * n)

def parse(path):
    rows = []
    for ln in open(path, encoding='utf-8-sig').read().splitlines()[1:]:
        f = ln.split(',')
        if len(f) < 5: continue
        u = next((i for i, x in enumerate(f) if UUID.match(x.strip())), -1)
        if u < 8: continue
        pp = float(f[u+1]) if f[u+1].strip() else None
        cur = (f[u+8] if len(f) > u+8 else 'CAD').strip().upper()
        manual = f[u+10].strip() if len(f) > u+10 else ''
        box = ','.join(f[u+11:]).strip().strip('"') if len(f) > u+11 else ''
        rows.append(dict(sid=f[u].strip().lower(), qty=int(f[u-2] or 1), foil=f[u-4].strip() in ('foil', 'etched'),
                         cond=CM.get(f[u+5].strip(), 'NM'), lang=f[u+6].strip().upper(),
                         mb=(pp * RATE if cur == 'USD' else pp) if pp else None,
                         manual=float(manual) if manual else None, box=box))
    return rows

def key(r): return f"{r['sid']}|{int(r['foil'])}|{r['cond']}|{r['lang']}"

def main():
    src, replace, remove = sys.argv[1], '--replace' in sys.argv, '--remove' in sys.argv
    today = datetime.date.today().isoformat()
    old_inv_path = os.path.join(SITE, 'data', 'inventory.json')
    added = {c['key']: c.get('added') for c in json.load(open(old_inv_path))} if os.path.exists(old_inv_path) else {}
    inv_path = os.path.join(REPO, 'data', 'inventory-state.json')
    current = [] if replace or not os.path.exists(inv_path) else json.load(open(inv_path))
    m = {key(r): r for r in current}
    for r in parse(src):
        k = key(r)
        if remove:
            if k in m: m[k]['qty'] = max(0, m[k]['qty'] - r['qty'])
            else: print('pas en stock, ignorée :', r['sid'])
            continue
        if k in m and not replace:
            m[k]['qty'] += r['qty']
            if r['manual'] is not None: m[k]['manual'] = r['manual']
            if r['box'] and r['box'] not in (m[k].get('box') or ''): m[k]['box'] = ' + '.join(filter(None, [m[k].get('box'), r['box']]))
        else:
            m[k] = r
    rows = list(m.values())
    ids = sorted({r['sid'] for r in rows}); cards = {}
    for i in range(0, len(ids), 75):
        body = json.dumps({"identifiers": [{"id": x} for x in ids[i:i+75]]}).encode()
        req = urllib.request.Request("https://api.scryfall.com/cards/collection", data=body,
              headers={"Content-Type": "application/json", "User-Agent": "ManaBoreal/0.1", "Accept": "application/json"})
        for c in json.loads(lire(req))["data"]: cards[c["id"]] = c
        time.sleep(0.6)
    os.makedirs(os.path.join(SITE, 'img'), exist_ok=True)
    inv = []
    for r in rows:
        c = cards.get(r['sid'])
        if not c: print('introuvable :', r['sid']); continue
        iu = c.get("image_uris") or (c.get("card_faces") or [{}])[0].get("image_uris") or {}
        p = os.path.join(SITE, 'img', c['id'] + '.jpg')
        if not os.path.exists(p) and iu.get('normal'):
            data = lire(urllib.request.Request(iu['normal'], headers={"User-Agent": "ManaBoreal/0.1"}))
            open(p, 'wb').write(data)
            im = Image.open(p).convert('RGB')
            if im.width > 420: im = im.resize((420, round(im.height * 420 / im.width)), Image.LANCZOS)
            im.save(p, 'JPEG', quality=76, progressive=True)
        pr = c['prices']
        item = {"key": c["id"] + ("f" if r["foil"] else "") + r["cond"] + ("" if r["lang"] == "EN" else r["lang"]),
                "name": c["name"], "setName": c["set_name"], "set": c["set"].upper(), "num": c["collector_number"],
                "rarity": c["rarity"], "colors": c.get("color_identity", []), "img": f"img/{c['id']}.jpg", "imgL": f"img/{c['id']}.jpg",
                "usd": float(pr["usd"]) if pr.get("usd") else None, "usd_foil": float(pr["usd_foil"]) if pr.get("usd_foil") else None,
                "type": c.get("type_line", ""), "qty": r["qty"], "foil": r["foil"], "cond": r["cond"], "lang": r["lang"], "mb": r["mb"]}
        if r.get('manual'): item['manual'] = r['manual']
        if r.get('box'): item['box'] = r['box']
        item['added'] = added.get(item['key']) or today
        inv.append(item)
    json.dump(rows, open(inv_path, 'w'), ensure_ascii=False)
    json.dump(inv, open(os.path.join(SITE, 'data', 'inventory.json'), 'w'), ensure_ascii=False, indent=0)
    print(f"{len(inv)} lignes, {sum(x['qty'] for x in inv)} cartes, {len(os.listdir(os.path.join(SITE, 'img')))} images")

if __name__ == '__main__':
    main()
