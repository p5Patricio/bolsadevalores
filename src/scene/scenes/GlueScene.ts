import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { Crowd, flat, light, mesh, noise, octagon, PAINT, sign, type Sign } from '../parts';
import { basket, tile } from '../props';
import { Springs } from '../springs';

export interface GlueState { step: number; etf: string; basket: string; names: { etf: string; basket: string } }
const ETF_X = -2.6, FUND_X = 2.6, FAN = 14, UNITS = 5;
const HEIGHT = [2.2, 3.5, 3.5, 2.24];

/** Two columns of the same height. A crowd pulls one up, a trader pushes it back. */
export default class GlueScene extends SceneModel<GlueState> {
  private readonly cols: THREE.Mesh[];
  private readonly boards: Sign[];
  private readonly s = new Springs(8, 60, 12);
  private readonly fans = new Springs(FAN, 80, 13);
  private readonly cargo = basket(0.55);
  private readonly units: THREE.Object3D[] = [];
  private readonly crowd: Crowd;
  private named = false;

  constructor() {
    super();
    light(this.scene, 8);
    this.cols = [mesh(octagon(0.95, 1), PAINT.pink, ETF_X, 0, 0), mesh(octagon(0.95, 1), PAINT.teal, FUND_X, 0, 0)];
    this.scene.add(...this.cols);
    this.boards = [sign('100', 1.3, 0.8, PAINT.ink), sign('100', 1.3, 0.8, PAINT.paper)];
    this.boards.forEach((b) => this.scene.add(b.object));
    this.scene.add(this.cargo);
    const top = basket(0.72);
    top.name = 'top';
    this.cols[1]!.userData.top = top;
    this.scene.add(top);
    for (let i = 0; i < UNITS; i++) { const u = tile(PAINT.pink, 0.62); this.units.push(u); this.scene.add(u); }
    this.crowd = new Crowd(this.scene, 24);
  }

  set({ step, etf, basket: value, names }: GlueState, instant: boolean) {
    if (!this.named) {
      this.named = true;
      const cards = [flat(sign(names.etf, 2.9, 0.55, 'page'), ETF_X, 0.28, 3.3), flat(sign(names.basket, 3.1, 0.55, 'page'), FUND_X, 0.28, 3.3)];
      cards.forEach((c) => { c.rotation.x = -0.45; });
      this.scene.add(...cards);
    }
    this.s.set(0, HEIGHT[step]!, instant);
    this.s.set(1, 2.2, instant);
    // The trader walks to the fund with a basket and returns with new units.
    this.s.set(2, [0, 0, 1.25, -0.95][step]!, instant);
    // At the fund the basket goes in first, then the new units come out.
    if (step === 2 && !instant) this.s.set(3, 1, true);
    this.s.set(3, 0, instant, step === 2 ? 1.1 : 0);
    this.s.set(4, step === 2 ? 1 : 0, instant, step === 2 ? 1.1 : 0);
    this.s.set(5, step === 3 ? 1 : 0, instant);
    for (let i = 0; i < FAN; i++) this.fans.set(i, step === 0 ? (i > 7 && i < 11 ? 1 : 0) : 1, instant, i * 0.03);
    this.boards[0]!.write(etf);
    this.boards[1]!.write(value);
  }

  step(dt: number) {
    const moving = [this.s.step(dt), this.fans.step(dt)].some(Boolean);
    const [etf, fund, x, carry, units, sold] = [0, 1, 2, 3, 4, 5].map((i) => this.s.value[i]!) as [number, number, number, number, number, number];
    this.cols[0]!.scale.y = etf;
    this.cols[1]!.scale.y = fund;
    (this.cols[1]!.userData.top as THREE.Group).position.set(FUND_X, fund, 0);
    this.boards[0]!.object.position.set(ETF_X, etf - 0.55, 0.96);
    this.boards[1]!.object.position.set(FUND_X, fund - 0.55, 0.96);
    this.cargo.position.set(x + 0.05, 0.72, 1.62);
    this.cargo.scale.setScalar(Math.max(0.001, 0.55 * carry));
    this.units.forEach((u, i) => {
      const held = Math.max(units, sold);
      u.position.set(x + (ETF_X + 0.9 - x) * sold * 0.35, 0.5 + i * 0.13, 1.66);
      u.scale.setScalar(Math.max(0.001, held));
    });
    for (let i = 0; i < FAN; i++) {
      const a = -2.55 + (i / (FAN - 1)) * 2.75, r = 1.65 + (i % 2) * 0.45 + noise(i) * 0.15;
      const sx = ETF_X + Math.sin(a) * r, sz = Math.cos(a) * r;
      this.crowd.put({ x: sx, y: 0, z: sz, face: a + Math.PI, scale: this.fans.value[i]! * 1.25, pose: 'buy' }, i);
    }
    this.crowd.put({ x, y: 0, z: 1.1, face: x > 0.4 ? 0.7 : -0.3, scale: 2, pose: 'calm', color: PAINT.ink }, 5);
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(-0.2, 1.7, 0.6), size: new THREE.Vector3(8.4, 4.2, 5.6), direction: new THREE.Vector3(0.05, 0.42, 1) };
  }
}
