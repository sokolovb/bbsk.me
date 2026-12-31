import test from 'node:test';
import assert from 'node:assert/strict';
import { Catalog, createCatalog } from '../src/catalog.js';
import { MapModel } from '../src/map-model.js';
import { own } from '../src/buildings.js';
import { cottage } from '../src/cottages.js';
import { loadCityData } from './helpers.js';

test('catalog covers landmark and cottage IDs once with uniform entry shape', async () => {
  const city = await loadCityData();
  const m = new MapModel(city, []);
  const cat = createCatalog().bindModel(m);
  assert.ok(cat instanceof Catalog);
  assert.equal(typeof cat.entries.length, 'number');
  const seen = new Set();
  for (const e of cat.entries) {
    assert.ok(Array.isArray(e.ids));
    assert.ok(e.heights && typeof e.heights === 'object');
    assert.ok(Array.isArray(e.discovery));
    assert.equal(typeof e.build, 'function');
    for (const id of e.ids) {
      assert.ok(!seen.has(id), `duplicate catalog ID ${id}`);
      seen.add(id);
    }
  }
  for (const id of own) assert.ok(cat.owns(id), `own ID ${id} handled by catalog`);
  for (const id of cottage) assert.ok(cat.owns(id) && cat.isCottage(id), `cottage ${id} owned`);
  assert.equal(cat.owns(0), false);
  assert.equal(seen.size, own.size + cottage.size);

  const stad = cat.entries.find(e => e.ids.includes(3915));
  assert.deepEqual(stad.ids, [3915, 3916, 3917]);
  assert.equal(stad.heights[3917], 8.8);
  assert.ok(stad.behaviors && stad.behaviors.skate);
  assert.ok(cat.excludesTree(-1073.07, -520.4), 'stadium field center excludes trees');
  assert.equal(cat.excludesTree(m.bounds.x0 + 12, m.bounds.z1 - 12), false, 'far map corner not excluded by stadium');

  const cid = [...cottage][0];
  assert.equal(cat.wallHeight(cid, 9), 6.55, 'catalog collision wall height matches cottage geometry H=6.55');
});

test('skating behavior hook initializes and advances plain skater state', () => {
  const cat = createCatalog();
  const sk = cat.behavior('skate');
  assert.ok(sk && sk.center && sk.quota > 0);
  const m = {};
  sk.spawn(m);
  assert.equal(m.anim, 'skate');
  assert.equal(m.behavior, 'skate');
  assert.ok(Number.isFinite(m.x) && Number.isFinite(m.z));
  const p0 = [m.x, m.z];
  sk.step(m, 0.1, { slide() {} });
  assert.ok(Math.hypot(m.x - p0[0], m.z - p0[1]) > 0.05, 'skater moved along the rink');
});

test('generic pipeline registers deferred colliders and discoveries from metadata/results', () => {
  const e1 = {
    ids: [7], heights: {}, discovery: [{ name: 'Centered' }],
    build() {}, // returns undefined -> pipeline falls back to building center
  };
  const e2 = {
    ids: [], heights: {}, discovery: [{ name: 'Returned Point' }],
    build(ctx) { ctx.pendWalls.push([0, 0, 2, 0, 3]); return [10.4, 20.6]; },
  };
  const e3 = {
    ids: [], heights: {}, discovery: [{ name: 'POI Name', poi: true, at: [1, 2] }],
    build() {},
  };
  const cat = new Catalog({ entries: [e1, e2, e3], cottageIds: new Set() });
  const addedWalls = [];
  const model = { buildings: { 7: { id: 7, center: [30.2, -4.7] } } };
  const city = { model, d: { poi: {} }, sights: {}, addWall: (...a) => addedWalls.push(a) };
  cat.buildPipeline(city, { materials: false, cityscape: false });
  assert.deepEqual(city.sights.Centered, [30, -5]);
  assert.deepEqual(city.sights['Returned Point'], [10, 21]);
  assert.equal('POI Name' in city.sights, false, 'POI-flagged discoveries stay off the extra sights list');
  assert.deepEqual(addedWalls, [[0, 0, 2, 0, 3]], 'pipeline drained deferred walls into collider store');
});
