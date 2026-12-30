#!/usr/bin/env python3
"""Собрать проезды сквозь дома из OSM и привязать их к контурам city.json.

Берёт tunnel=building_passage, covered=yes на highway и короткие tunnel=yes,
если путь проходит сквозь дом выше 8 м. Ручные достопримечательности, коттеджи
и низкие сараи пропускаются. Результат: data/arches.json.
"""
import json, math, os, sys, urllib.parse, urllib.request
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CITY = os.path.join(ROOT, 'data', 'city.json')
OUT = os.path.join(ROOT, 'data', 'arches.json')

# Локальная проекция city.json, восстановленная по якорям OSM.
MX = 57128.94489792568
LON0 = 37.92000851029587
KZ = -111393.82039539183
BZ = 6585769.749806416

LANDMARKS = {
    4, 9, 423, 424, 425, 484, 564, 576, 676, 677, 963, 1404, 1437, 1438, 1650, 1651,
    1734, 1735, 1759, 1768, 1773, 1818, 1827, 1833, 1858, 1924, 1966, 1974, 1978,
    2136, 2830, 2896, 2897, 2997, 3157, 3546, 5275, 5289, 5328, 5329,
}
COTTAGES = {
    1776, 1777, 1784, 1785, 1786, 1787, 1788,
    1822, 1823, 1824, 1825,
    1947, 1952, 1953, 1955, 1956, 1957, 1958, 1959, 1960, 1961, 1962, 1963, 1964, 1965, 1967,
    1970, 1971, 1972, 1975, 1976,
    3598, 3681, 4357, 4358, 5121,
}
DRIVE = {'service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'road', 'trunk'}
FOOT = {'footway', 'path', 'pedestrian', 'cycleway', 'steps'}
MIN_H = 8.0
CLEAR = 3.8
OVERPASS = 'https://overpass.private.coffee/api/interpreter'


def proj(lat, lon):
    return MX * (lon - LON0), KZ * lat + BZ


def pip(x, z, P):
    inside = False
    n = len(P)
    for i in range(n):
        x1, z1 = P[i]
        x2, z2 = P[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / ((z2 - z1) or 1e-15) + x1:
            inside = not inside
    return inside


def dist_edge(x, z, P):
    best = 1e9
    n = len(P)
    for i in range(n):
        ax, az = P[i]
        bx, bz = P[(i + 1) % n]
        dx, dz = bx - ax, bz - az
        L2 = dx * dx + dz * dz or 1e-12
        t = max(0.0, min(1.0, ((x - ax) * dx + (z - az) * dz) / L2))
        best = min(best, math.hypot(ax + dx * t - x, az + dz * t - z))
    return best


def seg_hit(a, b, c, d):
    ax, az = a
    bx, bz = b
    cx, cz = c
    dx, dz = d
    r_x, r_z = bx - ax, bz - az
    s_x, s_z = dx - cx, dz - cz
    den = r_x * s_z - r_z * s_x
    if abs(den) < 1e-10:
        return None
    t = ((cx - ax) * s_z - (cz - az) * s_x) / den
    u = ((cx - ax) * r_z - (cz - az) * r_x) / den
    if t < -0.02 or t > 1.02 or u < -0.02 or u > 1.02:
        return None
    t = max(0.0, min(1.0, t))
    u = max(0.0, min(1.0, u))
    return t, u, (ax + r_x * t, az + r_z * t)


def load_osm(path=None):
    if path and os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    q = '''[out:json][timeout:90];
(
  way["tunnel"="building_passage"](59.0868,37.8530,59.1492,38.0145);
  way["covered"="yes"]["highway"](59.0868,37.8530,59.1492,38.0145);
  way["tunnel"="yes"]["highway"](59.0868,37.8530,59.1492,38.0145);
);
out tags geom;'''
    req = urllib.request.Request(
        OVERPASS,
        data=urllib.parse.urlencode({'data': q}).encode(),
        headers={'User-Agent': 'gta-che-arches/1.0'},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def buildings(city):
    out = []
    for bi, b in enumerate(city['bld']):
        pp = b[4]
        P = [(pp[i] / 10.0, pp[i + 1] / 10.0) for i in range(0, len(pp), 2)]
        xs = [p[0] for p in P]
        zs = [p[1] for p in P]
        out.append({
            'bi': bi, 'P': P, 'h': b[1] / 10.0, 'fl': b[3],
            'x0': min(xs), 'x1': max(xs), 'z0': min(zs), 'z1': max(zs),
        })
    return out


def host_of(x, z, blds):
    best = None
    best_d = -1
    for b in blds:
        if x < b['x0'] - 1 or x > b['x1'] + 1 or z < b['z0'] - 1 or z > b['z1'] + 1:
            continue
        if pip(x, z, b['P']):
            d = dist_edge(x, z, b['P'])
            if d > best_d:
                best_d = d
                best = b
    return best, best_d


def crossings(p0, p1, P):
    hits = []
    n = len(P)
    for i in range(n):
        hit = seg_hit(p0, p1, P[i], P[(i + 1) % n])
        if not hit:
            continue
        t, u, pt = hit
        if hits and math.hypot(hits[-1][2][0] - pt[0], hits[-1][2][1] - pt[1]) < 0.4:
            continue
        hits.append((t, i, pt, u))
    hits.sort(key=lambda h: h[0])
    # drop near-duplicate hits at shared vertices
    clean = []
    for h in hits:
        if clean and math.hypot(clean[-1][2][0] - h[2][0], clean[-1][2][1] - h[2][1]) < 0.45:
            continue
        clean.append(h)
    return clean


def fit_opening(P, edge_i, pt, width, min_width):
    a = P[edge_i]
    c = P[(edge_i + 1) % len(P)]
    L = math.hypot(c[0] - a[0], c[1] - a[1]) or 1e-6
    ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
    s = (pt[0] - a[0]) * ux + (pt[1] - a[1]) * uz
    margin = 0.28
    width = min(width, L - margin * 2)
    if width < min_width:
        return None
    half = width / 2
    s = max(half + margin, min(L - half - margin, s))
    snapped = (a[0] + ux * s, a[1] + uz * s)
    return s, L, width, snapped


def clearance_of(tags, h):
    raw = tags.get('maxheight')
    val = CLEAR
    if raw and raw != 'default':
        try:
            val = float(str(raw).replace(',', '.').split()[0])
        except ValueError:
            val = CLEAR
    val = max(3.6, min(4.0, val if raw and raw != 'default' else CLEAR))
    if h < val + 1.3:
        return None
    return val


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ov.json'
    osm = load_osm(src if os.path.exists(src) else None)
    with open(CITY) as f:
        city = json.load(f)
    blds = buildings(city)
    skip = Counter()
    arches = []
    seen = set()

    for e in osm['elements']:
        tags = e.get('tags') or {}
        hw = tags.get('highway')
        kind = None
        if tags.get('tunnel') == 'building_passage':
            kind = 'building_passage'
        elif tags.get('covered') == 'yes' and hw:
            kind = 'covered'
        elif tags.get('tunnel') == 'yes' and hw:
            kind = 'tunnel'
        else:
            continue
        if hw not in DRIVE and hw not in FOOT:
            skip['highway'] += 1
            continue
        geom = e.get('geometry') or []
        if len(geom) < 2:
            skip['nogeom'] += 1
            continue
        pts = [proj(p['lat'], p['lon']) for p in geom]
        length = sum(math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) for i in range(1, len(pts)))
        if kind == 'tunnel' and length > 28:
            skip['long_tunnel'] += 1
            continue
        if length < 3.2 or length > 42:
            skip['length'] += 1
            continue
        mid = ((pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2)
        # sample a few points along the way; midpoint of a bent way can miss the house
        samples = [mid]
        if len(pts) > 2:
            samples.append(pts[len(pts) // 2])
        host = None
        depth = 0
        for sx, sz in samples:
            hst, d = host_of(sx, sz, blds)
            if hst and d > depth:
                host, depth = hst, d
        if not host:
            # endpoints may sit on the outline; probe slightly inward from the middle
            skip['no_host'] += 1
            continue
        bi = host['bi']
        if bi in LANDMARKS:
            skip['landmark'] += 1
            continue
        if bi in COTTAGES:
            skip['cottage'] += 1
            continue
        if host['fl']:
            skip['special'] += 1
            continue
        if host['h'] < MIN_H:
            skip['low'] += 1
            continue
        if depth < 1.4:
            skip['shallow'] += 1
            continue

        dx, dz = pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1]
        span = math.hypot(dx, dz) or 1
        ux, uz = dx / span, dz / span
        # extend past the OSM ends so a simplified outline still gets two facade hits
        ext = 10.0
        a = (pts[0][0] - ux * ext, pts[0][1] - uz * ext)
        b = (pts[-1][0] + ux * ext, pts[-1][1] + uz * ext)
        hits = crossings(a, b, host['P'])
        if len(hits) < 2:
            skip['no_cross'] += 1
            continue
        # facade hits nearest the OSM ends, so a jagged outline does not steal the opening
        h0 = min(hits, key=lambda h: math.hypot(h[2][0] - pts[0][0], h[2][1] - pts[0][1]))
        h1 = min(hits, key=lambda h: math.hypot(h[2][0] - pts[-1][0], h[2][1] - pts[-1][1]))
        if h0[1] == h1[1] or math.hypot(h0[2][0] - h1[2][0], h0[2][1] - h1[2][1]) < 4:
            chosen = None
            for i in range(len(hits) - 1):
                t0, t1 = hits[i][0], hits[i + 1][0]
                mx = a[0] + (b[0] - a[0]) * (t0 + t1) / 2
                mz = a[1] + (b[1] - a[1]) * (t0 + t1) / 2
                if pip(mx, mz, host['P']):
                    chosen = (hits[i], hits[i + 1])
                    break
            if not chosen:
                skip['no_cross'] += 1
                continue
            h0, h1 = chosen
        if h0[1] == h1[1]:
            skip['same_edge'] += 1
            continue
        pA, pB = h0[2], h1[2]
        through = math.hypot(pB[0] - pA[0], pB[1] - pA[1])
        if through < 4.0 or through > 36:
            skip['through'] += 1
            continue

        drive = 1 if hw in DRIVE else 0
        width = 5.2 if drive else 3.4
        min_width = 4.2 if drive else 2.8
        # facade opening grows when the passage meets the wall at an angle
        def facade_width(edge_i, base):
            aa = host['P'][edge_i]
            cc = host['P'][(edge_i + 1) % len(host['P'])]
            el = math.hypot(cc[0] - aa[0], cc[1] - aa[1]) or 1
            ex, ez = (cc[0] - aa[0]) / el, (cc[1] - aa[1]) / el
            # direction along passage vs edge tangent; opening = width / sin(angle)
            sinang = abs(ux * ez - uz * ex)
            sinang = max(0.45, sinang)
            return min(base / sinang, base + 1.6)

        fitA = fit_opening(host['P'], h0[1], pA, facade_width(h0[1], width), min_width)
        fitB = fit_opening(host['P'], h1[1], pB, facade_width(h1[1], width), min_width)
        if not fitA or not fitB:
            skip['narrow_facade'] += 1
            continue
        pA, pB = fitA[3], fitB[3]
        wA, wB = fitA[2], fitB[2]
        width = min(width, wA, wB)
        clear = clearance_of(tags, host['h'])
        if clear is None:
            skip['short_house'] += 1
            continue

        key = (bi, round(pA[0], 1), round(pA[1], 1), round(pB[0], 1), round(pB[1], 1))
        if key in seen:
            skip['dup'] += 1
            continue
        seen.add(key)
        arches.append({
            'bi': bi,
            'a': [round(pA[0], 2), round(pA[1], 2)],
            'b': [round(pB[0], 2), round(pB[1], 2)],
            'w': round(width, 2),
            'h': round(clear, 2),
            'd': drive,
            'ea': h0[1],
            'eb': h1[1],
            'wa': round(wA, 2),
            'wb': round(wB, 2),
            'osm': e['id'],
            'kind': kind,
            'hw': hw,
        })

    arches.sort(key=lambda r: (r['bi'], r['osm']))
    # compact runtime rows: building, ax, az, bx, bz, width, clearance, drive, edgeA, edgeB, openA, openB
    rows = [[
        r['bi'],
        int(round(r['a'][0] * 10)), int(round(r['a'][1] * 10)),
        int(round(r['b'][0] * 10)), int(round(r['b'][1] * 10)),
        int(round(r['w'] * 10)), int(round(r['h'] * 10)),
        r['d'], r['ea'], r['eb'],
        int(round(r['wa'] * 10)), int(round(r['wb'] * 10)),
    ] for r in arches]
    payload = {
        'src': 'OpenStreetMap, ODbL',
        'n': len(rows),
        'a': rows,
    }
    with open(OUT, 'w') as f:
        json.dump(payload, f, separators=(',', ':'))
        f.write('\n')

    print('arches', len(rows), 'drive', sum(r['d'] for r in arches), 'foot', sum(1 for r in arches if not r['d']))
    print('buildings', len(set(r['bi'] for r in arches)))
    print('kinds', dict(Counter(r['kind'] for r in arches)))
    print('skip', dict(skip))
    print('wrote', OUT, 'bytes', os.path.getsize(OUT))
    # a few central samples for manual checks
    central = [r for r in arches if abs(r['a'][0]) < 1200 and abs(r['a'][1]) < 1200]
    print('central', len(central))
    for r in central[:8]:
        print(' ', r['bi'], r['hw'], r['a'], r['b'], 'w', r['w'], 'h', r['h'])


if __name__ == '__main__':
    main()
