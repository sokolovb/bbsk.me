import test from 'node:test';
import assert from 'node:assert/strict';
import { Audio, STATIONS } from '../src/audio.js';

class FakeAudioEl {
  constructor() {
    this.src = '';
    this.volume = 1;
    this.paused = true;
    this.listeners = {};
    this.loadCount = 0;
    this.playCalls = 0;
    this.pauseCalls = 0;
    this.rejectPlay = false;
  }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev) { for (const fn of this.listeners[ev] || []) fn(); }
  load() { this.loadCount++; }
  removeAttribute(name) { if (name === 'src') this.src = ''; }
  play() {
    this.playCalls++;
    if (this.rejectPlay) return Promise.reject(new Error('playback failed'));
    this.paused = false;
    return Promise.resolve();
  }
  pause() { this.pauseCalls++; this.paused = true; }
}

function harness(opts = {}) {
  const els = [];
  const a = new Audio({
    elFactory: () => { const e = new FakeAudioEl(); els.push(e); return e; },
    ...opts,
  });
  return { a, els };
}

test('STATIONS lists OFF plus five real Cherepovets FM stations with HTTPS MP3 streams', () => {
  assert.equal(STATIONS.length, 6);
  assert.equal(STATIONS[0], null);
  assert.deepEqual(STATIONS.slice(1).map(s => s.u), [
    'https://radio.transmit.ru/listen/transmit/transmit_192.mp3',
    'https://dorognoe.hostingradio.ru/dorognoe',
    'https://rusradio.hostingradio.ru/rusradio128.mp3',
    'https://dfm.hostingradio.ru/dfm128.mp3',
    'https://chanson.hostingradio.ru:8041/chanson128.mp3',
  ]);
  assert.ok(STATIONS.slice(1).every(s => s.n && s.d.includes('FM')));
});

test('radio plays Transmit by default in car, pauses on exit/mute and resumes the same stream on return', () => {
  const { a, els } = harness();
  assert.equal(a.st, 1);
  a.radioTick(true);
  assert.equal(els.length, 1);
  assert.equal(els[0].src, STATIONS[1].u);
  assert.equal(els[0].paused, false);
  assert.equal(els[0].volume, a.vol);

  a.radioTick(false);
  assert.equal(els[0].paused, true);
  a.radioTick(true);
  assert.equal(els[0].paused, false);
  assert.equal(els[0].src, STATIONS[1].u);
  assert.equal(els[0].loadCount, 1, 'resume keeps the same stream rather than reloading');

  a.mute(true);
  assert.equal(els[0].paused, true);
  assert.equal(els[0].volume, 0);
  a.mute(false);
  assert.equal(els[0].paused, false);
  assert.equal(els[0].volume, a.vol);
});

import { Game } from '../src/game.js';

test('Game.radio cycles OFF -> 5 stations -> OFF in car and is a no-op on foot', () => {
  const shown = [];
  const { a } = harness();
  a.st = 0;
  a.radioTick(true);
  const g = { player: { car: { x: 0 } }, audio: a, hud: { radio: (n, d) => shown.push([n, d]) } };
  Game.prototype.radio.call(g);
  assert.equal(a.st, 1);
  assert.deepEqual(shown[0], ['РАДИО ТРАНСМИТ', '104.6 FM · Череповец']);
  for (let i = 0; i < 4; i++) Game.prototype.radio.call(g);
  assert.equal(a.st, 5);
  Game.prototype.radio.call(g);
  assert.equal(a.st, 0);
  assert.deepEqual(shown.at(-1), ['РАДИО ВЫКЛ', '']);
  assert.equal(a.el.paused, true);
  Game.prototype.radio.call({ ...g, player: { car: null } });
  assert.equal(a.st, 0);
});

test('stream error and rejected play() fall back to OFF once and never retry automatically', async () => {
  let fails = 0;
  const { a, els } = harness({ onFallback: () => fails++ });
  a.radioTick(true);
  els[0].emit('error');
  assert.equal(a.st, 0);
  assert.equal(fails, 1);
  assert.equal(els[0].paused, true);
  assert.equal(els[0].src, '');
  const calls = els[0].playCalls;
  a.radioTick(true);
  assert.equal(els[0].playCalls, calls);

  const { a: a2, els: els2 } = harness({ onFallback: () => {} });
  a2.ensureRadioEl().rejectPlay = true;
  a2.radioTick(true);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(a2.st, 0);
});

test('start timeout falls back to OFF unless playing arrives in time', async () => {
  let fails = 0;
  const { a } = harness({ timeoutMs: 15, onFallback: () => fails++ });
  a.radioTick(true);
  await new Promise(r => setTimeout(r, 40));
  assert.equal(a.st, 0);
  assert.equal(fails, 1);

  const { a: a2 } = harness({ timeoutMs: 15, onFallback: () => { throw new Error('should not fail'); } });
  a2.radioTick(true);
  a2.el.emit('playing');
  await new Promise(r => setTimeout(r, 35));
  assert.equal(a2.st, 1);
});

test('radio never uses speech synthesis', () => {
  globalThis.speechSynthesis = { cancel() { throw new Error('no TTS'); }, speak() { throw new Error('no TTS'); } };
  try {
    const { a } = harness();
    a.mute(true);
    a.radioTick(true);
    a.mute(false);
  } finally {
    delete globalThis.speechSynthesis;
  }
});

test('pausing while play() is still pending ignores the AbortError and resumes cleanly', async () => {
  let rejects = null;
  const els = [];
  const a = new Audio({
    elFactory: () => {
      const e = new FakeAudioEl();
      e.play = function () {
        this.playCalls++;
        this.paused = false;
        return new Promise((_, rej) => { rejects = () => { const err = new Error('interrupted'); err.name = 'AbortError'; rej(err); }; });
      };
      const origPause = e.pause.bind(e);
      e.pause = function () { origPause(); if (rejects) { const r = rejects; rejects = null; r(); } };
      els.push(e);
      return e;
    },
    onFallback: () => { throw new Error('must not fallback on user pause'); },
  });
  a.radioTick(true);
  a.mute(true);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(a.st, 1);
  a.mute(false);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(a.st, 1);
});
