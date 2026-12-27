import * as THREE from 'three';
import { CLOSE, valueAt } from '@/domain/day';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, flat, light, mesh, noise, octagon, octagonRadius, PAINT, sign, tube, type Sign } from '../parts';
import { basket } from '../props';
import { Springs } from '../springs';

export interface FundState { minute: number; ordered: number | null; prices: { fund: string; etf: string }; names: { fund: string; etf: string } }
const LEFT = -4, RIGHT = 4, QUEUE = 13;
const mast = (value: number) => 2.2 + (value - 96) * 0.3;

/** Same basket on both. One has a door that opens at the close, the other an open pit. */
export default class FundScene extends SceneModel<FundState> {
  private readonly tags: { group: THREE.Group; text: Sign; pole: THREE.Mesh }[] = [];
  private readonly s = new Springs(6, 90, 15);
  private readonly line = new Springs(QUEUE, 60, 13);
  private readonly doors: THREE.Mesh[] = [];
  private readonly hand = new THREE.Group();
  private readonly hour = new THREE.Group();
  private readonly crowd: Crowd;
  private named = false;
  private minute = 0;
  private ordered: number | null = null;

  constructor() {
    super();
    light(this.scene, 10);
    this.scene.add(mesh(octagon(2.5, 0.16), PAINT.stepLight, LEFT, 0, 0));
    this.scene.add(mesh(octagon(1.75, 1.5), PAINT.paper, LEFT, 0.16, 0), mesh(octagon(1.9, 0.16), PAINT.ink, LEFT, 1.64, 0));
    for (const side of [-1, 1]) {
      const d = mesh(box(0.36, 0.95, 0.08), PAINT.ink, LEFT + side * 0.18, 0.64, 1.77);
      this.doors.push(d);
      this.scene.add(d);
    }
    this.scene.add(mesh(box(0.72, 0.95, 0.03), '#ffcf8a', LEFT, 0.64, 1.74));
    const b1 = basket(1.05); b1.position.set(LEFT, 1.8, -0.2);
    const b2 = basket(1.05); b2.position.set(RIGHT, 0.2, 0);
    this.scene.add(b1, b2);
    for (let i = 0; i < 3; i++) this.scene.add(mesh(octagon(1.8 + i * 0.6, 0.2 + i * 0.36, 1.2 + i * 0.6), i % 2 ? PAINT.stepLight : PAINT.step, RIGHT, 0, 0));
    this.scene.add(mesh(octagon(1.22, 0.1), PAINT.step, RIGHT, 0, 0));

    const face = mesh(tube(0.72, 0.72, 0.12), PAINT.paper, 0, 3.4, -1.6);
    const rim = mesh(new THREE.TorusGeometry(0.74, 0.09, 12, 48), PAINT.ink, 0, 3.4, -1.55);
    face.rotation.x = Math.PI / 2;
    this.hand.add(mesh(box(0.07, 0.56, 0.05), PAINT.ink, 0, 0.26, 0));
    this.hour.add(mesh(box(0.1, 0.38, 0.05), PAINT.brick, 0, 0.17, 0));
    this.hand.position.set(0, 3.4, -1.46);
    this.hour.position.set(0, 3.4, -1.5);
    this.scene.add(face, rim, this.hand, this.hour, mesh(tube(0.08, 0.12, 2.7), PAINT.ink, 0, 1.35, -1.65));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const tick = mesh(box(0.045, i % 3 ? 0.08 : 0.16, 0.03), PAINT.ink, Math.sin(a) * 0.58, 3.4 + Math.cos(a) * 0.58, -1.52);
      tick.rotation.z = -a;
      this.scene.add(tick);
    }

