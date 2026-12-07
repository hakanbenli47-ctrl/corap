import json, math, hashlib, unicodedata, re, sys, os
sys.setrecursionlimit(100000)
sys.path.insert(0, os.path.dirname(__file__))
from clubs import LEAGUES, UCL_EXTRA, UCL_TEAMS, EST_BASE, WIKI_CLUBS

DS = '/tmp/ds/salanmato_fastfut/public/data/fm2627.json'
NE_UNITS = '/tmp/geo/ne/50m/cultural/ne_50m_admin_0_map_units.json'
NE_C = '/tmp/geo/ne/50m/cultural/ne_50m_admin_0_countries.json'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/corap/public/oyun/data'
os.makedirs(OUT, exist_ok=True)

ds = json.load(open(DS))
FAKE = lambda p: 900000 <= p["eaId"] < 1000000

def norm(s):
    s = unicodedata.normalize('NFKD', s.replace('ı', 'i').replace('ł', 'l').replace('ø', 'o').replace('đ', 'd'))
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9 ]', ' ', s).split()

def h(s):
    return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)

LINE = {'GK': 'GK', 'CB': 'DEF', 'LB': 'DEF', 'RB': 'DEF', 'LWB': 'DEF', 'RWB': 'DEF', 'CDM': 'MID', 'CM': 'MID',
        'CAM': 'MID', 'LM': 'MID', 'RM': 'MID', 'LW': 'FWD', 'RW': 'FWD', 'ST': 'FWD', 'CF': 'FWD'}
WPOS = {'GK': 'GK', 'DF': 'CB', 'MF': 'CM', 'FW': 'ST'}

NAT_FIX = {'Alemanha': 'Germany', 'Arábia Saudita': 'Saudi Arabia', 'Austrália': 'Australia', 'Azerbaijão': 'Azerbaijan',
  'Bolívia': 'Bolivia', 'Bulgária': 'Bulgaria', 'Bélgica': 'Belgium', 'Colômbia': 'Colombia', 'Coreia do Sul': 'Korea Republic',
  'Croácia': 'Croatia', 'Dinamarca': 'Denmark', 'Equador': 'Ecuador', 'Escócia': 'Scotland', 'Espanha': 'Spain',
  'Estados Unidos': 'United States', 'França': 'France', 'Grécia': 'Greece', 'Holanda': 'Netherlands', 'Hungria': 'Hungary',
  'Inglaterra': 'England', 'Itália': 'Italy', 'México': 'Mexico', 'Noruega': 'Norway', 'Paraguai': 'Paraguay',
  'Polônia': 'Poland', 'República Tcheca': 'Czech Republic', 'Romênia': 'Romania', 'Suécia': 'Sweden', 'Suíça': 'Switzerland',
  'Turquia': 'Türkiye', 'Turkey': 'Türkiye', 'Ucrânia': 'Ukraine', 'Uruguai': 'Uruguay', 'Áustria': 'Austria', 'Holland': 'Netherlands'}

# ---------- oyuncular ----------
club_by_name = {}
for c in ds['clubs']:
    if c['name'] not in club_by_name or c.get('tier') == 1:
        club_by_name[c['name']] = c
players_by_club = {}
for p in ds['players']:
    if FAKE(p):
        continue
    players_by_club.setdefault(p['clubId'], []).append(p)
global_index = {}
for p in ds['players']:
    if FAKE(p):
        continue
    for key in {' '.join(norm(p['name'])), ' '.join(norm(p['fullName']))}:
        global_index.setdefault(key, []).append(p)

def conv(p):
    pos = p['primaryPosition'] if p['primaryPosition'] in LINE else 'CM'
    return [p['name'], pos, int(p['overall']), int(p['age'] or 0), NAT_FIX.get(p['nationality'], p['nationality']), 0, p['name']]

# wiki kadroları
wiki = {}
cur = None
for line in open(os.path.join(os.path.dirname(__file__), 'wiki_squads.txt'), encoding='utf-8'):
    line = line.strip()
    if not line:
        continue
    if line.startswith('## '):
        cur = line[3:]
        wiki[cur] = []
    else:
        pos, name = line.split('|')
        wiki[cur].append((WPOS[pos], name))

seen_wiki_players = set()
moved_out = set()  # eaId'ler: başka kulübe geçmiş oyuncular

