import * as THREE from 'three';
import { CLOSE, valueAt } from '@/domain/day';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, drawn, FONT, flat, group, light, many, mesh, noise, octagon, octagonRadius, PAINT, sign, tiers, tube, turned, type Sign } from '../parts';
import { basket, pillars } from '../props';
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
    // The fund is a bank: steps, columns and a bronze door that only opens at the close.
    const corners = Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 8 + Math.PI / 16, r = octagonRadius(a, 1.86); return [Math.sin(a) * r, 0.24, Math.cos(a) * r] as [number, number, number]; }).filter(([x, , z]) => z < 1.5 || Math.abs(x) > 0.5);
    const windows = [1, 2, 3, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; return [Math.sin(a) * 1.61, 0.92, Math.cos(a) * 1.61, a] as [number, number, number, number]; });
    const bank = group(
      mesh(octagon(2.5, 0.08), PAINT.stoneDark), mesh(octagon(2.32, 0.08), PAINT.stone, 0, 0.08, 0), mesh(octagon(2.12, 0.08), PAINT.paper, 0, 0.16, 0),
      mesh(octagon(1.6, 1.36), PAINT.paper, 0, 0.24, 0), mesh(many(box(0.62, 0.8, 0.06, 0.012), windows), PAINT.stoneDark), mesh(many(box(0.48, 0.66, 0.09, 0.008), windows), PAINT.glass), mesh(many(box(0.025, 0.66, 0.11, 0), windows), PAINT.brass),
      pillars(0.1, 1.3, corners), mesh(octagon(2.08, 0.12), PAINT.paper, 0, 1.54, 0), mesh(octagon(2.02, 0.03), PAINT.brass, 0, 1.66, 0), mesh(octagon(2.18, 0.08), PAINT.paper, 0, 1.69, 0),
      mesh(many(turned([[0, 0], [0.035, 0], [0.02, 0.05], [0.038, 0.12], [0.02, 0.2], [0.035, 0.24], [0, 0.24]], 8), Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2, r = octagonRadius(a, 2.02); return [Math.sin(a) * r, 1.77, Math.cos(a) * r]; })), PAINT.paper), mesh(octagon(2.08, 0.05, 1.95), PAINT.paper, 0, 2.0, 0),
      mesh(box(1.0, 1.24, 0.12), PAINT.stoneDark, 0, 0.86, 1.58), mesh(box(0.74, 1.06, 0.03, 0), new THREE.MeshStandardMaterial({ color: '#ffdca0', emissive: '#ffcf85', emissiveIntensity: 0.75 }), 0, 0.77, 1.64),
    );
    bank.position.x = LEFT;
    this.scene.add(bank);
    for (const side of [-1, 1]) {
      const d = mesh(box(0.37, 1.04, 0.06), '#7a5a34', LEFT + side * 0.185, 0.77, 1.7, 'metal');
      d.add(mesh(many(box(0.24, 0.26, 0.03, 0.01), [[0, 0.31, 0.03], [0, 0, 0.03], [0, -0.31, 0.03]]), PAINT.brass), mesh(new THREE.SphereGeometry(0.025, 12, 8), PAINT.brass, -side * 0.13, 0.155, 0.06));
      this.doors.push(d);
      this.scene.add(d);
    }
    const b1 = basket(1.2); b1.position.set(LEFT, 1.77, 0);
    const b2 = basket(1.0); b2.position.set(RIGHT, 0.16, 0);
    const pit = tiers(3, 1.2, 0.6, 0.33); pit.group.position.set(RIGHT, 0, 0);
    this.scene.add(b1, b2, pit.group, mesh(octagon(1.22, 0.1), PAINT.paper, RIGHT, 0, 0));

    // A street clock.
    const face = drawn(1.36, 1.36, (pen, w) => {
      pen.fillStyle = '#f6f1e4'; pen.beginPath(); pen.arc(w / 2, w / 2, w * 0.5, 0, 7); pen.fill(); pen.fillStyle = '#20302f'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `650 ${w * 0.12}px ${FONT}`; pen.translate(w / 2, w / 2);
      for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; pen.fillText(String(i), Math.sin(a) * w * 0.35, -Math.cos(a) * w * 0.35); }
      for (let i = 0; i < 60; i++) { pen.save(); pen.rotate((i * Math.PI) / 30); pen.fillRect(-w * 0.004, -w * 0.475, w * (i % 5 ? 0.008 : 0.016), w * (i % 5 ? 0.025 : 0.04)); pen.restore(); }
    });
    (face.material as THREE.MeshStandardMaterial).transparent = true;
    face.position.set(0, 3.4, -1.5);
    this.hand.add(mesh(box(0.05, 0.6, 0.03, 0.01), PAINT.ink, 0, 0.24, 0), mesh(tube(0.05, 0.05, 0.05, 16).rotateX(Math.PI / 2), PAINT.brass));
    this.hour.add(mesh(box(0.08, 0.42, 0.03, 0.01), PAINT.ink, 0, 0.15, 0));
    this.hand.position.set(0, 3.4, -1.42);
    this.hour.position.set(0, 3.4, -1.46);
    this.scene.add(face, this.hand, this.hour, mesh(new THREE.TorusGeometry(0.73, 0.065, 14, 64), PAINT.brass, 0, 3.4, -1.52), mesh(tube(0.74, 0.74, 0.2, 48).rotateX(Math.PI / 2), PAINT.ink, 0, 3.4, -1.62),
      mesh(turned([[0, 0], [0.34, 0], [0.34, 0.1], [0.24, 0.16], [0.2, 0.42], [0.24, 0.48], [0.12, 0.6], [0.085, 1.2], [0.12, 1.26], [0.08, 1.32], [0.07, 2.3], [0.13, 2.4], [0.09, 2.5], [0.1, 2.72], [0, 2.72]], 28), PAINT.ink, 0, 0, -1.62), mesh(turned([[0, 0], [0.12, 0], [0.06, 0.08], [0.08, 0.16], [0.02, 0.3], [0, 0.4]], 18), PAINT.brass, 0, 4.13, -1.62));

    for (const x of [LEFT - 2.35, RIGHT + 2.75]) {
      const plate = new THREE.Group();
      const text = sign('?', 1.46, 0.72, '#f3e3bd');
      text.object.position.z = 0.09;
      plate.add(mesh(box(1.7, 0.96, 0.08), PAINT.brass, 0, 0, -0.02), mesh(box(1.58, 0.84, 0.14), PAINT.ink), text.object);
      this.scene.add(mesh(turned([[0, 0], [0.24, 0], [0.24, 0.05], [0.12, 0.12], [0.07, 0.24], [0, 0.24]], 24), PAINT.ink, x, 0, -0.8));
      const pole = mesh(tube(0.045, 0.045, 1), PAINT.brass, x, 0.5, -0.8);
      plate.position.set(x, 2, -0.7);
      this.scene.add(plate, pole);
      this.tags.push({ group: plate, text, pole });
    }
    this.crowd = new Crowd(this.scene, 60);
  }

  set({ minute, ordered, prices, names }: FundState, instant: boolean) {
    if (!this.named) {
      this.named = true;
      const cards = [flat(sign(names.fund, 4.2, 0.62, 'page'), LEFT, 0.25, 3.75), flat(sign(names.etf, 2, 0.62, 'page'), RIGHT, 0.25, 3.75)];
      cards.forEach((c) => { c.rotation.x = -0.6; });
      this.scene.add(...cards);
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
    this.doors.forEach((d, i) => { d.position.x = LEFT + (i ? 1 : -1) * (0.185 + this.s.value[2]! * 0.34); });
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
      this.crowd.put({ x, y: z < 2.4 ? 0.08 : 0, z: z + (1 - v) * -0.6, face: n < 6 ? 1.2 : -1.2, scale: v * (you ? 1.5 : 1.15), pose: you ? 'buy' : 'calm', color: you ? PAINT.buy : ['#46565c', '#5a4a3c', '#5b5f52', '#6b4038'][i % 4]! }, i);
    }
    // Trading goes on all session: people swap places as the clock moves.
    for (let i = 0; i < 34; i++) {
      const ring = i % 3, turn = Math.floor(this.minute / 26);
      const a = 0.5 + ((i + noise(i + turn * 3) * 0.7) / 34) * (Math.PI * 2 - 1);
      const r = octagonRadius(a, 1.5 + ring * 0.6);
      const side = noise(i * 3 + turn) > 0.5 ? 'buy' : 'sell';
      this.crowd.put({ x: RIGHT + Math.sin(a) * r, y: (ring + 1) * 0.33, z: Math.cos(a) * r, face: a + Math.PI, scale: Math.max(0, this.s.value[4]!) * 1.1, pose: side }, i + 20);
    }
    if (this.ordered !== null) this.crowd.put({ x: RIGHT, y: 0.99, z: 2.72, face: 0, scale: 1.5, pose: 'buy' }, 12);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    return { center: new THREE.Vector3(0.15, 1.7, 0.7), size: new THREE.Vector3(15, 4.6, 6.8), direction: new THREE.Vector3(0, aspect > 1.4 ? 0.55 : 0.7, 1) };
  }
}
