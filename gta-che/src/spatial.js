import { clamp } from './geo.js';
import { inCorridor } from './arches.js';
import { E as reliefE } from './relief.js';

export const WATER = -1.7;
const SC = 32, EC = 16;

export const pip = (x, z, P) => {
  let k = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k;
  }
  return k;
};

const wallKey = (i, j) => i * 8192 + j;

export class Spatial {
  constructor(backend) { this.b = backend; }

  terrain(x, z) { return this.b.terrain(x, z); }

  ground(x, z, y = 0) {
    let best = this.b.terrain(x, z), onDeck = false, onIce = best <= WATER;
    if (onIce) best = WATER;
    let cap = -99;
    const c = this.b.deckCell(x, z);
    if (c) for (const e of c) {
      const dx = e.bx - e.ax, dz = e.bz - e.az, L2 = dx * dx + dz * dz, t0 = ((x - e.ax) * dx + (z - e.az) * dz) / L2, t = clamp(t0, 0, 1), ox = e.ax + dx * t - x, oz = e.az + dz * t - z;
      if (ox * ox + oz * oz > e.hw * e.hw) continue;
      const h = this.relH(e, x, z, t);
      if (h > y + 1.1) continue;
      if (t0 < 0 || t0 > 1) { if (h > cap) cap = h } else if (h > best) { best = h; onDeck = true; onIce = false; }
    }
    if (cap > best + (onDeck ? 1.5 : 0)) { best = cap; onDeck = true; onIce = false; }
    return { height: best, onDeck, onIce };
  }

  deckY(x, z, cx, cz, h) {
    const E = this.b.E, k = h > 1 ? 1 : h;
    return h + (k < 1 ? E(x, z) * (1 - k) : 0) + (k > 0 ? E(cx, cz) * k : 0);
  }

  relH(e, x, z, t) {
    if (e.ha <= .05 && e.hb <= .05) return 0;
    const E = this.b.E, cx = e.ax + (e.bx - e.ax) * t, cz = e.az + (e.bz - e.az) * t, h = Math.max(0, e.ya + (e.yb - e.ya) * t - E(cx, cz));
    return this.deckY(x, z, cx, cz, h) - E(x, z);
  }

  bank(x, z, y) {
    const c = this.b.deckCell(x, z);
    if (c) for (const e of c) {
      if (e.br) continue;
      const dx = e.bx - e.ax, dz = e.bz - e.az, t = clamp(((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz), 0, 1);
      if (Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) < e.hw && this.relH(e, x, z, t) > y + 1.1) return true;
    }
    return false;
  }

  step(o, nx, nz) {
    const m = 12, B = this.b.bounds;
    nx = clamp(nx, B.x0 + m, B.x1 - m); nz = clamp(nz, B.z0 + m, B.z1 - m);
    const g0s = this.ground(o.x, o.z, o.y), g0 = g0s.height, deck = g0s.onDeck && g0 > 1.4;
    const ok = (x, z) => { const gs = this.ground(x, z, o.y), g = gs.height; if (deck && g < g0 - 1 && o.y < g0 + 1.3) return false; return g > .9 || !this.bank(x, z, o.y); };
    if (ok(nx, nz)) { o.x = nx; o.z = nz; return true; }
    if (ok(nx, o.z)) o.x = nx; else if (ok(o.x, nz)) o.z = nz;
    return false;
  }

  collide(o, r, trees = true) {
    let hit = null;
    const i0 = Math.floor((o.x - r) / EC), i1 = Math.floor((o.x + r) / EC), j0 = Math.floor((o.z - r) / EC), j1 = Math.floor((o.z + r) / EC);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = wallKey(i, j), c = this.b.wallCell(k);
      if (c) for (const s of c) {
        if (o.y > s[4] - .3 || o.y + 1.5 < s[5]) continue;
        const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((o.x - s[0]) * dx + (o.z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1), ex = o.x - s[0] - dx * t, ez = o.z - s[1] - dz * t, d = Math.hypot(ex, ez);
        if (d < r && d > 1e-6) { o.x += ex / d * (r - d); o.z += ez / d * (r - d); hit = [ex / d, ez / d]; }
      }
      const q = trees && this.b.cylCell(k);
      if (q && o.y < 4) for (const s of q) {
        const ex = o.x - s[0], ez = o.z - s[1], d = Math.hypot(ex, ez), R = r + s[2];
        if (d < R && d > 1e-6) { o.x += ex / d * (R - d); o.z += ez / d * (R - d); hit = [ex / d, ez / d]; }
      }
    }
    return hit;
  }

