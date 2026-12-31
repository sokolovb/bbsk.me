import { clamp, lerp, angd } from './geo.js';

export class TrackPath {
  constructor(points, opts = {}) {
    this.pts = points;
    this.sample = opts.sample || ((a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    this.endInset = opts.endInset || 0;
    this.yFn = opts.yFn || null;
    this.center = opts.center || 'avg';
    this.cum = [0];
    for (let i = 1; i < points.length; i++) {
      this.cum.push(this.cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    this.len = points.length ? this.cum[points.length - 1] : 0;
  }

  at(s) {
    if (this.pts.length < 2) return this.pts[0] ? this.pts[0].slice() : [0, 0];
    s = clamp(s, 0, Math.max(0, this.len - this.endInset));
    const q = this.cum;
    let i = 1;
    while (i < q.length - 1 && q[i] < s) i++;
    const a = this.pts[i - 1], b = this.pts[i], t = (s - q[i - 1]) / (q[i] - q[i - 1] || 1);
    return this.sample(a, b, t);
  }

  closest(x, z) {
    let bd = 1e9, bs = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1);
      const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; bs = this.cum[i - 1] + Math.hypot(px - a[0], pz - a[1]); }
    }
    return { d: bd, s: bs };
  }

  pose(s, span) {
    const a = this.at(s + span), b = this.at(s - span), m = this.at(s);
    const yv = p => (this.yFn ? this.yFn(p[0], p[1], p[2]) : (p[2] || 0));
    const ya = yv(a), yb = yv(b), mid = this.center === 'mid';
    const x = mid ? m[0] : (a[0] + b[0]) / 2, z = mid ? m[1] : (a[1] + b[1]) / 2, y = mid ? yv(m) : (ya + yb) / 2;
    return { x, z, y, h: Math.atan2(a[0] - b[0], a[1] - b[1]), pit: -Math.atan2(ya - yb, Math.abs(span * 2) || 1) };
  }
}

export class TrackNetwork {
  constructor(railNet, opts = {}) {
    this.net = railNet;
    const sample = opts.sample || ((a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2] || 0, b[2] || 0, t)]);
    this.paths = railNet.edges.map(ed => new TrackPath(ed.pts, { sample, endInset: 0 }));
  }

  at(e, s) {
    const ed = this.net.edges[e];
    return this.paths[e].at(clamp(s, 0, ed.len));
  }

  snap(x, z, h) {
    let best = null, bd = 14;
    this.net.edges.forEach((ed, ei) => {
      for (let i = 1; i < ed.pts.length; i++) {
        const a = ed.pts[i - 1], b = ed.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
        if (d < bd) {
          bd = d;
          const s = ed.cum[i - 1] + Math.hypot(dx, dz) * t, hd = Math.atan2(dx, dz);
          best = { re: ei, s0: s, dr: Math.abs(angd(h, hd)) < 1.7 ? 1 : -1 };
        }
      }
    });
    return best;
  }

  step(re, s0, dr, ds, sw) {
    const N = this.net;
    let left = ds;
    for (let n = 0; n < 8 && Math.abs(left) > 1e-4; n++) {
      const e = N.edges[re], fwd = left >= 0, td = fwd ? dr : -dr;
      if (td > 0) {
        const room = e.len - s0;
        if (Math.abs(left) <= room) { s0 += td * Math.abs(left); left = 0; break; }
        left -= (fwd ? 1 : -1) * room; s0 = e.len;
      } else {
        const room = s0;
        if (Math.abs(left) <= room) { s0 += td * Math.abs(left); left = 0; break; }
        left -= (fwd ? 1 : -1) * room; s0 = 0;
      }
      const node = td > 0 ? e.nb : e.na;
      if (node.out.length < 2) { left = 0; break; }
      const h = this.heading(re, s0, td), opts = [];
      for (const oi of node.out) {
        if (oi === re) continue;
        const o = N.edges[oi], fromA = o.na === node;
        opts.push({ oi, fromA, a: angd(h, this.heading(oi, fromA ? 0 : o.len, fromA ? 1 : -1)) });
      }
      if (!opts.length) { left = 0; break; }
      let pick = opts[0];
      if (sw < 0) { for (const o of opts) if (o.a < pick.a) pick = o; }
      else if (sw > 0) { for (const o of opts) if (o.a > pick.a) pick = o; }
      else { for (const o of opts) if (Math.abs(o.a) < Math.abs(pick.a)) pick = o; }
      re = pick.oi;
      const into = pick.fromA ? 1 : -1;
      dr = fwd ? into : -into;
      s0 = into > 0 ? 0 : N.edges[re].len;
    }
    return { re, s0, dr };
  }

  heading(re, s0, dr) {
    const ed = this.net.edges[re], a = this.at(re, clamp(s0 + 1.2 * dr, 0, ed.len)), b = this.at(re, clamp(s0 - 1.2 * dr, 0, ed.len));
    return Math.atan2(a[0] - b[0], a[1] - b[1]);
  }
}
