export const SAVE_KEY = 'gpSave';
export const SAVE_V = 2;
export const LEGACY_SAVE_V = 1;

const KEYS = ['x', 'z', 'h', 'money', 'hp', 'arm', 'st', 'weapon', 'time'];
const arr4 = a => Array.isArray(a) && a.length >= 4;

export function normalizeSnapshot(s) {
  if (!s || typeof s !== 'object' || (s.v !== SAVE_V && s.v !== LEGACY_SAVE_V)) return null;
  for (const k of KEYS) if (!Number.isFinite(s[k])) return null;
  if (!arr4(s.has) || !arr4(s.ammo) || !arr4(s.mag) || !Array.isArray(s.found)) return null;
  if (s.hp <= 0 || s.hp > 100 || s.arm < 0 || s.arm > 100) return null;
  const found = s.found.filter(n => typeof n === 'string');
  const weapon = s.has[s.weapon] ? s.weapon : 0;
  return {
    v: SAVE_V, x: s.x, z: s.z, h: s.h, money: s.money, hp: s.hp, arm: s.arm, st: s.st, weapon,
    has: s.has.slice(0, 4), ammo: s.ammo.slice(0, 4), mag: s.mag.slice(0, 4), found, time: s.time,
  };
}

export class Progress {
  constructor(host) { this.host = host; }

  capture() {
    const p = this.host.player, h = this.host;
    return {
      v: SAVE_V, x: p.x, z: p.z, h: p.h, money: h.money, hp: p.hp, arm: p.arm, st: p.st, weapon: p.weapon,
      has: [...p.has], ammo: [...p.ammo], mag: [...p.mag], found: [...h.found], time: h.time,
    };
  }

  restore(raw) {
    const s = normalizeSnapshot(raw);
    if (!s) return null;
    const h = this.host, time = ((s.time % 24) + 24) % 24;
    Object.assign(h.player, {
      hp: s.hp, arm: s.arm, st: s.st, dead: false, out: null,
      ammo: s.ammo.slice(0, 4), mag: s.mag.slice(0, 4), has: s.has.slice(0, 4),
    });
    h.money = s.money;
    h.found = new Set(s.found);
    h.time = time;
    return { x: s.x, z: s.z, h: s.h, time, weapon: s.weapon, cameraYaw: s.h, clearHeat: true, exitVehicle: true };
  }

  reset() {
    Object.assign(this.host.player, { hp: 100, arm: 0, st: 100, dead: false, out: null, ammo: [0, 0, 0, 0], mag: [0, 0, 0, 0], has: [1, 1, 0, 0] });
    this.host.money = 350;
    this.host.found = new Set();
    this.host.time = 14.2;
    return { weapon: 0, clearHeat: true, money: 350, time: 14.2, found: [] };
  }
}
