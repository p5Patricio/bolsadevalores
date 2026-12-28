import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, flat, group, light, mesh, noise, octagon, PAINT, sign, tube, turned, type Sign } from '../parts';
import { basket, pillar, tile } from '../props';
import { Springs } from '../springs';

export interface GlueState { step: number; etf: string; basket: string; names: { etf: string; basket: string } }
const ETF_X = -2.6, FUND_X = 2.6, FAN = 14, UNITS = 5;
const HEIGHT = [2.2, 3.5, 3.5, 2.24];

/** Two columns of the same height. A crowd pulls one up, a trader pushes it back. */
export default class GlueScene extends SceneModel<GlueState> {
  private readonly cols: THREE.Mesh[];
  private readonly heads: THREE.Group[] = [];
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
    const { shaft } = pillar(0.7, 1, 24);
    const straight = shaft.translate(0, -0.5, 0).scale(1, 1 / (1 - 0.7 * 1.5), 1).translate(0, 0.5, 0);
    this.cols = ([[ETF_X, PAINT.copper], [FUND_X, PAINT.teal]] as const).map(([x, color]) => {
      const foot = group(mesh(octagon(1.25, 0.1), PAINT.walnut), mesh(turned([[0, 0.1], [1.08, 0.1], [1.08, 0.2], [0.94, 0.24], [0.98, 0.34], [0.76, 0.4], [0, 0.4]], 48), PAINT.paper), mesh(new THREE.TorusGeometry(0.76, 0.03, 8, 48).rotateX(Math.PI / 2), PAINT.brass, 0, 0.4, 0));
      foot.position.x = x;
      const head = group(mesh(turned([[0, -0.36], [0.66, -0.36], [0.72, -0.32], [0.7, -0.28], [0.96, -0.12], [0.96, -0.1], [0, -0.1]], 48), PAINT.paper), mesh(new THREE.TorusGeometry(0.66, 0.026, 8, 48).rotateX(Math.PI / 2), PAINT.brass, 0, -0.36, 0), mesh(octagon(1.0, 0.1), PAINT.paper, 0, -0.1, 0));
      // The price hangs from the capital on a lacquered plaque.
      head.add(mesh(box(1.42, 0.66, 0.08), PAINT.ink, 0, -0.78, 0.86), mesh(box(1.5, 0.74, 0.05), PAINT.brass, 0, -0.78, 0.83));
      head.position.x = x;
      this.heads.push(head);
      const col = mesh(straight.clone(), color, x, 0, 0, 'stone');
      this.scene.add(foot, head, col);
      return col;
    });
    straight.dispose();
    // The first column carries the ETF itself, a tall coin of brass.
    const token = group(mesh(turned([[0, 0], [0.4, 0], [0.4, 0.08], [0.2, 0.14], [0, 0.14]], 32), PAINT.walnut), mesh(octagon(0.5, 0.14), PAINT.copper, 0, 0.62, -0.07, 'plain').rotateX(Math.PI / 2), mesh(octagon(0.42, 0.18, 0.36), PAINT.brass, 0, 0.62, -0.09).rotateX(Math.PI / 2));
    this.heads[0]!.add(token);
    this.boards = [sign('100', 1.3, 0.6, '#f3e3bd'), sign('100', 1.3, 0.6, '#f3e3bd')];
    this.boards.forEach((b) => this.scene.add(b.object));
    // Between them, the counter where baskets become ETF units.
    this.scene.add(mesh(box(1.5, 0.52, 0.5), PAINT.walnut, 0.15, 0.26, -0.7), mesh(box(1.6, 0.05, 0.6), PAINT.paper, 0.15, 0.545, -0.7), mesh(tube(0.13, 0.15, 0.03), PAINT.brass, -0.2, 0.585, -0.7));
    this.scene.add(this.cargo);
    const top = basket(0.72);
    top.name = 'top';
    this.cols[1]!.userData.top = top;
    this.scene.add(top);
    for (let i = 0; i < UNITS; i++) { const u = tile(PAINT.copper, 0.62); this.units.push(u); this.scene.add(u); }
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
    [etf, fund].forEach((h, i) => { this.cols[i]!.scale.y = h - 0.64; this.cols[i]!.position.y = 0.34; this.heads[i]!.position.y = h; });
    (this.cols[1]!.userData.top as THREE.Group).position.set(FUND_X, fund, 0);
    this.boards[0]!.object.position.set(ETF_X, etf - 0.78, 0.905);
    this.boards[1]!.object.position.set(FUND_X, fund - 0.78, 0.905);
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
    this.crowd.put({ x, y: 0, z: 1.1, face: x > 0.4 ? 0.7 : -0.3, scale: 2, pose: 'calm', color: '#33413f' }, 5);
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(-0.2, 2.0, 0.6), size: new THREE.Vector3(8.4, 4.7, 5.6), direction: new THREE.Vector3(0.05, 0.42, 1) };
  }
}