def fuzzy_match(name, pool):
    t = set(norm(name))
    if not t:
        return None
    best = None
    for p in pool:
        for nm in (p['name'], p['fullName']):
            u = set(norm(nm))
            if not u:
                continue
            if t == u or (len(t) >= 2 and t <= u) or (len(u) >= 2 and u <= t) or (len(t) == 1 and len(u) >= 1 and t <= u and len(list(t)[0]) > 4):
                best = p
                break
        if best:
            break
    return best

def build_wiki_squad(section, display, ds_club):
    pool = players_by_club.get(ds_club['id'], []) if ds_club else []
    rows = []
    matched_ratings = []
    tmp = []
    for pos, name in wiki[section]:
        k = ' '.join(norm(name))
        if k in seen_wiki_players:
            continue
        seen_wiki_players.add(k)
        p = fuzzy_match(name, pool)
        if not p and len(norm(name)) >= 2:
            cands = global_index.get(k, [])
            if len(cands) == 1:
                p = cands[0]
                moved_out.add(p['eaId'])
        tmp.append((pos, name, p))
        if p:
            matched_ratings.append(int(p['overall']))
    if display in EST_BASE:
        base = EST_BASE[display]
    else:
        mr = sorted(matched_ratings)
        base = (mr[len(mr) // 3] if mr else 65) - 2
    for pos, name, p in tmp:
        if p:
            r = conv(p)
            r[0] = name  # Wikipedia'daki yaygın ad
            if r[1] == 'GK' and pos != 'GK':
                pass
            rows.append(r)
        else:
            off = (h(name) % 9) - 5
            rows.append([name, pos, max(55, min(80, base + off)), 0, '', 1, ''])
    return rows

def club_color(c, fallback):
    return [c.get('primaryColor') or fallback[0], c.get('secondaryColor') or fallback[1]]

TEAMS = {}  # display -> team dict

def make_team(spec, league_key):
    dsname = spec[0]
    missing = dsname.startswith('*')
    dsname = dsname.lstrip('*')
    display, short, city, lat, lon = spec[1:6]
    c = None if missing else club_by_name[dsname]
    colors = list(spec[6:8]) if missing else club_color(c, ['#666666', '#ffffff'])
    if dsname in WIKI_CLUBS or display in WIKI_CLUBS:
        section = dsname if dsname in wiki else display
        squad = build_wiki_squad(section, display, c)
        src = 'wiki'
    else:
        squad = [conv(p) for p in players_by_club.get(c['id'], [])]
        src = 'fc27'
    t = dict(name=display, short=short, city=city, lat=lat, lon=lon, c1=colors[0], c2=colors[1],
             stadium=(c or {}).get('stadium', ''), league=league_key, players=squad, src=src,
             eaIds=set() if not c else {p['eaId'] for p in players_by_club.get(c['id'], [])})
    TEAMS[display] = t
    return t

for lk, L in LEAGUES.items():
    L['teams'] = [make_team(s, lk) for s in L['clubs']]
UCLX = [make_team(s, 'ucl') for s in UCL_EXTRA]

# başka kulübe geçtiği tespit edilen oyuncuları eski kulüplerinden çıkar
if moved_out:
    names_out = {p['name'] for p in ds['players'] if p['eaId'] in moved_out}
    print('moved:', names_out)
    for t in TEAMS.values():
        if t['src'] == 'fc27':
            before = len(t['players'])
            t['players'] = [r for r in t['players'] if r[6] not in names_out]
            if len(t['players']) != before:
                print('moved out of', t['name'], before - len(t['players']))

# FUT promosyon kartı şişkinliği düzeltmesi (genç, eaId>=50M, çok yüksek puan)
PROMO = {}
for p in ds['players']:
    if not FAKE(p) and p['eaId'] >= 50_000_000 and (p['age'] or 99) <= 25 and p['overall'] >= 79:
        PROMO[p['name']] = p
for t in TEAMS.values():
    rs = sorted(r[2] for r in t['players'])
    if not rs:
        continue
    med = rs[len(rs) // 2]
    for r in t['players']:
        if r[6] in PROMO and r[2] > med + 3:
            print('promo fix', t['name'], r[0], r[2], '->', med + 3)
            r[2] = med + 3
for t in TEAMS.values():
    t['players'].sort(key=lambda r: -r[2])
    if len(t['players']) < 16:
        print('WARN small squad', t['name'], len(t['players']))

# ---------- harita ----------
units = json.load(open(NE_UNITS))['features']
countries = json.load(open(NE_C))['features']

def polys_of(geom):
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    return geom['coordinates']

def unit_polys(code, minlat=None):
    out = []
    for f in units:
        if f['properties'].get('GU_A3') == code or (code in ('SMR', 'VAT', 'MCO') and f['properties'].get('ADM0_A3') == code):
            for poly in polys_of(f['geometry']):
                if minlat is not None and max(pt[1] for pt in poly[0]) < minlat:
                    continue
                out.append(poly)
    return out

def clip_rect(ring, x0, y0, x1, y1):
    def clip(pts, inside, inter):
        out = []
        if not pts:
            return out
        prev = pts[-1]
        for cur in pts:
            if inside(cur):
                if not inside(prev):
                    out.append(inter(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(inter(prev, cur))
            prev = cur
        return out
    def ix(a, b, x):
        t = (x - a[0]) / (b[0] - a[0]); return (x, a[1] + t * (b[1] - a[1]))
    def iy(a, b, y):
        t = (y - a[1]) / (b[1] - a[1]); return (a[0] + t * (b[0] - a[0]), y)
    pts = [tuple(p) for p in ring]
    pts = clip(pts, lambda p: p[0] >= x0, lambda a, b: ix(a, b, x0))
    pts = clip(pts, lambda p: p[0] <= x1, lambda a, b: ix(a, b, x1))
    pts = clip(pts, lambda p: p[1] >= y0, lambda a, b: iy(a, b, y0))
    pts = clip(pts, lambda p: p[1] <= y1, lambda a, b: iy(a, b, y1))
    return pts

def dp(pts, eps):
    pts = [tuple(p) for p in pts]
    if len(pts) >= 2 and pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) < 4:
        return pts
    x0, y0 = pts[0]
    k = max(range(len(pts)), key=lambda i: (pts[i][0] - x0) ** 2 + (pts[i][1] - y0) ** 2)
    if k == 0:
        return pts
    a = dp_open(pts[:k + 1], eps)
    b = dp_open(pts[k:] + [pts[0]], eps)
    return a[:-1] + b[:-1]

def dp_open(pts, eps):
    if len(pts) < 3:
        return pts
    def rec(a, b):
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy) or 1e-9
        md, mi = -1, -1
        for i in range(a + 1, b):
            d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L
            if d > md:
                md, mi = d, i
        if md > eps:
            return rec(a, mi)[:-1] + rec(mi, b)
        return [pts[a], pts[b]]
    return rec(0, len(pts) - 1)

def path_of(rings, eps=0.45, minarea=1.5):
    parts = []
    for r in rings:
        s = dp(r, eps)
        if len(s) < 3:
            continue
        a = 0
        for i in range(len(s)):
            x1, y1 = s[i]; x2, y2 = s[(i + 1) % len(s)]
            a += x1 * y2 - x2 * y1
        if abs(a) / 2 < minarea:
            continue
        parts.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in s) + 'Z')
    return ''.join(parts)

from matplotlib.path import Path as MPath
class Land:
    def __init__(self, rings):
        self.items = []
        for r in rings:
            if len(r) < 3:
                continue
            xs = [q[0] for q in r]; ys = [q[1] for q in r]
            self.items.append((min(xs), min(ys), max(xs), max(ys), MPath(r)))
    def __call__(self, x, y):
        c = 0
        for x0, y0, x1, y1, pth in self.items:
            if x0 <= x <= x1 and y0 <= y <= y1 and pth.contains_point((x, y)):
                c += 1
        return c % 2 == 1

def pip(x, y, rings):
    inside = False
    for r in rings:
        n = len(r)
        j = n - 1
        for i in range(n):
            xi, yi = r[i]; xj, yj = r[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
                inside = not inside
            j = i
    return inside

def clip_halfplane(poly, a, b, c, label):
    # a*x+b*y <= c tarafını tut; poly: [(x,y,lab)] -- lab: kenarın (bu noktadan sonrakine) sahibi
    out = []
    n = len(poly)
    for i in range(n):
        P = poly[i]; Q = poly[(i + 1) % n]
        fp = a * P[0] + b * P[1] - c
        fq = a * Q[0] + b * Q[1] - c
        if fp <= 0:
            out.append(P)
            if fq > 0:
                t = fp / (fp - fq)
                out.append((P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1]), label))
        else:
            if fq <= 0:
                t = fp / (fp - fq)
                out.append((P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1]), P[2]))
    return out

