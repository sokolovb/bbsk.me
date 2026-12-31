import test from 'node:test';
import assert from 'node:assert/strict';
import { TrackPath, TrackNetwork } from '../src/track.js';
import { MapModel } from '../src/map-model.js';
import { City } from '../src/city.js';
import { loadCityData } from './helpers.js';

test('TrackPath arc-length at, closest and pose on known L-polyline', () => {
  const tp = new TrackPath([[0, 0], [10, 0], [10, 10]]);
  assert.equal(tp.len, 20);
  assert.deepEqual(tp.at(5), [5, 0]);
  assert.deepEqual(tp.at(15), [10, 5]);
  const c = tp.closest(6, 2);
  assert.equal(c.d, 2);
  assert.equal(c.s, 6);

  const straight = new TrackPath([[0, 0], [0, 30]]);
  const p = straight.pose(15, 4.5);
  assert.ok(Math.abs(p.x - 0) < 1e-9 && Math.abs(p.z - 15) < 1e-9);
  assert.ok(Math.abs(p.h) < 1e-9, 'heading along +Z is zero');
});

test('TrackNetwork steps through a synthetic junction honoring switch side', () => {
  const na = { x: 0, z: 0, out: [] }, nb = { x: 10, z: 0, out: [] };
  const mk = (pts, naRef, nbRef) => {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1], na: naRef, nb: nbRef };
  };
  // edge0 goes x 0..10 along z=0; edge1 continues straight z=0 to x=20; edge2 branches toward z=+10
  const e0 = mk([[0, 0], [10, 0]], na, nb);
  const e1 = mk([[10, 0], [20, 0]], nb, { x: 20, z: 0, out: [] });
  const e2 = mk([[10, 0], [10, 10]], nb, { x: 10, z: 10, out: [] });
  e1.a = [10, 0]; e1.b = [20, 0]; e0.a = [0, 0]; e0.b = [10, 0]; e2.a = [10, 0]; e2.b = [10, 10];
  na.out = [0]; nb.out = [0, 1, 2]; e1.nb.out = [1]; e2.nb.out = [2];
  const net = { edges: [e0, e1, e2], nodes: [na, nb] };
  const tn = new TrackNetwork(net, { sample: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0] });

  const straightStep = tn.step(0, 8, 1, 5, 1);
  assert.equal(straightStep.re, 1, 'straight-ish branch selected for sw=1 vs turn');
  assert.ok(Math.abs(straightStep.s0 - 3) < 1e-9);
  const branchStep = tn.step(0, 8, 1, 5, -1);
  // left/right choice depends on angle signs; assert it crosses junction onto one of the two outgoing edges with consistent remaining length
  assert.deepEqual([straightStep.re, branchStep.re].sort(), [1, 2], "left and right switch choices select the two distinct outgoing tracks");
  assert.ok(Math.abs(branchStep.s0 - 3) < 1e-9, "remaining 3m after junction is preserved on chosen branch");
});

test('TrackNetwork snap and step work on real tram network from city dataset', async () => {
  const city = await loadCityData();
  const m = new MapModel(city, []);
  // Dense polylines using MapModel meter trams (2D -> [x,z,0] triples expected by buildRailNet)
  const rails = m.trams.map(line => line.map(p => [p[0], p[1], 0])).filter(p => p.length > 1);
  const host = Object.create(City.prototype);
  host.rails = rails;
  host.buildRailNet();
  const tn = new TrackNetwork(host.railNet, { sample: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0] });

  const e0 = host.railNet.edges.find(e => e.len > 60);
  const mid = tn.at(host.railNet.edges.indexOf(e0), e0.len / 2);
  const snap = tn.snap(mid[0], mid[1], 0);
  assert.ok(snap, 'midpoint of a real tram edge snaps onto track');
  const stepped = tn.step(snap.re, snap.s0, snap.dr, 4, 0);
  assert.ok(Number.isFinite(stepped.s0) && stepped.re >= 0);
  const p = tn.at(stepped.re, stepped.s0);
  assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]));
});
