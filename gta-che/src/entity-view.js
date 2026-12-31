import { vehicleRender, VehicleAssets } from './cars.js';
import { personRender } from './people.js';

export class BrowserEntityView {
  constructor(scene) {
    this.scene = scene;
    this.assets = new VehicleAssets();
    this.night = 0;
  }
  buildCar(car, color) { vehicleRender.build.call(car, color, this.assets); }
  lodCar(car, d, max) { vehicleRender.lod.call(car, d, max); }
  poseCar(car, dt) { vehicleRender.pose.call(car, this.night, dt); }
  paintCar(car) { vehicleRender.paint.call(car); }
  wreckCar(car) { vehicleRender.wreck.call(car); }
  removeCar(car) { vehicleRender.remove.call(car); }
  buildPerson(p, def) { personRender.build.call(p, this.scene, def); }
  lodPerson(p, d, max) { personRender.lod.call(p, d, max); }
  removePerson(p) { personRender.remove.call(p); }
}

export class HeadlessEntityView {
  constructor() {
    this.night = 0;
    this.events = [];
  }
  buildCar(car, color) {
    car.root = null;
    car.type = car.type;
    if (color !== undefined) car.color = color;
    this.events.push({ type: 'car:create', car });
  }
  lodCar(car, d, max) { car.hd = d < (car.hd ? max + 6 : max); }
  poseCar(car) { this.events.push({ type: 'car:pose', x: car.x, y: car.y, z: car.z, h: car.h }); }
  paintCar() {}
  wreckCar() {}
  removeCar(car) { this.events.push({ type: 'car:remove', car }); }
  buildPerson(p, def) {
    const boneStub = () => ({ rotation: { set() {} }, position: { x: 0, y: 0, z: 0 }, add() {} });
    const bones = new Map();
    p.b = new Proxy({}, { get: (t, k) => { if (!bones.has(k)) bones.set(k, boneStub()); return bones.get(k); } });
    p.mesh = { position: { set() {} }, rotation: { set() {} }, castShadow: false, visible: true, geometry: null };
    p.gun = { geometry: null, visible: false, position: { set() {} }, rotation: { x: 0 } };
    this.events.push({ type: 'person:create', p });
  }
  lodPerson(p, d, max) { p.hd = d < (p.hd ? max + 4 : max); }
  removePerson(p) { this.events.push({ type: 'person:remove', p }); }
}