def build_map(key, title, team_list, unit_specs, insets, ctx_bbox=None, lat0=None, W=1000, extra=None, eps=0.45):
    # unit_specs: list of (code, minlat); insets: list of (code, dst_lon, dst_lat, scale, label)
    land_ll = []
    for code, minlat in unit_specs:
        land_ll += [p[0] for p in unit_polys(code, minlat)]
    inset_tf = []
    for code, dlon, dlat, sc, label in insets:
        polys = [p[0] for p in unit_polys(code)]
        xs = [pt[0] for r in polys for pt in r]; ys = [pt[1] for r in polys for pt in r]
        if not any(min(xs) - .6 <= t['lon'] <= max(xs) + .6 and min(ys) - .6 <= t['lat'] <= max(ys) + .6 for t in team_list):
            continue
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        tf = (min(xs) - 0.6, min(ys) - 0.6, max(xs) + 0.6, max(ys) + 0.6, cx, cy, dlon, dlat, sc, label)
        inset_tf.append(tf)
        for r in polys:
            land_ll.append([(dlon + (x - cx) * sc, dlat + (y - cy) * sc) for x, y in r])
    def tf_pt(lon, lat):
        for (x0, y0, x1, y1, cx, cy, dlon, dlat, sc, label) in inset_tf:
            if x0 <= lon <= x1 and y0 <= lat <= y1:
                return dlon + (lon - cx) * sc, dlat + (lat - cy) * sc
        return lon, lat
    pts_ll = [tf_pt(t['lon'], t['lat']) for t in team_list]
    if ctx_bbox:
        bx0, by0, bx1, by1 = ctx_bbox
    else:
        xs = [x for r in land_ll for x, _ in r] + [p[0] for p in pts_ll]
        ys = [y for r in land_ll for _, y in r] + [p[1] for p in pts_ll]
        bx0, bx1, by0, by1 = min(xs), max(xs), min(ys), max(ys)
        px, py = (bx1 - bx0) * 0.04, (by1 - by0) * 0.05
        bx0 -= px; bx1 += px; by0 -= py; by1 += py
    if lat0 is None:
        lat0 = (by0 + by1) / 2
    k = math.cos(math.radians(lat0))
    sx = W / ((bx1 - bx0) * k)
    H = round((by1 - by0) * sx)
    P = lambda lon, lat: ((lon - bx0) * k * sx, (by1 - lat) * sx)
    # kara (oyun alanı)
    land = []
    for r in land_ll:
        rr = clip_rect(r, bx0 - 0.5, by0 - 0.5, bx1 + 0.5, by1 + 0.5) if ctx_bbox else r
        if len(rr) >= 3:
            land.append([P(x, y) for x, y in rr])
    land_s = [dp(r, eps) for r in land]
    onland = Land(land_s)
    # bağlam ülkeleri
    ctx = []
    for f in countries:
        for poly in polys_of(f['geometry']):
            r = poly[0]
            xs = [p[0] for p in r]; ys = [p[1] for p in r]
            if max(xs) < bx0 - 1 or min(xs) > bx1 + 1 or max(ys) < by0 - 1 or min(ys) > by1 + 1:
                continue
            rr = clip_rect(r, bx0 - 1, by0 - 1, bx1 + 1, by1 + 1)
            if len(rr) >= 3:
                ctx.append([P(x, y) for x, y in rr])
    # noktalar
    pts = [list(P(*p)) for p in pts_ll]
    orig = [p[:] for p in pts]
    n = len(pts)
    land_area = sum(abs(sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))) / 2 for r in land_s)
    dmin = 0.5 * math.sqrt(land_area / n)
    maxshift = dmin * 1.6
    orig_land = [onland(x, y) for x, y in orig]
    for it in range(400):
        moved = False
        for i in range(n):
            for j in range(i + 1, n):
                dx = pts[j][0] - pts[i][0]; dy = pts[j][1] - pts[i][1]
                d = math.hypot(dx, dy)
                if d < dmin:
                    if d < 1e-6:
                        ang = (h(team_list[i]['name'] + team_list[j]['name']) % 360) * math.pi / 180
                        dx, dy, d = math.cos(ang), math.sin(ang), 1.0
                    push = (dmin - d) / 2 * 0.5
                    ux, uy = dx / d, dy / d
                    for idx, sgn in ((i, -1), (j, 1)):
                        nx = pts[idx][0] + sgn * ux * push; ny = pts[idx][1] + sgn * uy * push
                        ox, oy = orig[idx]
                        sd = math.hypot(nx - ox, ny - oy)
                        if sd > maxshift:
                            nx = ox + (nx - ox) / sd * maxshift; ny = oy + (ny - oy) / sd * maxshift
                        # denize kaçmasın: karadaysa karada kalsın, gerekirse başka yöne kay
                        if orig_land[idx] and not onland(nx, ny):
                            mvx, mvy = nx - pts[idx][0], ny - pts[idx][1]
                            ok = False
                            for ang in (40, -40, 80, -80, 120, -120, 160, -160):
                                ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
                                tx = pts[idx][0] + mvx * ca - mvy * sa; ty = pts[idx][1] + mvx * sa + mvy * ca
                                if math.hypot(tx - ox, ty - oy) <= maxshift and onland(tx, ty):
                                    nx, ny, ok = tx, ty, True
                                    break
                            if not ok:
                                continue
                        pts[idx] = [nx, ny]
                    moved = True
        if not moved:
            break
    # voronoi
    box = [(-5, -5, -1), (W + 5, -5, -1), (W + 5, H + 5, -1), (-5, H + 5, -1)]
    cells = []
    for i in range(n):
        poly = box[:]
        xi, yi = pts[i]
        for j in range(n):
            if i == j:
                continue
            xj, yj = pts[j]
            a, b = xj - xi, yj - yi
            c = (xj * xj + yj * yj - xi * xi - yi * yi) / 2
            poly = clip_halfplane(poly, a, b, c, j)
            if not poly:
                break
        cells.append(poly)
    nb = [set() for _ in range(n)]
    nb_sea = [set() for _ in range(n)]
    edges = {}
    for i, poly in enumerate(cells):
        m = len(poly)
        for e in range(m):
            P1 = poly[e]; P2 = poly[(e + 1) % m]
            j = P1[2]
            if j < 0 or math.hypot(P2[0] - P1[0], P2[1] - P1[1]) < 0.5:
                continue
            nb_sea[i].add(j)
            edge_on = any(onland(P1[0] + (P2[0] - P1[0]) * t / 10, P1[1] + (P2[1] - P1[1]) * t / 10) for t in range(11))
            if edge_on:
                nb[i].add(j)
            a_, b_ = min(i, j), max(i, j)
            if (a_, b_) not in edges:
                edges[(a_, b_)] = (P1[0], P1[1], P2[0], P2[1])
    for i in range(n):
        if not nb[i]:
            nb[i] = set(nb_sea[i])
    for i in range(n):
        for j in list(nb[i]):
            nb[j].add(i)
    # bağlantılılık
    def comps():
        seen = [-1] * n; cs = []
        for s in range(n):
            if seen[s] >= 0:
                continue
            st = [s]; seen[s] = len(cs); comp = [s]
            while st:
                u = st.pop()
                for v in nb[u]:
                    if seen[v] < 0:
                        seen[v] = len(cs); st.append(v); comp.append(v)
            cs.append(comp)
        return cs
    cs = comps()
    while len(cs) > 1:
        best = None
        for a_ in cs[0]:
            for other in cs[1:]:
                for b_ in other:
                    d = math.hypot(pts[a_][0] - pts[b_][0], pts[a_][1] - pts[b_][1])
                    if best is None or d < best[0]:
                        best = (d, a_, b_)
        nb[best[1]].add(best[2]); nb[best[2]].add(best[1])
        cs = comps()
    # ikon boyutu
    out_cells = []
    for i in range(n):
        dn = min(math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) for j in range(n) if j != i) if n > 1 else 60
        r = max(7, min(24, dn * 0.42))
        out_cells.append(dict(p='M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y, _ in cells[i]) + 'Z',
                              x=round(pts[i][0], 1), y=round(pts[i][1], 1), r=round(r, 1), nb=sorted(nb[i])))
    out_edges = [[a_, b_, f'M{e[0]:.1f},{e[1]:.1f}L{e[2]:.1f},{e[3]:.1f}'] for (a_, b_), e in edges.items()]
    inset_rects = []
    for (x0, y0, x1, y1, cx, cy, dlon, dlat, sc, label) in inset_tf:
        ax0, ay1 = P(dlon + (x0 - cx) * sc, dlat + (y0 - cy) * sc)
        ax1, ay0 = P(dlon + (x1 - cx) * sc, dlat + (y1 - cy) * sc)
        inset_rects.append([round(ax0, 1), round(ay0, 1), round(ax1 - ax0, 1), round(ay1 - ay0, 1), label])
    return dict(W=W, H=H, land=path_of(land, eps, 0.8), ctx=path_of(ctx, max(0.7, eps * 1.5), 3), cells=out_cells, edges=out_edges,
                insets=inset_rects)