  ray(ax, ay, az, bx, by, bz) {
    let best = 1;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), n = Math.ceil(L / 8) + 1, seen = new Set;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (t - 8 / (L + .01) > best) break;
      const ci = Math.floor((ax + dx * t) / EC), cj = Math.floor((az + dz * t) / EC);
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        const k = wallKey(ci + u, cj + v);
        if (seen.has(k)) continue; seen.add(k);
        const c = this.b.wallCell(k);
        if (!c) continue;
        for (const s of c) {
          const ex = s[2] - s[0], ez = s[3] - s[1], D = dx * ez - dz * ex;
          if (Math.abs(D) < 1e-9) continue;
          const px = s[0] - ax, pz = s[1] - az, q = (px * ez - pz * ex) / D, w = (px * dz - pz * dx) / D;
          if (q > 0 && q < best && w >= 0 && w <= 1) { const y = ay + (by - ay) * q; if (y < s[4] && y > s[5]) best = q; }
        }
      }
    }
    return best;
  }

  inPassage(x, z) {
    for (const r of this.b.arches) if (inCorridor(r, x, z)) return true;
    return false;
  }

  inBuilding(x, z) {
    for (const b of this.b.buildings) {
      if (b.removed) continue;
      const c = b.center, P = b.footprint;
      if (!P.length || Math.abs(c[0] - x) > 160 || Math.abs(c[1] - z) > 160) continue;
      if (pip(x, z, P)) return true;
    }
    return false;
  }

  contains(x, z) { return !this.inPassage(x, z) && this.inBuilding(x, z); }

  walkable(x, z, r = 1.05) {
    if (this.terrain(x, z) < 0 || this.contains(x, z)) return false;
    const o = { x, z, y: 0 };
    if (this.collide(o, r)) return false;
    const n = this.b.nearestRoad(x, z, 24);
    return !(n && n.d < n.e.w / 2 + .45);
  }

  freeSpot(x, z) {
    for (let r = 0; r < 80; r += 3) for (let a = 0; a < 6.28; a += .6) {
      const t = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, y: 0 };
      if (this.terrain(t.x, t.z) < 0 || this.contains(t.x, t.z) || this.collide({ ...t }, 1)) continue;
      return { x: t.x, z: t.z };
    }
    return null;
  }
}

export class CitySpatial extends Spatial {
  constructor(city) {
    super({
      bounds: { x0: city.x0, z0: city.z0, x1: city.x1, z1: city.z1 },
      E: (x, z) => (city.model ? city.model.E(x, z) : reliefE(x, z)),
      terrain: (x, z) => city.terrain(x, z),
      deckCell: (x, z) => city.spec && city.spec.get(Math.floor(x / SC) * 4096 + Math.floor(z / SC)),
      wallCell: k => city.walls && city.walls.get(k),
      cylCell: k => city.cyls && city.cyls.get(k),
      nearestRoad: (x, z, r) => city.nearestRoad(x, z, r),
      get buildings() { return city.model.buildings; },
      get arches() { return city.model.arches; },
    });
  }
}

export class FixtureSpatial extends Spatial {
  constructor(o = {}) {
    const walls = new Map, cyls = new Map;
    const addW = (ax, az, bx, bz, h, y = -9) => {
      const s = [ax, az, bx, bz, h, y], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 6) + 1;
      let last = -1;
      for (let i = 0; i <= n; i++) {
        const k = wallKey(Math.floor((ax + (bx - ax) * i / n) / EC), Math.floor((az + (bz - az) * i / n) / EC));
        if (k === last) continue; last = k;
        let c = walls.get(k); if (!c) walls.set(k, c = []); if (!c.includes(s)) c.push(s);
      }
    };
    for (const w of o.walls || []) addW(w[0], w[1], w[2], w[3], w[4], w[5] ?? -9);
    for (const c of o.cyls || []) {
      const k = wallKey(Math.floor(c[0] / EC), Math.floor(c[1] / EC));
      let q = cyls.get(k); if (!q) cyls.set(k, q = []); q.push(c);
    }
    const decks = (o.decks || []).map(e => ({ ...e, ya: e.ya ?? e.ha ?? 0, yb: e.yb ?? e.hb ?? 0 }));
    const bounds = o.bounds || { x0: -1000, z0: -1000, x1: 1000, z1: 1000 };
    super({
      bounds,
      E: o.E || (() => 0),
      terrain: o.terrain || (() => 0),
      deckCell: () => decks,
      wallCell: k => walls.get(k),
      cylCell: k => cyls.get(k),
      nearestRoad: o.nearestRoad || (() => null),
      buildings: o.buildings || [],
      arches: o.arches || [],
    });
  }
}
