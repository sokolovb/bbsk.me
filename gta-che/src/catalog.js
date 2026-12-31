import { LM, FREE } from './buildings.js';
import { cottage, COTTAGE_H, buildCottages } from './cottages.js';
import { buildStadium, onStadiumGround, skaterBehavior } from './stadium.js';
import { buildLadya } from './ladya.js';
import { buildRechVokzal } from './rechvokzal.js';
import { buildCityscape } from './landmarks.js';
import { kitMats } from './kit.js';

export class BuildContext {
  constructor(city) {
    this.model = city.model;
    this.mats = city.mats;
    this.lit = city.lit;
    this.d = city.d;
    this.scene = city.scene;
    this.sights = city.sights;
    this.catalog = city.catalog;
    this.pendWalls = [];
    const bind = k => (city[k] ? city[k].bind(city) : undefined);
    this.geo = bind('geo');
    this.lift = bind('lift');
    this.Y = bind('Y');
    this.ao = bind('ao');
    this.aoWall = bind('aoWall');
    this.snowy = bind('snowy');
    this.chunk = bind('chunk');
    this.terrain = bind('terrain');
    this.nearestRoad = bind('nearestRoad');
    this.addWall = bind('addWall');
    this.addCyl = bind('addCyl');
    this.addEdge = bind('addEdge');
    this.vx = bind('vx');
    this.vz = bind('vz');
    this.vh = bind('vh');
    this.collide = (o, r, t) => (city.spatial ? city.spatial.collide(o, r, t) : city.collide(o, r, t));
    Object.defineProperty(this, 'ways', { get: () => city.ways });
    for (const k of ['ladya', 'rv', 'smoke', 'bridge', 'stacks', 'signs']) {
      Object.defineProperty(this, k, { get: () => city[k], set: v => { city[k] = v; }, configurable: true });
    }
  }
}

export class Catalog {
  constructor({ entries = [], cottageIds = cottage } = {}) {
    this.entries = entries;
    this.cottageIds = cottageIds;
    this.replacedIds = new Set(entries.flatMap(e => e.ids || []));
    this.heights = {};
    this.behaviors = {};
    this.treeExclusions = [];
    for (const e of entries) {
      Object.assign(this.heights, e.heights || {});
      if (e.behaviors) Object.assign(this.behaviors, e.behaviors);
      if (e.exclusions && e.exclusions.trees) this.treeExclusions.push(e.exclusions.trees);
    }
  }

  owns(bi) { return this.replacedIds.has(bi); }
  isCottage(bi) { return this.cottageIds.has(bi); }
  wallHeight(bi, h) { return this.heights[bi] ?? h; }
  bindModel(model) { this.model = model; return this; }
  excludesTree(x, z) { return this.treeExclusions.some(f => f(x, z, this.model)); }
  behavior(key) { return this.behaviors[key] || null; }

  buildPipeline(city, opts = {}) {
    const ctx = new BuildContext(city);
    if (opts.materials !== false) kitMats(ctx);
    for (const entry of this.entries) {
      try {
        const result = entry.build(ctx);
        for (const disc of entry.discovery || []) {
          if (!disc.name) continue;
          if (!disc.force && (disc.poi || (city.d.poi && city.d.poi[disc.name]))) continue;
          const b = entry.ids.length === 1 && city.model.buildings[entry.ids[0]];
          const base = disc.at || (b && b.center) || (Array.isArray(result) ? result : null);
          if (base) ctx.sights[disc.name] = base.map(Math.round);
        }
      } catch (e) {
        console.error('каталог', entry.id || entry.ids.join(','), e);
      }
    }
    for (const w of ctx.pendWalls) city.addWall(...w);
    ctx.pendWalls.length = 0;
    if (opts.cityscape !== false) buildCityscape(ctx);
  }
}

export function createCatalog() {
  const stadiumIds = [3915, 3916, 3917];
  const parts = { 3915: 'w', 3916: 'e', 3917: 'a' };
  const stadSet = new Set(stadiumIds);
  const stadiumEntry = {
    id: 'stadium-metallurg',
    ids: stadiumIds.slice(),
    heights: { 3915: 7, 3916: 7, 3917: 8.8 },
    discovery: [{ name: 'Стадион «Металлург»', poi: true }],
    exclusions: { trees: (x, z, model) => onStadiumGround({ model }, x, z) },
    behaviors: { skate: skaterBehavior },
    build(ctx) {
      for (const id of stadiumIds) {
        const b = ctx.model.buildings[id];
        if (!b) continue;
        ctx.lift(b.level, () => buildStadium(ctx, parts[id], b));
      }
    },
  };

  const entries = [];
  for (const key of Object.keys(LM)) {
    const bi = Number(key), o = LM[key];
    if (stadSet.has(bi)) {
      if (bi === stadiumIds[0]) entries.push(stadiumEntry);
      continue;
    }
    entries.push({
      id: 'lm-' + bi,
      ids: [bi],
      heights: o.h ? { [bi]: o.h } : {},
      discovery: o.n ? [{ name: o.n, poi: !!o.poi, at: o.at }] : [],
      build(ctx) {
        const b = ctx.model.buildings[bi];
        ctx.lift(b.level, () => o.f(ctx, b));
      },
    });
  }

  entries.push({
    id: 'free-sights',
    ids: [],
    heights: {},
    discovery: [],
    build(ctx) {
      const free = (x, z, r) => {
        for (let R = 0; R < 60; R += 3) for (let a = 0; a < 6.28; a += .5) {
          const o = { x: x + Math.cos(a) * R, z: z + Math.sin(a) * R, y: 0 }, q = ctx.nearestRoad(o.x, o.z, 60);
          if (!ctx.collide(o, r) && (!q || q.d > q.e.w / 2 + r) && ctx.terrain(o.x, o.z) === 0) return [o.x, o.z];
        }
        return [x, z];
      };
      for (const n in FREE) ctx.sights[n] = FREE[n](ctx, free).map(Math.round);
    },
  });

  entries.push({
    id: 'cottages',
    ids: [...cottage],
    heights: Object.fromEntries([...cottage].map(bi => [bi, COTTAGE_H])),
    discovery: [],
    build(ctx) { buildCottages(ctx); },
  });

  entries.push({
    id: 'ladya',
    ids: [],
    heights: {},
    discovery: [{ name: 'Травяная ладья', force: true }],
    build(ctx) { return buildLadya(ctx); },
  });
  entries.push({
    id: 'rechvokzal',
    ids: [],
    heights: {},
    discovery: [{ name: 'Речной вокзал', force: true }],
    build(ctx) { return buildRechVokzal(ctx); },
  });

  return new Catalog({ entries, cottageIds: cottage });
}
