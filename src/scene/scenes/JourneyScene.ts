import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, flat, light, mesh, octagon, paint, PAINT, sign, tube } from '../parts';
import { Springs } from '../springs';

export interface JourneyState { step: number; fails: boolean; names: [string, string, string, string, string, string, string] }

type Spot = [x: number, y: number, z: number];
const BUYER: Spot = [-6.2, 0, 1.2], BROKER_A: Spot = [-3.1, 0, 0.2], EXCHANGE: Spot = [0, 0, 0.2], BROKER_B: Spot = [3.1, 0, 0.2], SELLER: Spot = [6.2, 0, 1.2];
const HOUSE: Spot = [0, 0, -3.7], VAULT: Spot = [3.9, 0, -3.7];
const above = ([x, y, z]: Spot, dx = 0, lift = 1.5): Spot => [x + dx, y + lift, z];

/** Both sides walk the same road and meet in the middle. */
export default class JourneyScene extends SceneModel<JourneyState> {
  private readonly things: THREE.Object3D[] = [];
  private readonly spots: Springs;
  private readonly lift = new Springs(7, 120, 14);
  private readonly bases: THREE.Group[] = [];
  private readonly crowd: Crowd;
  private readonly back: THREE.Object3D[] = [];
  private named = false;
  private now = 0;
  /** Seconds money and share still wait at the clearing house before each goes its way. */
  private wait = 0;
  private finals: Spot[] = [];
  private fails = false;