    for (const x of [LEFT - 2.35, RIGHT + 2.75]) {
      const group = new THREE.Group();
      const text = sign('?', 1.5, 0.76, PAINT.paper, PAINT.ink);
      text.object.position.z = 0.09;
      group.add(mesh(box(1.62, 0.88, 0.14), PAINT.ink), text.object);
      const pole = mesh(tube(0.06, 0.06, 1), PAINT.ink, x, 0.5, -0.8);
      group.position.set(x, 2, -0.7);
      this.scene.add(group, pole);
      this.tags.push({ group, text, pole });
    }
    this.crowd = new Crowd(this.scene, 60);
  }

  set({ minute, ordered, prices, names }: FundState, instant: boolean) {
    if (!this.named) {
      this.named = true;
      this.scene.add(flat(sign(names.fund, 4.6, 0.72, 'page'), LEFT, 0.012, 4.1), flat(sign(names.etf, 2, 0.72, 'page'), RIGHT, 0.012, 3.55));
    }
    this.minute = minute;
    this.ordered = ordered;
    const closed = minute >= CLOSE;
    this.s.set(0, mast(closed ? valueAt(CLOSE) : 99), instant);
    this.s.set(1, mast(valueAt(minute)), instant);
    this.s.set(2, closed ? 1 : 0, instant);
    this.s.set(3, minute, instant);
    this.s.set(4, closed ? 0 : 1, instant);
    this.tags[0]!.text.write(prices.fund);
    this.tags[1]!.text.write(prices.etf);
    const waiting = Math.min(QUEUE - 1, Math.floor((minute / CLOSE) * QUEUE));
    for (let i = 0; i < QUEUE; i++) {
      const here = i === QUEUE - 1 ? ordered !== null : i < waiting;
      this.line.set(i, !closed && here ? 1 : 0, instant, closed ? i * 0.05 : 0);
    }
  }

  step(dt: number) {
    const moving = [this.s.step(dt), this.line.step(dt)].some(Boolean);
    this.tags.forEach((t, i) => { const y = this.s.value[i]!; t.group.position.y = y; t.pole.scale.y = y; t.pole.position.y = y / 2; });
    this.doors.forEach((d, i) => { d.position.x = LEFT + (i ? 1 : -1) * (0.18 + this.s.value[2]! * 0.34); });
    const m = this.s.value[3]! + 570;
    this.hand.rotation.z = -((m % 60) / 60) * Math.PI * 2;
    this.hour.rotation.z = -((m % 720) / 720) * Math.PI * 2;
    // The line bends along the front of the building.
    let place = 0;
    for (let i = 0; i < QUEUE; i++) {
      const v = this.line.value[i]!;
      const you = i === QUEUE - 1;
      const n = place;
      place += this.line.target[i]! > 0 ? 1 : 0;
      const x = LEFT + (n < 6 ? -n * 0.42 : -2.1 + (n - 6) * 0.42), z = n < 6 ? 2.3 : 2.95;
      this.crowd.put({ x, y: 0.01 + (z < 2.4 ? 0.16 : 0), z: z + (1 - v) * -0.6, face: n < 6 ? 1.2 : -1.2, scale: v * (you ? 1.5 : 1.15), pose: you ? 'buy' : 'calm', color: you ? PAINT.buy : i % 3 ? PAINT.paper : PAINT.pink }, i);
    }
    // Trading goes on all session: people swap places as the clock moves.
    for (let i = 0; i < 34; i++) {
      const ring = i % 3, turn = Math.floor(this.minute / 26);
      const a = 0.5 + ((i + noise(i + turn * 3) * 0.7) / 34) * (Math.PI * 2 - 1);
      const r = octagonRadius(a, 1.5 + ring * 0.6);
      const side = noise(i * 3 + turn) > 0.5 ? 'buy' : 'sell';
      this.crowd.put({ x: RIGHT + Math.sin(a) * r, y: 0.2 + ring * 0.36, z: Math.cos(a) * r, face: a + Math.PI, scale: Math.max(0, this.s.value[4]!) * 1.1, pose: side }, i + 20);
    }
    if (this.ordered !== null) this.crowd.put({ x: RIGHT, y: 0.92, z: 2.72, face: 0, scale: 1.5, pose: 'buy' }, 12);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    return { center: new THREE.Vector3(0.15, 1.7, 0.7), size: new THREE.Vector3(15, 4.6, 6.8), direction: new THREE.Vector3(0, aspect > 1.4 ? 0.55 : 0.7, 1) };
  }
}
