import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp } from '../src/geo.js';
import { decodeArches } from '../src/arches.js';
import { loadCityData, loadArchData } from './helpers.js';

test('Node resolves bare three imports to the vendored module', () => {
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(-3, 0, 10), 0);
});

test('real city and arch datasets load from disk for headless tests', async () => {
  const city = await loadCityData();
  const archJson = await loadArchData();
  assert.equal(city.bld.length, 6492);
  assert.equal(archJson.n, 109);
  const arches = decodeArches(archJson.a);
  assert.equal(arches.length, 109);
});

test('simulation modules import headlessly without DOM globals', async () => {
  const { Game } = await import('../src/game.js');
  const { AI } = await import('../src/ai.js');
  assert.equal(typeof Game, 'function');
  assert.equal(typeof AI, 'function');
});
