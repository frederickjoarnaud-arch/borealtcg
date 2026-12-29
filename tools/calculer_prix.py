"""Calcule site/data/store-prices.json à partir des relevés (tools/releve-AAAA-MM-JJ).
Règle (29 déc. 2026) : prix = médiane des boutiques suivies ; TCGplayer seulement si aucune boutique n'a la carte en stock.
Usage : python3 tools/calculer_prix.py  (depuis la racine du dépôt)"""
import json, statistics
RELEVES = [('tools/releve-2026-12-21', 1.4401), ('tools/releve-2026-12-29', 1.44), ('tools/releve-2026-12-29b', 1.44)]   # dossier, taux USD -> CAD
VALIDES = {'707f6fbb-94f6-459b-8a21-bec360b7b668|N', 'd1d8d32d-ebb2-46c2-b909-b7f71d33159e|N'}  # prix validés à la main
MAJ = [('Face to Face','f2f'),('401 Games','401'),("L'Imaginaire",'imaginaire'),("Wizard's Tower",'wt'),
       ('Hairy Tarantula','hairyt'),('Game Knight','gameknight'),('Card Kingdom (≈ $ CA)','ck')]
P = 'site/data/store-prices.json'; d = json.load(open(P)); prices = d['prices']; oos = set()
for R, taux in RELEVES:
    T = json.load(open(R + '/targets.json')); sc = json.load(open(R + '/snapcaster.json')); n = r = 0
    cols = {}
    for lab, f in MAJ:
        x = open(f'{R}/{f}.txt').read().strip('\n').split(','); assert len(x) == len(T), (R, f, len(x)); cols[lab] = [a.strip() for a in x]
    for i, c in enumerate(T):
        k = c['k']
        if k in VALIDES: continue
        off = []
        for lab, f in MAJ:                                  # * = en stock
            v = cols[lab][i]
            if v: off.append((lab, round(float(v.rstrip('*')) * (taux if f == 'ck' else 1), 2), v.endswith('*')))
        autres = sorted(sc.get(k, {}).items(), key=lambda kv: kv[1])   # Snapcaster : en stock seulement
        off += [(a, p, True) for a, p in autres[:max(11 - len(off), 0)]]
        if c['ref']: off = [o for o in off if 0.4 * c['ref'] <= o[1] <= 2.5 * c['ref']]   # mauvaises correspondances
        if not any(o[2] for o in off): oos.add(k); prices.pop(k, None); r += 1; continue
        oos.discard(k)
        bas = sorted((o for o in off if not o[2]), key=lambda o: o[1])[:3]                # 3 plus bas en rupture : exclus
        prices[k] = {o[0]: o[1] for o in off if o not in bas}; n += 1
    print(R, n, 'cartes avec prix de boutique,', r, 'en rupture partout')
d['date'] = '2026-12-29'; d['oos'] = sorted(oos)
d['note'] = ("Prix NM relevés les 21 et 29 déc. 2026 (cartes d'environ 10 $ et plus) : Face to Face, 401 Games, L'Imaginaire, Wizard's Tower, "
  "Hairy Tarantula, Game Knight, Card Kingdom (converti à 1,44) et, jusqu'à 11 sites, les moins chères en stock sur Snapcaster. "
  "Exclus : les 3 prix les plus bas en rupture de stock et les prix hors de 0,4x à 2,5x TCGplayer. Prix du site = médiane ; TCGplayer si rupture partout.")
json.dump(d, open(P, 'w'), ensure_ascii=False, indent=1)
print(len(prices), 'cartes avec relevé,', len(oos), 'en rupture')
