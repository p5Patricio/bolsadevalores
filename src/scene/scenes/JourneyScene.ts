import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, drawn, flat, group, light, many, mesh, octagon, PAINT, sign, tiers, tube, turned } from '../parts';
import { monitor, pillars, scales } from '../props';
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
    // The road: paved, with a brass line down the middle.
    const paving: [number, number, number][] = [];
    for (let x = -19; x <= 19; x++) for (const z of [0.2, 0.6]) paving.push([x * 0.33, 0.02, z]);
    for (let z = 0; z < 11; z++) for (const x of [-0.2, 0.2]) paving.push([x, 0.02, -0.2 - z * 0.33]);
    for (let x = 0; x < 11; x++) for (const z of [-3.9, -3.5]) paving.push([0.3 + x * 0.33, 0.02, z]);
    this.scene.add(mesh(many(box(0.31, 0.05, 0.38, 0.014), paving), PAINT.stone), mesh(many(box(1, 0.01, 0.022, 0), [[0, 0.05, 0.4]]).scale(12.4, 1, 1), PAINT.brass), mesh(box(0.022, 0.01, 3.8, 0), PAINT.brass, 0, 0.05, -1.8), mesh(box(3.9, 0.01, 0.022, 0), PAINT.brass, 1.95, 0.05, -3.7));
    [BUYER, BROKER_A, EXCHANGE, BROKER_B, SELLER, HOUSE, VAULT].forEach(([x, , z], i) => {
      const g = new THREE.Group(), size = i === 2 ? 1.45 : 1.15;
      g.position.set(x, 0, z);
      g.add(group(mesh(octagon(size, 0.17), PAINT.walnut), mesh(octagon(size + 0.03, 0.05), PAINT.paper, 0, 0.17, 0), mesh(octagon(size - 0.08, 0.008, size - 0.12), PAINT.brass, 0, 0.22, 0)));
      this.bases.push(g);
      this.scene.add(g);
    });
    // Home desks: a lamp and a laptop.
    for (const [b, side] of [[0, 1], [4, -1]] as const) {
      const lap = drawn(0.36, 0.22, (pen, w, h) => { pen.fillStyle = '#10211f'; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#9fe6d6'; pen.lineWidth = 8; pen.beginPath(); [0.7, 0.6, 0.66, 0.45, 0.52, 0.3].forEach((y, i) => pen.lineTo(w * (0.08 + i * 0.1), h * y)); pen.stroke(); pen.fillStyle = b ? PAINT.sell : PAINT.buy; pen.fillRect(w * 0.68, h * 0.55, w * 0.25, h * 0.25); }, 0.9);
      const lid = group(mesh(box(0.4, 0.26, 0.015, 0.006), PAINT.steel), lap); lap.position.z = 0.011; lid.position.set(0, 0.15, -0.1); lid.rotation.x = -0.25;
      const laptop = group(mesh(box(0.4, 0.018, 0.27, 0.006), PAINT.steel), lid); laptop.position.set(side * 0.62, 0.79, 0.1); laptop.rotation.y = -side * 0.5;
      this.bases[b]!.add(group(mesh(box(0.72, 0.045, 0.5), PAINT.oak, side * 0.62, 0.755, 0.1), mesh(many(turned([[0, 0], [0.028, 0], [0.02, 0.2], [0.03, 0.51], [0, 0.51]], 12), [[-0.3, -0.1], [0.3, -0.1], [-0.3, 0.3], [0.3, 0.3]].map(([x, z]) => [side * 0.62 + x!, 0.22, z!] as [number, number, number])), PAINT.walnut), laptop));
    }
    // Brokers' counters: panelled front, stone top, a terminal.
    for (const b of [1, 3]) {
      const m = monitor(); m.scale.setScalar(0.8); m.position.set(0.42, 0.22, -0.1);
      this.bases[b]!.add(group(m, mesh(box(1.5, 0.5, 0.34), PAINT.walnut, 0, 0.47, 0.62), mesh(many(box(0.4, 0.34, 0.03, 0.012), [[-0.48, 0.47, 0.795], [0, 0.47, 0.795], [0.48, 0.47, 0.795]]), PAINT.oak), mesh(box(1.6, 0.05, 0.44), PAINT.paper, 0, 0.745, 0.62), mesh(box(1.52, 0.03, 0.36, 0.006), PAINT.brass, 0, 0.25, 0.62)));
    }
    const pit = tiers(3, 0.42, 0.3, 0.2, 0.03).group; pit.position.y = 0.22;
    this.bases[2]!.add(pit);
    // The clearing house: a small temple with the balance under its roof.
    const gable = new THREE.Shape([[-1.0, 0], [1.0, 0], [0, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)));
    const balance = scales(); balance.scale.setScalar(0.48); balance.position.set(0, 0.32, -0.42);
    this.bases[5]!.add(group(mesh(box(2.0, 0.05, 1.1), PAINT.paper, 0, 0.245, -0.25), mesh(box(1.88, 0.05, 1.0), PAINT.paper, 0, 0.295, -0.25), pillars(0.085, 1.4, [[-0.8, 0.32, 0.12], [-0.42, 0.32, 0.12], [0.42, 0.32, 0.12], [0.8, 0.32, 0.12], [-0.8, 0.32, -0.6], [0.8, 0.32, -0.6]]), mesh(new THREE.BoxGeometry(1.6, 1.4, 0.05), PAINT.teal, 0, 1.02, -0.68), mesh(box(1.9, 0.15, 1.0), PAINT.paper, 0, 1.79, -0.24), mesh(box(1.92, 0.025, 1.02), PAINT.brass, 0, 1.73, -0.24), mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.9, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }), PAINT.paper, 0, 1.88, -0.69), mesh(tube(0.1, 0.1, 0.03).rotateX(Math.PI / 2), PAINT.brass, 0, 2.0, 0.24), balance));
    // The vault: a steel door with its wheel, bolts and hinges.
    const spokes = group(mesh(new THREE.TorusGeometry(0.2, 0.022, 10, 36), PAINT.brass), mesh(tube(0.05, 0.05, 0.1, 20).rotateX(Math.PI / 2), PAINT.brass));
    for (let i = 0; i < 3; i++) spokes.add(mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.52, 8).rotateZ((i * Math.PI) / 3), PAINT.brass));
    spokes.position.set(0, 1.02, 0.84);
    this.bases[6]!.add(group(mesh(box(1.75, 1.6, 1.2, 0.04), PAINT.plum, 0, 1.02, -0.05), mesh(box(1.85, 0.1, 1.3), PAINT.paper, 0, 1.87, -0.05), mesh(tube(0.68, 0.7, 0.08, 48).rotateX(Math.PI / 2), PAINT.ink, 0, 1.02, 0.58), mesh(turned([[0, 0], [0.58, 0], [0.58, 0.1], [0.5, 0.15], [0.42, 0.15], [0.4, 0.18], [0, 0.18]], 48).rotateX(Math.PI / 2), PAINT.steel, 0, 1.02, 0.6), mesh(many(tube(0.028, 0.028, 0.05, 12).rotateX(Math.PI / 2), Array.from({ length: 16 }, (_, i) => [Math.sin((i * Math.PI) / 8) * 0.54, 1.02 + Math.cos((i * Math.PI) / 8) * 0.54, 0.72])), PAINT.brass), mesh(many(box(0.16, 0.13, 0.16), [[0.66, 1.32, 0.62], [0.66, 0.72, 0.62]]), PAINT.steel), spokes));

    const slip = (color: string) => {
      const face = drawn(0.6, 0.78, (pen, w, h) => { pen.fillStyle = '#f5f1e6'; pen.fillRect(0, 0, w, h); pen.fillStyle = color; pen.fillRect(0, 0, w, h * 0.26); pen.fillStyle = '#ffffff'; pen.fillRect(w * 0.1, h * 0.1, w * 0.45, h * 0.06); pen.fillStyle = '#59645f'; for (let i = 0; i < 4; i++) { pen.fillRect(w * 0.1, h * (0.38 + i * 0.12), w * 0.34, h * 0.03); pen.fillRect(w * 0.6, h * (0.38 + i * 0.12), w * 0.3, h * 0.03); } });
      const back = face.clone(); face.position.z = 0.026; back.position.z = -0.026; back.rotation.y = Math.PI;
      return group(mesh(box(0.64, 0.82, 0.045, 0.012), color, 0, 0, 0, 'plain'), face, back);
    };
    const coin = group(...[-0.09, 0, 0.09].map((z) => mesh(turned([[0, -0.035], [0.4, -0.035], [0.42, -0.02], [0.42, 0.02], [0.4, 0.035], [0.35, 0.035], [0.34, 0.022], [0, 0.022]], 48).rotateX(Math.PI / 2), PAINT.brass, z * 0.3, 0, z)));
    const mark = sign('$', 0.5, 0.5, '#6b4d17'); mark.object.position.z = 0.118; mark.object.position.x = 0.027; coin.add(mark.object);
    const certificate = drawn(0.84, 0.6, (pen, w, h) => { pen.fillStyle = '#f4eedd'; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#9c3f31'; pen.lineWidth = 16; pen.strokeRect(18, 18, w - 36, h - 36); pen.lineWidth = 3; pen.strokeRect(36, 36, w - 72, h - 72); for (let i = 0; i < 40; i++) { pen.beginPath(); pen.ellipse(w / 2, h * 0.34, w * 0.2, h * 0.12, (i * Math.PI) / 40, 0, 7); pen.lineWidth = 1; pen.stroke(); } pen.fillStyle = '#6a5a49'; for (let i = 0; i < 3; i++) pen.fillRect(w * 0.2, h * (0.6 + i * 0.08), w * 0.6, 5); });
    const reverse = certificate.clone(); certificate.position.z = 0.019; reverse.position.z = -0.019; reverse.rotation.y = Math.PI;
    const share = group(mesh(box(0.88, 0.64, 0.03, 0.01), PAINT.brick), certificate, reverse);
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
        label.rotation.x = -0.85;
        label.position.y = 0.12;
        if (i < 5) label.position.z += 0.32;
        label.userData.label = true;
        if (i > 4) this.back.push(label);
        this.bases[i]!.add(label);
      });
    }
    const arriving = step === 4 && this.now !== 4 && !instant;
    this.now = step;
    this.fails = fails && step === 4;
    const slips: [Spot, Spot][] = [[above(BUYER, 0.2, 2.6), above(SELLER, -0.2, 2.45)], [above(BROKER_A, 0, 2.35), above(BROKER_B, 0, 2.35)], [above(EXCHANGE, -0.42, 1.55), above(EXCHANGE, 0.42, 1.55)], [above(HOUSE, -0.4, 0.95), above(HOUSE, 0.4, 0.95)], [[VAULT[0], 2.45, VAULT[2]], above(HOUSE, 0.4, 0.95)]];
    const coinAt: Spot = step < 4 ? [BUYER[0] - 0.75, 0.68, BUYER[2] + 0.3] : [SELLER[0] - 0.75, 0.68, SELLER[2] + 0.3];
    const shareAt: Spot = step < 4 ? [SELLER[0] + 0.75, 0.68, SELLER[2] + 0.3] : this.fails ? above(HOUSE, 0.5, 2.75) : [BUYER[0] + 0.75, 0.68, BUYER[2] + 0.3];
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
    this.bases.forEach((b, i) => { b.children[0]!.scale.y = 1 + this.lift.value[i]! * 2; b.position.y = 0; b.children.slice(1).forEach((c) => { if (!c.userData.label) c.position.y = (c.userData.y ??= c.position.y) + this.lift.value[i]! * 0.44; }); });
    this.things.forEach((t, i) => {
      const [x, y, z, s] = [0, 1, 2, 3].map((n) => this.spots.value[i * 4 + n]!) as [number, number, number, number];
      const far = Math.hypot(this.spots.target[i * 4]! - x, this.spots.target[i * 4 + 2]! - z);
      t.position.set(x, y + Math.min(1.4, far * 0.3), z);
      t.scale.setScalar(Math.max(0.001, s));
    });
    const y = (i: number) => 0.22 + this.lift.value[i]! * 0.44;
    this.crowd.put({ x: BUYER[0], y: y(0), z: BUYER[2], face: 0.5, scale: 1.9, pose: 'buy' }, 1);
    this.crowd.put({ x: SELLER[0], y: y(4), z: SELLER[2], face: -0.5, scale: 1.9, pose: 'sell' }, 2);
    this.crowd.put({ x: BROKER_A[0] - 0.35, y: y(1), z: BROKER_A[2] + 0.1, face: 0, scale: 1.7, pose: 'calm', color: this.fails ? '#9a9f9d' : '#46565c' }, 3);
    this.crowd.put({ x: BROKER_B[0] - 0.35, y: y(3), z: BROKER_B[2] + 0.1, face: 0, scale: 1.7, pose: 'calm', color: '#46565c' }, 4);
    this.crowd.put({ x: HOUSE[0], y: y(5), z: HOUSE[2] + 0.45, face: 0, scale: 1.45, pose: 'calm', color: PAINT.teal }, 5);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    const direction = new THREE.Vector3(0.1, 0.72, 1);
    const wide = aspect > 1.5;
    // Up close, the names at the back would float at the edge without their buildings.
    this.back.forEach((label) => { label.visible = wide || this.now > 2; });
    if (wide) return { center: new THREE.Vector3(0, 0.9, -0.8), size: new THREE.Vector3(15, 2.6, 8.4), direction };
    // Narrow screens follow the action instead of showing everything tiny.
    const close: [Spot, number][] = [[[-4.6, 0.8, 0.8], 5.8], [[0, 0.8, 0.6], 9.2], [[0, 0.8, 0.3], 6.2], [[0, 0.9, -1.8], 6], [[0, 0.8, -1], 14.6]];
    const [center, width] = close[this.now]!;
    return { center: new THREE.Vector3(...center), size: new THREE.Vector3(width, 3, this.now > 2 ? 6 : 3.4), direction };
  }
}
