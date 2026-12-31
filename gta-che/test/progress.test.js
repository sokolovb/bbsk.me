import test from 'node:test';
import assert from 'node:assert/strict';
import { Progress, SAVE_V } from '../src/progress.js';
import { LocalSaveStore, MemorySaveStore, SAVE_KEY } from '../src/save.js';

function fakeHost() {
  const p = { x: 10, z: 20, h: 0.5, hp: 80, arm: 20, st: 90, weapon: 2, has: [1, 1, 1, 0], ammo: [0, 0, 12, 0], mag: [0, 0, 8, 0] };
  const host = { money: 500, found: ['a'], time: 15.5, player: p };
  return { host, p };
}

test('Progress.capture omits store/t and round-trips through MemorySaveStore', () => {
  const store = new MemorySaveStore();
  const { host } = fakeHost();
  const progress = new Progress(host);
  const snap = progress.capture();
  assert.equal(snap.v, SAVE_V);
  assert.equal('store' in snap, false);
  assert.equal('t' in snap, false);
  assert.equal(store.write(snap), true);

  host.money = 50; host.player.hp = 40; host.time = 3;
  const out = progress.restore(store.read());
  assert.ok(out);
  assert.equal(host.money, 500);
  assert.equal(host.player.hp, 80);
  assert.equal(out.x, 10);
  assert.equal(out.weapon, 2);
  assert.equal(out.clearHeat, true);
  assert.equal(out.cameraYaw, snap.h);
});

test('LocalSaveStore migrates legacy v1 JSON and drops store/t fields', () => {
  const mem = new Map();
  const storage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const legacy = {
    v: 1, x: -100, z: 250, h: 1.2, money: 777, hp: 66, arm: 10, st: 70, weapon: 1, time: 25.5,
    has: [1, 1, 0, 0], ammo: [0, 0, 0, 0], mag: [0, 0, 0, 0], found: ['Парк Победы', 123, 'Собор'],
    store: 4, t: 1700000000000,
  };
  mem.set(SAVE_KEY, JSON.stringify(legacy));
  const store = new LocalSaveStore(storage);
  const s = store.read();
  assert.equal(s.v, 2);
  assert.equal('store' in s, false);
  assert.equal('t' in s, false);
  assert.equal(s.money, 777);
  assert.deepEqual(s.found, ['Парк Победы', 'Собор'], 'non-string found entries filtered out');

  const { host } = fakeHost();
  const progress = new Progress(host);
  const out = progress.restore(s);
  assert.equal(out.time, 1.5, 'time wraps modulo 24');
  assert.equal(host.money, 777);
});

test('corrupted or structurally invalid saves are rejected cleanly as null', () => {
  const mem = new Map();
  const storage = { getItem: k => mem.get(k), setItem: (k, v) => mem.set(k, v) };
  const store = new LocalSaveStore(storage);
  assert.equal(store.read(), null);
  mem.set(SAVE_KEY, '{broken json');
  assert.equal(store.read(), null);
  mem.set(SAVE_KEY, JSON.stringify({ v: 2, x: NaN }));
  assert.equal(store.read(), null);
  const good = new Progress(fakeHost().host).capture();
  const badHp = { ...good, hp: 0 };
  mem.set(SAVE_KEY, JSON.stringify(badHp));
  assert.equal(store.read(), null, 'dead-player snapshots rejected by validation');
});

test('Progress.reset restores initial progression values and intent', () => {
  const { host } = fakeHost();
  const progress = new Progress(host);
  const r = progress.reset();
  assert.equal(host.money, 350);
  assert.equal(host.player.hp, 100);
  assert.deepEqual(host.player.has, [1, 1, 0, 0]);
  assert.equal(host.time, 14.2);
  assert.equal(r.weapon, 0);
  assert.deepEqual(r.found, []);
});

test('save near-store eligibility remains separate from Progress state', () => {
  assert.ok(typeof Progress.prototype.capture === 'function');
  assert.ok(typeof Progress.prototype.restore === 'function');
  assert.ok(typeof Progress.prototype.reset === 'function');
});
