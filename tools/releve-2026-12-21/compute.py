import json, statistics, os
D = '/home/claude/prices/'
RATE = 1.4401  # USD -> CAD (Alpha Vantage, 2026-12-21)
T = json.load(open('/home/claude/cards146.json'))
MAJ = [('Face to Face', 'f2f'), ('401 Games', '401'), ("L'Imaginaire", 'imaginaire'),
       ("Wizard's Tower", 'wt'), ('Hairy Tarantula', 'hairyt'), ('Game Knight', 'gameknight'),
       ('Card Kingdom (≈ $ CA)', 'ck')]

def load(name):
    p = D + name + '.txt'
    if not os.path.exists(p): return [None] * len(T)
    out = []
    for x in open(p).read().strip().split(','):
        x = x.strip()
        if not x: out.append(None); continue
        out.append((float(x.rstrip('*')), x.endswith('*')))
    assert len(out) == len(T), (name, len(out))
    return out

cols = {lab: load(f) for lab, f in MAJ}
sc = json.load(open(D + 'snapcaster.json')) if os.path.exists(D + 'snapcaster.json') else {}

res, report = {}, []
for i, c in enumerate(T):
    ref = c['ref'] or None
    offers = []  # (store, price, in_stock)
    for lab, _ in MAJ:
        v = cols[lab][i]
        if not v: continue
        p, a = v
        if lab.startswith('Card Kingdom'): p = round(p * RATE, 2)
        offers.append((lab, p, a))
    others = sorted(sc.get(c['k'], {}).items(), key=lambda kv: kv[1])
    need = 11 - len(offers)
    for n, p in others[:max(need, 0)]:
        offers.append((n, p, True))
    # garde-fou : écarter les prix hors de 0,4x à 2,5x TCGplayer (mauvaise correspondance probable)
    if ref:
        offers = [o for o in offers if 0.4 * ref <= o[1] <= 2.5 * ref]
    # retirer les 3 prix les plus bas en rupture de stock
    oos = sorted([o for o in offers if not o[2]], key=lambda o: o[1])[:3]
    kept = [o for o in offers if o not in oos]
    if len(kept) < 3:
        report.append((c['n'], c['set'], c['num'], c['f'], len(offers), None)); continue
    med = statistics.median([o[1] for o in kept])
    res[c['k']] = {o[0]: o[1] for o in kept}
    report.append((c['n'], c['set'], c['num'], c['f'], len(kept), round(med, 2), ref))

json.dump({'res': res, 'report': report}, open(D + 'result.json', 'w'), ensure_ascii=False)
print(len(res), 'cartes avec relevé;', sum(1 for r in report if r[5] is None), 'sans assez de sources')
