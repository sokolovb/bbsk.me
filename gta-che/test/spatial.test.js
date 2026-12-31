import test from 'node:test';
import assert from 'node:assert/strict';
import { Spatial, CitySpatial, FixtureSpatial, WATER } from '../src/spatial.js';
import { City } from '../src/city.js';
import { initRelief } from '../src/relief.js';
import { loadCityData, loadArchData } from './helpers.js';

function realCitySpatial(city, m) {
  // Reuse the pure graph/index initialization of City on a plain object (no Three scene, canvas, or fetch).
  const o = Object.create(City.prototype);
  o.d = city; o.model = m; o.x0 = m.x0; o.z0 = m.z0; o.x1 = m.x1; o.z1 = m.z1; o.nx = m.nx; o.nz = m.nz;
  o.V = city.v; o.ways = m.roads; o.names = city.names;
  o.initTerrain();
  initRelief(city, m.x0, m.z0, m.nx, m.nz);
  o.initGraph();
  o.walls = new Map; o.cyls = new Map;
  for (const b of m.buildings) {
    if (b.removed) continue;
    const P = b.footprint;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], c = P[(i + 1) % P.length];
      o.addWall(a[0], a[1], c[0], c[1], b.height);
    }
  }
  return new CitySpatial(o);
}

test('CitySpatial ground returns an independent value object with height, onDeck, onIce and never mutates city', async () => {
  const city = await loadCityData();
  const archJson = await loadArchData();
  const { MapModel } = await import('../src/map-model.js');
  const m = new MapModel(city, archJson.a);
  const o = Object.create(City.prototype);
  o.d = city; o.x0 = m.x0; o.z0 = m.z0; o.x1 = m.x1; o.z1 = m.z1;
  o.terrain = (x, z) => m.terrain(x, z);
  const sp = realCitySpatial(city, m);

  let icePt = null, dryPt = null;
  for (let x = m.x0 + 200; x < m.x1 - 200 && (!icePt || !dryPt); x += 37) {
    for (let z = m.z0 + 200; z < m.z1 - 200 && (!icePt || !dryPt); z += 53) {
      if (!icePt && m.terrain(x, z) < -3) icePt = [x, z];
      if (!dryPt && m.terrain(x, z) === 0) dryPt = [x, z];
    }
  }
  assert.ok(icePt && dryPt);
  const sIce = sp.ground(icePt[0], icePt[1], 0);
  assert.deepEqual(Object.keys(sIce).sort(), ['height', 'onDeck', 'onIce']);
  assert.equal(sIce.onIce, true);
  assert.equal(sIce.height, WATER);
  const snapshot = { ...sIce };
  const sDry = sp.ground(dryPt[0], dryPt[1], 0);
  assert.equal(sDry.onIce, false);
  assert.deepEqual(sIce, snapshot, 'later ground calls never mutate earlier results');
  assert.equal('onDeck' in sp, false, 'Spatial itself keeps no side-channel flags');
});

test('CitySpatial contains, passage exemption, wall collision and rays work on real map geometry', async () => {
  const city = await loadCityData();
  const archJson = await loadArchData();
  const { MapModel } = await import('../src/map-model.js');
  const m = new MapModel(city, archJson.a);
  const sp = realCitySpatial(city, m);

  assert.equal(sp.contains(m.bounds.x0 + 40, m.bounds.z0 + 40), false);
  let insideFound = false;
  for (const b of m.buildings.slice(100, 200)) {
    if (b.removed || !b.footprint.length) continue;
    const c = b.center;
    if (sp.inBuilding(c[0], c[1])) { insideFound = true; break; }
  }
  assert.ok(insideFound, 'at least one real building center lies inside its footprint');

  const a = m.arches[0];
  const mx = (a.ax + a.bx) / 2, mz = (a.az + a.bz) / 2;
  assert.equal(sp.inPassage(mx, mz), true, 'arch corridor midpoint is a passage');

  // Wall collision: place a circle directly on an exterior wall edge of a building.
  const b = m.buildings[425];
  const p0 = b.footprint[0], p1 = b.footprint[1];
  const wx = (p0[0] + p1[0]) / 2, wz = (p0[1] + p1[1]) / 2;
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); const nx = -(p1[1] - p0[1]) / len, nz = (p1[0] - p0[0]) / len; const px = wx + nx * 0.15, pz = wz + nz * 0.15; const o = { x: px, z: pz, y: 0 };
  const n = sp.collide(o, 0.4);
  assert.ok(n && Math.hypot(o.x - px, o.z - pz) > 0.05, 'circle on wall is pushed out');
  const r = sp.ray(wx, 1, wz - 10, wx, 1, wz + 10);
  assert.ok(r > 0 && r < 1, 'ray crossing a wall reports fraction < 1');
});

test('FixtureSpatial resolves wall collisions, deck step safety, occupancy and free spots without WebGL', () => {
  const fs = new FixtureSpatial({
    decks: [{ ax: -10, az: 30, bx: 10, bz: 30, ha: 3, hb: 3, hw: 3, br: 1 }],
    terrain: (x, z) => (z < -20 ? -3 : 0),
    walls: [[-5, -5, 5, -5, 3, -9], [5, -5, 5, 5, 3, -9], [5, 5, -5, 5, 3, -9], [-5, 5, -5, -5, 3, -9]],
    buildings: [{ center: [0, 0], footprint: [[-5, -5], [5, -5], [5, 5], [-5, 5]], removed: false }],
  });
  assert.equal(fs.contains(0, 0), true);
  assert.equal(fs.contains(8, 0), false);
  assert.equal(fs.terrain(0, -25) < 0, true);
  assert.equal(fs.ground(0, -25, 0).onIce, true);
  assert.equal(fs.ground(0, 0, 0).onIce, false);

  const hit = fs.collide({ x: 4.8, z: 0, y: 0 }, 0.5);
  assert.ok(hit, 'near-wall circle collides');
  assert.equal(fs.ray(-10, 1, 0, 10, 1, 0) < 1, true);
  assert.equal(fs.ray(-10, 1, 30, 10, 1, 30), 1);

  const spot = fs.freeSpot(0, 0, { maxR: 40 });
  assert.ok(spot && !fs.contains(spot.x, spot.z));
  assert.ok(Spatial.prototype.step); const dk = fs.ground(0, 30, 3); assert.equal(dk.onDeck, true); assert.ok(Math.abs(dk.height - 3) < 1e-9);
});