def team_out(t):
    return dict(name=t['name'], short=t['short'], city=t['city'], c1=t['c1'], c2=t['c2'], stadium=t['stadium'],
                league=t['league'], src=t['src'], players=[r[:6] for r in t['players']])

def write(key, obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, key + '.js'), 'w', encoding='utf-8') as f:
        f.write('window.GAME_DATA=window.GAME_DATA||{};window.GAME_DATA[%s]=%s;\n' % (json.dumps(key), s))
    print(key, len(s) // 1024, 'KB')

index = []
for lk, L in LEAGUES.items():
    units_spec = [(u, L.get('minlat')) for u in L['units']]
    m = build_map(lk, L['name'], L['teams'], units_spec, L.get('insets', []))
    obj = dict(id=lk, kind='league', name=L['name'], country=L['country'], flag=L['flag'], cup=L['cup'],
               map=m, teams=[team_out(t) for t in L['teams']])
    write(lk, obj)
    index.append(dict(id=lk, kind='league', name=L['name'], country=L['country'], flag=L['flag'], cup=L['cup'], n=len(L['teams'])))

EU_BBOX = (-16.5, 34.0, 50.8, 71.5)
EU_INSETS = [('PMD', -14.6, 36.3, 1.0, 'Madeira'), ('PAZ', -14.4, 40.4, 0.38, 'Azorlar')]
eu_units = [(f['properties']['GU_A3'], None) for f in units
            if (f['properties'].get('CONTINENT') == 'Europe' or f['properties'].get('ADM0_A3') in ('TUR', 'CYP', 'GEO', 'ARM', 'AZE', 'CYN'))
            and f['properties'].get('GU_A3') not in ('PMD', 'PAZ')]
# Avrupa haritası için yalnızca bbox ile kesişen birimler
def unit_in_bbox(code):
    for p in unit_polys(code):
        xs = [q[0] for q in p[0]]; ys = [q[1] for q in p[0]]
        if not (max(xs) < EU_BBOX[0] or min(xs) > EU_BBOX[2] or max(ys) < EU_BBOX[1] or min(ys) > EU_BBOX[3]):
            return True
    return False
eu_units = [(c, None) for c, _ in eu_units if unit_in_bbox(c)]

ucl_teams = [TEAMS[n] for n in UCL_TEAMS]
assert len(ucl_teams) == 36
m = build_map('ucl', 'Şampiyonlar Ligi', ucl_teams, eu_units, EU_INSETS, ctx_bbox=EU_BBOX, lat0=50, eps=0.7)
write('ucl', dict(id='ucl', kind='ucl', name='Şampiyonlar Ligi', country='Avrupa', flag='🏆', cup='Şampiyonlar Ligi',
                  map=m, teams=[team_out(t) for t in ucl_teams]))
index.append(dict(id='ucl', kind='ucl', name='Şampiyonlar Ligi', country='Avrupa', flag='🏆', cup='Şampiyonlar Ligi', n=36))

all_teams = [t for L in LEAGUES.values() for t in L['teams']]
m = build_map('eu', 'Avrupa Fethi', all_teams, eu_units, EU_INSETS, ctx_bbox=EU_BBOX, lat0=50, W=1400, eps=0.8)
write('eu', dict(id='eu', kind='europe', name='Büyük Avrupa Fethi', country='Avrupa', flag='🇪🇺', cup='Avrupa Kupası',
                 map=m, teams=[team_out(t) for t in all_teams]))
index.append(dict(id='eu', kind='europe', name='Büyük Avrupa Fethi', country='8 lig', flag='🇪🇺', cup='Avrupa Kupası', n=len(all_teams)))

with open(os.path.join(OUT, 'index.js'), 'w', encoding='utf-8') as f:
    f.write('window.GAME_INDEX=%s;\n' % json.dumps(index, ensure_ascii=False))
print('done', sum(len(t['players']) for t in TEAMS.values()), 'players')
