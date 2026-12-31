import { Car } from './cars.js';
import { Person } from './people.js';

export class Population {
  constructor(view) { this.view = view; }

  spawnVehicle({ type, color, init } = {}) {
    const c = new Car(this.view, type, color);
    if (init) Object.assign(c, init);
    return c;
  }

  spawnPerson({ def, init } = {}) {
    const p = new Person(this.view, def);
    if (init) Object.assign(p, init);
    if (init && init.weapon != null) p.setGun(init.weapon);
    return p;
  }
}

export function makeAIContext(game) {
  return {
    get city() { return game.city; },
    get spatial() { return game.city.spatial; },
    get cars() { return game.cars; },
    get peds() { return game.peds; },
    get q() { return game.q; },
    get player() { return game.player; },
    get pos() { return game.pos; },
    get cam() { return game.cam; },
    get night() { return game.night; },
    get wanted() { return game.stars; },
    get lastCar() { return game.lastCar; },
    set lastCar(v) { game.lastCar = v; },
    addCar: c => game.addCar(c),
    dist: (a, b) => game.dist(a, b),
    toast: t => game.hud.toast(t),
    emitTracer: (...a) => game.tracer(...a),
    honk: c => game.audio.honk(c, game.pos),
    punch: () => game.audio.punch(),
    shot: (d, auto) => game.audio.shot(d, auto),
    hurtPlayer: (d, src) => game.hurtPlayer(d, src),
    arrest: (dt, m) => game.arrest(dt, m),
    markSeen: () => { game.seen = 0; },
  };
}
