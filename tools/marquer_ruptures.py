"""Repère les cartes du relevé qu'aucune boutique n'a en stock et les inscrit dans store-prices.json ("oos").
Le site vend ces cartes au prix TCGplayer. Usage : python3 tools/marquer_ruptures.py tools/releve-AAAA-MM-JJ"""
import json, sys
R = sys.argv[1].rstrip('/') + '/'
T = json.load(open('tools/price-targets.json')); sc = json.load(open(R + 'snapcaster.json'))
L = {f: [(float(x.strip().rstrip('*')), x.strip().endswith('*')) if x.strip() else None
         for x in open(R + f + '.txt').read().strip().split(',')]
     for f in ('f2f', '401', 'imaginaire', 'wt', 'hairyt', 'gameknight', 'ck')}   # * = en stock
P = 'site/data/store-prices.json'; d = json.load(open(P)); oos = []
for i, c in enumerate(T):
    ok = lambda p: not c['ref'] or 0.4 * c['ref'] <= p <= 2.5 * c['ref']
    off = [(f, p * (1.4401 if f == 'ck' else 1), s) for f in L if L[f][i] for p, s in [L[f][i]]]
    off = [o for o in off if ok(o[1])]
    if any(o[2] for o in off) or any(ok(p) for p in sc.get(c['k'], {}).values()): continue
    oos.append(c['k']); print(c['n'], c['set'], c['num'], 'foil' if c['f'] else '', [(o[0], round(o[1], 2)) for o in off])
d['oos'] = oos
json.dump(d, open(P, 'w'), ensure_ascii=False, indent=1)
print(len(oos), 'cartes en rupture partout')
