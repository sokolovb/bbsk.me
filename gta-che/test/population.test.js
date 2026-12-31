import test from 'node:test';
import assert from 'node:assert/strict';
import { Population } from '../src/population.js';
import { HeadlessEntityView } from '../src/entity-view.js';
import { AI } from '../src/ai.js';
import { FixtureSpatial } from '../src/spatial.js';

test('Population factories return fully initialized entities that step headlessly', () => {
  const view = new HeadlessEntityView();
  const pop = new Population(view);
  const car = pop.spawnVehicle({ type: 'yagorba', init: { x: 0, z: 0, h: 0, thr: 1, driver: 'npc', lane: 1 } });
  assert.equal(car.type, 'yagorba');
  assert.equal(car.driver, 'npc');
  assert.equal(car.lane, 1);
  assert.equal(car.root, null, 'headless vehicle has no Three.js root attached');

  const sp = new FixtureSpatial();
  for (let i = 0; i < 20; i++) { car.physics(0.05, sp); car.pose(0.05, sp); }
  assert.ok(Math.abs(car.f) > 0.5 && Number.isFinite(car.x) && Number.isFinite(car.z));
  assert.ok(view.events.some(e => e.type === 'car:pose'));

  const p = pop.spawnPerson({ init: { x: 3, z: 4, side: 1, hp: 50 } });
  assert.equal(p.hp, 50);
  assert.equal(p.x, 3);
  p.animate(0.016);
  assert.ok(Number.isFinite(p.x));
});

test('AI steps against a narrow context and headless population without Game, hud or scene', () => {
  const view = new HeadlessEntityView();
  const pop = new Population(view);
  const spatial = new FixtureSpatial();
  const cars = [], peds = [], toasts = [], tracers = [];
  const city = {
    spatial,
    catalog: { behavior: () => null },
    dcell: new Map(), pcell: new Map(), out: [null], pout: [null],
    eh: () => 0,
    vx: () => 0, vz: () => 0,
    near: () => [], nearestRoad: () => null,
    collide: () => false, terrain: () => 0,
    track: { step: (re, s0, dr, ds) => ({ re, s0: s0 + ds, dr }), at: () => [0, 0, 0], snap: () => null },
  };
  const ctx = {
    city, spatial,
    cars, peds,
    q: { cars: 0, parked: 0, peds: 0 },
    player: { x: 0, z: 0, y: 0, car: null, hp: 100 },
    pos: { x: 0, y: 0, z: 0 },
    cam: { yaw: 0 },
    night: 0, wanted: 0, lastCar: null, seen: 10,
    addCar: c => cars.push(c),
    dist: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    toast: t => toasts.push(t),
    emitTracer: (...a) => tracers.push(a),
    honk() {}, punch() {}, shot() {},
    hurtPlayer() {}, arrest() {}, markSeen() { ctx.seen = 0; },
  };
  assert.equal('hud' in ctx, false);
  assert.equal('scene' in ctx, false);
  const ai = new AI(ctx, pop);
  assert.equal(ai.ctx, ctx);
  assert.equal(ai.G, undefined);

  cars.push(pop.spawnVehicle({ type: 'yagorba', init: { x: 20, z: 0, driver: 'npc', ed: { a: 0, b: 1, L: 10, c: 2, w: 6, rev: 0 }, lane: 0 } }));
  cars.push(pop.spawnVehicle({ type: 'yagorba', init: { x: 30, z: 0, parked: true } }));
  peds.push(pop.spawnPerson({ init: { x: 15, z: 0, pe: { a: 0, b: 1, L: 10, c: 3, w: 4, rev: 0 }, side: 1 } }));

  for (let i = 0; i < 30; i++) ai.update(0.05);
  assert.ok(cars.some(c => Number.isFinite(c.x) && c.f !== undefined));
  assert.ok(view.events.length > 0);
  assert.equal(ai.G, undefined);
});
