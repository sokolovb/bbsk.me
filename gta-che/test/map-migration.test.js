import test from 'node:test';
import assert from 'node:assert/strict';
import { MapModel } from '../src/map-model.js';
import { face } from '../src/kit.js';
import { level } from '../src/relief.js';
import { own } from '../src/buildings.js';
import { cottage } from '../src/cottages.js';
import { loadCityData, loadArchData } from './helpers.js';

test('MapModel footprints and levels match legacy decoded values on real map samples', async () => {
  const city = await loadCityData();
  const archJson = await loadArchData();
  const m = new MapModel(city, archJson.a);
  for (const bi of [0, 425, 1776, 3915, 5289]) {
    const b = m.buildings[bi];
    const rawP = city.bld[bi][4];
    assert.equal(b.footprint.length, rawP.length / 2);
    for (let i = 0; i < b.footprint.length; i++) {
      assert.ok(Math.abs(b.footprint[i][0] - rawP[i * 2] / 10) < 1e-9);
      assert.ok(Math.abs(b.footprint[i][1] - rawP[i * 2 + 1] / 10) < 1e-9);
    }
    const lim = (own.has(bi) || cottage.has(bi) || b.flags) ? 0.012 : 0.02;
    const expectedL = level(b.footprint, b.center, lim, m.E);
    const x = b.center[0] + 3, z = b.center[1] - 2;
    assert.ok(Math.abs(b.level(x, z) - expectedL(x, z)) < 1e-9);
  }
  assert.equal(m.buildings[5116].removed, true);
  assert.equal(m.buildings[3915].removed, false);
});

test('kit.face consumes MapModel records without raw bld decoration', async () => {
  const city = await loadCityData();
  const m = new MapModel(city, []);
  const C = { model: m, nearestRoad: () => null };
  const S = [0, 1];
  const f = face(C, 425, S);
  assert.ok(f && f.L > 0);
  assert.equal(typeof f.k.x, 'number');
});