  constructor() {
    super();
    light(this.scene, 11);
    this.scene.add(mesh(box(12.4, 0.05, 0.5), PAINT.step, 0, 0.025, 0.4), mesh(box(0.5, 0.05, 3.8), PAINT.step, 0, 0.026, -1.8), mesh(box(3.9, 0.05, 0.5), PAINT.step, 1.95, 0.024, -3.7));
    [BUYER, BROKER_A, EXCHANGE, BROKER_B, SELLER, HOUSE, VAULT].forEach(([x, , z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.add(mesh(octagon(i === 2 ? 1.45 : 1.15, 0.22), PAINT.stepLight));
      this.bases.push(g);
      this.scene.add(g);
    });
    for (const b of [1, 3]) this.bases[b]!.add(mesh(box(1.3, 0.5, 0.4), PAINT.plum, 0, 0.47, 0.35), mesh(box(0.4, 0.28, 0.05), PAINT.ink, 0.3, 0.86, 0.3));
    for (let i = 0; i < 3; i++) this.bases[2]!.add(mesh(octagon(0.72 + i * 0.24, 0.2 + i * 0.16, 0.48 + i * 0.24), i % 2 ? PAINT.stepLight : PAINT.step, 0, 0.22, 0));
    const house = this.bases[5]!;
    for (const x of [-0.75, 0.75]) house.add(mesh(box(0.28, 1.5, 0.5), PAINT.teal, x, 0.97, 0));
    house.add(mesh(box(1.9, 0.3, 0.6), PAINT.teal, 0, 1.85, 0), mesh(tube(0.34, 0.34, 0.16), '#d99a2b', -0.35, 0.3, 0.85), mesh(tube(0.34, 0.34, 0.16), '#d99a2b', -0.35, 0.47, 0.85));
    const vault = this.bases[6]!;
    const door = mesh(tube(0.55, 0.55, 0.12), PAINT.ink, 0, 1.02, 0.66);
    door.rotation.x = Math.PI / 2;
    vault.add(mesh(box(1.7, 1.6, 1.2), PAINT.plum, 0, 1.02, 0), door, mesh(box(0.7, 0.08, 0.08), PAINT.paper, 0, 1.02, 0.76), mesh(box(0.08, 0.7, 0.08), PAINT.paper, 0, 1.02, 0.76));

    const slip = (color: string) => { const g = new THREE.Group(); g.add(mesh(box(0.62, 0.8, 0.07), color), ...[0.2, 0.05, -0.1].map((y) => mesh(box(0.4, 0.06, 0.09), y === 0.2 ? PAINT.ink : PAINT.paper, 0, y, 0))); return g; };
    const coin = mesh(tube(0.42, 0.42, 0.13), paint('#d99a2b', 0.3, 0.7));
    coin.rotation.x = Math.PI / 2;
    const share = mesh(octagon(0.42, 0.14), PAINT.brick);
    share.rotation.x = Math.PI / 2;
    this.things.push(slip(PAINT.buy), slip(PAINT.sell), coin, share);
    this.things.forEach((t) => this.scene.add(t));
    this.spots = new Springs(this.things.length * 4, 42, 11);
    this.crowd = new Crowd(this.scene, 8);
  }

  set({ step, fails, names }: JourneyState, instant: boolean) {
    if (!this.named) {
      this.named = true;
      names.forEach((n, i) => {
        const wide = i === 2 ? 2.6 : 2.2;
        // The two at the back carry their name on the outer side, where nothing covers it.
        const [x, z] = i === 5 ? [-2.25, 0.2] : i === 6 ? [2.35, 0.2] : [0, i === 2 ? 1.85 : 1.55];
        const label = flat(sign(n, wide, 0.62, 'page'), x, 0.02, z);
        if (i > 4) this.back.push(label);
        this.bases[i]!.add(label);
      });
    }
    const arriving = step === 4 && this.now !== 4 && !instant;
    this.now = step;
    this.fails = fails && step === 4;
    const slips: [Spot, Spot][] = [[above(BUYER, 0.2, 2.6), above(SELLER, -0.2, 2.45)], [above(BROKER_A, 0, 2.35), above(BROKER_B, 0, 2.35)], [above(EXCHANGE, -0.42, 1.55), above(EXCHANGE, 0.42, 1.55)], [above(HOUSE, -0.4, 0.95), above(HOUSE, 0.4, 0.95)], [[VAULT[0], 2.45, VAULT[2]], above(HOUSE, 0.4, 0.95)]];
    const coinAt: Spot = step < 4 ? [BUYER[0] - 0.75, 0.68, BUYER[2] + 0.3] : [SELLER[0] - 0.75, 0.68, SELLER[2] + 0.3];
    const shareAt: Spot = step < 4 ? [SELLER[0] + 0.75, 0.68, SELLER[2] + 0.3] : this.fails ? above(HOUSE, 0.5, 2.55) : [BUYER[0] + 0.75, 0.68, BUYER[2] + 0.3];
    if (this.fails && !instant) [HOUSE[0], 0.9, HOUSE[2] + 0.9].forEach((v, n) => this.spots.set(8 + n, v, true));
    [...slips[step]!, coinAt, shareAt].forEach((spot, i) => {
      spot.forEach((v, n) => this.spots.set(i * 4 + n, v, instant));
      this.spots.set(i * 4 + 3, (step === 4 && (i === 1 || (i === 0 && this.fails))) ? 0 : 1, instant);
    });
    // Delivery against payment: both reach the clearing house before either moves on.
    this.wait = arriving ? 1.1 : 0;
    this.finals = [coinAt, shareAt];
    if (arriving) [-0.5, 0.5].forEach((dx, i) => above(HOUSE, dx, 0.95).forEach((v, n) => this.spots.set(8 + i * 4 + n, n === 2 ? v + 0.9 : v)));
    const lit = [[0], [1, 3], [2], [5], [0, 4, 6]][step]!;
    this.bases.forEach((_, i) => this.lift.set(i, lit.includes(i) ? 0.35 : 0, instant));
  }

  step(dt: number) {
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.finals.forEach((spot, i) => spot.forEach((v, n) => this.spots.set(8 + i * 4 + n, v)));
    const moving = [this.spots.step(dt), this.lift.step(dt), this.wait > 0].some(Boolean);
    this.bases.forEach((b, i) => { b.children[0]!.scale.y = 1 + this.lift.value[i]! * 2; b.position.y = 0; b.children.slice(1).forEach((c) => { if (!(c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry)) c.position.y = (c.userData.y ??= c.position.y) + this.lift.value[i]! * 0.44; }); });
    this.things.forEach((t, i) => {
      const [x, y, z, s] = [0, 1, 2, 3].map((n) => this.spots.value[i * 4 + n]!) as [number, number, number, number];
      const far = Math.hypot(this.spots.target[i * 4]! - x, this.spots.target[i * 4 + 2]! - z);
      t.position.set(x, y + Math.min(1.4, far * 0.3), z);
      t.scale.setScalar(Math.max(0.001, s));
    });
    const y = (i: number) => 0.22 + this.lift.value[i]! * 0.44;
    this.crowd.put({ x: BUYER[0], y: y(0), z: BUYER[2], face: 0.5, scale: 1.9, pose: 'buy' }, 1);
    this.crowd.put({ x: SELLER[0], y: y(4), z: SELLER[2], face: -0.5, scale: 1.9, pose: 'sell' }, 2);
    this.crowd.put({ x: BROKER_A[0] - 0.25, y: y(1), z: BROKER_A[2] - 0.2, face: 0, scale: 1.7, pose: 'calm', color: this.fails ? '#a58a9c' : PAINT.paper }, 3);
    this.crowd.put({ x: BROKER_B[0] - 0.25, y: y(3), z: BROKER_B[2] - 0.2, face: 0, scale: 1.7, pose: 'calm' }, 4);
    this.crowd.put({ x: HOUSE[0], y: y(5), z: HOUSE[2] - 0.15, face: 0, scale: 1.75, pose: 'calm', color: PAINT.teal }, 5);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    const direction = new THREE.Vector3(0.1, 0.72, 1);
    const wide = aspect > 1.5;
    // Up close, the names at the back would float at the edge without their buildings.
    this.back.forEach((label) => { label.visible = wide || this.now > 2; });
    if (wide) return { center: new THREE.Vector3(0, 0.9, -1), size: new THREE.Vector3(14.8, 2.6, 7.2), direction };
    // Narrow screens follow the action instead of showing everything tiny.
    const close: [Spot, number][] = [[[-4.6, 0.8, 0.8], 5.8], [[0, 0.8, 0.6], 9.2], [[0, 0.8, 0.3], 6.2], [[0, 0.9, -1.8], 6], [[0, 0.8, -1], 14.6]];
    const [center, width] = close[this.now]!;
    return { center: new THREE.Vector3(...center), size: new THREE.Vector3(width, 3, this.now > 2 ? 6 : 3.4), direction };
  }
}
