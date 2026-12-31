import test from 'node:test';
import assert from 'node:assert/strict';
import { MapModel, FH, BW } from '../src/map-model.js';
import { FH as AFH, BW as ABW } from '../src/arches.js';
import { initRelief, E as legacyE } from '../src/relief.js';
import { loadCityData, loadArchData } from './helpers.js';

test('MapModel decodes real datasets once without mutating raw JSON', async () => {
  const city = await loadCityData();
  const archJson = await loadArchData();
  const before = JSON.stringify(city);

  const m = new MapModel(city, archJson.a);
  assert.equal(JSON.stringify(city), before, 'raw input JSON stays byte-identical');
  assert.equal(city.bld[0].L, undefined);
  assert.equal(city.ways[0].w, undefined);

  assert.equal(m.buildings.length, 6492);
  assert.equal(m.roads.length, city.ways.length);
  assert.equal(m.arches.length, 109);
  assert.equal(m.archBy.get(37).length, 1);

  const st = m.buildings[3915];
  assert.equal(st.id, 3915);
  assert.equal(st.style, city.bld[3915][0]);
  assert.equal(st.height, 7, 'catalog override height used when defined');
  assert.equal(st.sourceHeight, city.bld[3915][1] / 10);
  assert.ok(Math.abs(st.footprint[0][0] - city.bld[3915][4][0] / 10) < 1e-9);
  assert.ok(Number.isFinite(st.level(st.center[0], st.center[1])));
  assert.equal(typeof st.level.hang, 'number');
  assert.ok(Object.isFrozen(st));

  const road = m.roads[0];
  assert.equal(road.width, city.ways[0][2] / 10);
  assert.equal(road.class, city.ways[0][0]);
  assert.ok(Math.abs(road.points[0][0] - city.v[city.ways[0][5][0] * 3] / 10) < 1e-9);

  assert.equal(FH, AFH, 'arches and MapModel share the exact same FH array');
  assert.equal(BW, ABW, 'arches and MapModel share the exact same BW array');
  assert.deepEqual(FH, [3, 3.6, 3.05, 3.05, 3.05, 7, 3, 3.6]);
});

test('MapModel relief and level sampling are self-contained and match legacy relief math', async () => {
  const city = await loadCityData();
  const m = new MapModel(city, []);
  initRelief(city, city.b[0], city.b[1], Math.ceil((city.b[2] - city.b[0]) / 240), Math.ceil((city.b[3] - city.b[1]) / 240));
  for (const [x, z] of [[0, 0], [1200.3, -450.7], [-2000, 1500], [m.bounds.x0 + 30, m.bounds.z1 - 30]]) {
    assert.ok(Math.abs(m.E(x, z) - legacyE(x, z)) < 1e-4, `relief parity at ${x},${z}`);
  }
  // m was built without global initRelief having been called first, so its building planes do not depend on global state
  assert.ok(Number.isFinite(m.buildings[100].level(...m.buildings[100].center)));
});
