import test from 'node:test';
import assert from 'node:assert/strict';
import { MapModel } from '../src/map-model.js';
import { Game } from '../src/game.js';
import { Population } from '../src/population.js';
import { HeadlessEntityView } from '../src/entity-view.js';
import { FixtureSpatial } from '../src/spatial.js';
import { loadCityData } from './helpers.js';

test('MapModel.poi is a separate copy so placement cannot mutate raw JSON poi', async () => {
  const city = await loadCityData();
  const m = new MapModel(city, []);
  const key = Object.keys(city.poi)[0];
  assert.notEqual(m.poi[key], city.poi[key]);
  const orig = city.poi[key].slice();
  m.poi[key] = [1, 2];
  assert.deepEqual(city.poi[key], orig);
});

test('Game.places discovers catalog sights alongside POIs and rewards only once', () => {
  const hudCalls = [];
  const stub = {
    pt: 0,
    pos: { x: 0, y: 0, z: 0 },
    city: { streetAt: () => '', model: { poi: {} }, sights: { 'Каталог Место': [5, 5] } },
    found: new Set(),
    money: 100,
    street: '',
    hud: { place: (...a) => hudCalls.push(a), street() {} },
    audio: { pick() {} },
  };
  Game.prototype.places.call(stub, 1);
  assert.equal(stub.found.has('Каталог Место'), true);
  assert.equal(stub.money, 350);
  assert.equal(hudCalls.length, 1);

  stub.pt = 0;
  Game.prototype.places.call(stub, 1);
  assert.equal(stub.money, 350, 'already-found sight is not rewarded twice');
});

test('Game.leave vehicle exit works headlessly via Spatial without scene or Game instance', () => {
  const view = new HeadlessEntityView();
  const pop = new Population(view);
  const car = pop.spawnVehicle({ type: 'yagorba', init: { x: 0, z: 0, h: 0, vx: 0, vz: 0 } });
  car.driver = 'player';
  const sp = new FixtureSpatial({ walls: [[2, -5, 2, 5, 3, -9]] });
  const player = { car, x: 0, z: 0, y: 0, h: 0, vx: 0, vy: 0, vz: 0, sit: true, mesh: { visible: false } };
  const stub = { player, city: { spatial: sp }, audio: { door() {} }, hurtPlayer() { throw new Error('no damage on slow exit'); } };
  Game.prototype.leave.call(stub, true);
  assert.equal(player.car, null);
  assert.equal(player.sit, false);
  assert.equal(player.mesh.visible, true);
  assert.equal(car.driver, null);
  assert.ok(Number.isFinite(player.x) && Number.isFinite(player.z));
});
