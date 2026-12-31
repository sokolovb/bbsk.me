import { decodeArches, indexArches } from './arches.js';
import { makeRelief, level } from './relief.js';
import { own, height, gone } from './buildings.js';
import { cottage } from './cottages.js';
export { FH, BW } from './style.js';

const CH = 240;
const freezePts = P => Object.freeze(P.map(p => Object.freeze(p.slice())));

export class MapModel {
  constructor(d, archRows = [], opts = {}) {
    this.raw = d;
    [this.x0, this.z0, this.x1, this.z1] = d.b;
    this.bounds = Object.freeze({ x0: this.x0, z0: this.z0, x1: this.x1, z1: this.z1 });
    this.nx = Math.ceil((this.x1 - this.x0) / CH);
    this.nz = Math.ceil((this.z1 - this.z0) / CH);
    this.E = opts.E || makeRelief(d, this.x0, this.z0, this.nx, this.nz);

    const [w, h, s] = d.wg;
    this.dw = w; this.dh = h; this.ds = s;
    this.dep = new Uint8Array(w * h);
    let k = 0;
    for (let i = 0; i < d.wr.length; i += 2) { this.dep.fill(d.wr[i], k, k + d.wr[i + 1]); k += d.wr[i + 1]; }

    this.names = d.names;
    this.poi = Object.fromEntries(Object.entries(d.poi).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v]));
    this.svc = d.svc;
    this.areas = d.areas;
    this.trees = d.trees;
    this.chimneys = d.chim;

    this.buildings = Object.freeze(d.bld.map((b, bi) => {
      const [st, H, , fl, pp] = b;
      const P = [];
      for (let i = 0; i < pp.length; i += 2) P.push([pp[i] / 10, pp[i + 1] / 10]);
      let cx = 0, cz = 0;
      for (const p of P) { cx += p[0] / P.length; cz += p[1] / P.length; }
      const lim = (own.has(bi) || cottage.has(bi) || b[3]) ? 0.012 : 0.02;
      const L = level(P, [cx, cz], lim, this.E);
      return Object.freeze({
        id: bi,
        style: st,
        sourceHeight: H / 10,
        height: height(bi) || H / 10,
        flags: fl,
        removed: gone.has(bi),
        footprint: freezePts(P),
        center: Object.freeze([cx, cz]),
        level: L,
        lim,
      });
    }));

    this.roads = Object.freeze(d.ways.map((w0, wi) => {
      const [c, nm, W, one, br, ids] = w0;
      const points = ids.map(i => [d.v[i * 3] / 10, d.v[i * 3 + 1] / 10]);
      const heights = ids.map(i => d.v[i * 3 + 2] / 10);
      return Object.freeze({
        id: wi,
        class: c,
        nameIndex: nm,
        name: d.names[nm] || '',
        width: W / 10,
        oneWay: !!one,
        bridge: br,
        vertexIds: Object.freeze(ids.slice()),
        points: freezePts(points),
        heights: Object.freeze(heights),
      });
    }));

    this.arches = Object.freeze(decodeArches(archRows));
    this.archBy = indexArches(this.arches);

    const flatPts = r => {
      const o = [];
      for (let i = 0; i < r.length; i += 2) o.push([r[i] / 10, r[i + 1] / 10]);
      return o;
    };
    this.rails = Object.freeze(d.rail.map(r => freezePts(flatPts(r))));
    this.trams = Object.freeze(d.tram.map(r => freezePts(flatPts(r))));
  }

  terrain(x, z) {
    const fx = (x - this.x0) / this.ds - 0.5, fz = (z - this.z0) / this.ds - 0.5, i = Math.floor(fx), j = Math.floor(fz);
    const D = (a, b) => a < 0 || b < 0 || a >= this.dw || b >= this.dh ? 0 : this.dep[b * this.dw + a];
    const u = fx - i, v = fz - j;
    const l = (a, b, t) => a + (b - a) * t;
    return -1.15 * l(l(D(i, j), D(i + 1, j), u), l(D(i, j + 1), D(i + 1, j + 1), u), v);
  }
}
