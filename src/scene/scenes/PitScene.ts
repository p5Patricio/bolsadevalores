import * as THREE from 'three';
import { LEVELS, priceAt, type Order } from '@/domain/book';
import { freeSlot } from '@/domain/slots';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, flat, light, many, mesh, noise, octagon, octagonRadius, PAINT, panelling, rail, sign, tiers, turned, type Pose, type Sign } from '../parts';
import { Springs } from '../springs';

export interface PitState { orders: Order[]; last: number }

const CORE = 1.15, WIDTH = 0.74, RISE = 0.4, CAPACITY = 200;
export const ringMiddle = (level: number) => CORE + (level + 0.5) * WIDTH;
export const ringTop = (level: number) => (level + 1) * RISE;
const RIM = CORE + LEVELS * WIDTH;
/** One side at the back stays clear: that is where the prices are painted, in full view. */
const AISLE = 0.4, PRICES = (Math.PI * 3) / 4;
const slotsAt = (level: number) => Math.floor((ringMiddle(level) * (Math.PI * 2 - AISLE * 2)) / 0.56);

interface Trader { id: number; pose: Pose; level: number; slot: number; leaving: boolean }

/** The step is the price. Buyers fill the low steps, sellers the high ones. */
export default class PitScene extends SceneModel<PitState> {
  private readonly crowd: Crowd;
  private readonly traders: (Trader | null)[] = Array.from({ length: CAPACITY }, () => null);
  private readonly spots = new Springs(CAPACITY * 4, 95, 15);
  private readonly glow = new Springs(LEVELS, 90, 17);
  private readonly rings: THREE.MeshStandardMaterial[] = [];
  private readonly boards: Sign[] = [];
  private readonly base = new THREE.Color('#b9b3a5');
  private readonly pale = new THREE.Color('#cbc5b7');
  private readonly lit = new THREE.Color('#fffaf0');

  constructor() {
    super();
    light(this.scene, 11);
    const { group: steps, treads } = tiers(LEVELS, CORE, WIDTH, RISE);
    this.rings.push(...treads);
    this.scene.add(steps, panelling(RIM + 0.02, ringTop(LEVELS - 1) - 0.1, 6), rail(RIM - 0.02, ringTop(LEVELS - 1), 0.62, [3]));
    for (let i = 0; i < LEVELS; i++) this.scene.add(flat(sign(String(priceAt(i)), 0.9, 0.6), Math.sin(PRICES) * ringMiddle(i), ringTop(i) + 0.012, Math.cos(PRICES) * ringMiddle(i)));
    // The floor of the pit: an inlaid star around the price post.
    this.scene.add(mesh(octagon(CORE + 0.02, 0.05), PAINT.paper), mesh(octagon(0.95, 0.012, 0.89), PAINT.brass, 0, 0.05, 0), mesh(octagon(0.6, 0.012, 0.5), PAINT.walnut, 0, 0.05, 0));
    this.scene.add(mesh(turned([[0, 0], [0.42, 0], [0.42, 0.1], [0.28, 0.16], [0.2, 0.3], [0.26, 0.5], [0.17, 0.72], [0.15, 1.35], [0.24, 1.5], [0.24, 1.58], [0, 1.6]], 32), PAINT.walnut));
    this.scene.add(
      mesh(octagon(0.94, 0.1), PAINT.walnut, 0, 1.62, 0), mesh(octagon(0.98, 0.04), PAINT.brass, 0, 1.71, 0), mesh(octagon(0.84, 0.84), PAINT.ink, 0, 1.74, 0), mesh(octagon(0.98, 0.04), PAINT.brass, 0, 2.57, 0), mesh(octagon(0.94, 0.1), PAINT.walnut, 0, 2.6, 0),
      mesh(turned([[0, 0], [0.66, 0], [0.6, 0.08], [0.3, 0.2], [0.14, 0.3], [0.1, 0.4], [0.13, 0.46], [0.05, 0.56], [0, 0.72]], 32), PAINT.brass, 0, 2.69, 0),
      mesh(many(box(0.07, 0.86, 0.07), Array.from({ length: 8 }, (_, i) => { const t = Math.PI / 8 + (i * Math.PI) / 4; return [Math.sin(t) * 0.92, 2.15, Math.cos(t) * 0.92, t]; })), PAINT.brass),
    );
    for (let i = 0; i < 8; i++) {
      const board = sign('100', 0.64, 0.66, '#f3e3bd');
      const a = (i * Math.PI) / 4;
      board.object.position.set(Math.sin(a) * 0.85, 2.15, Math.cos(a) * 0.85);
      board.object.rotation.y = a;
      this.boards.push(board);
      this.scene.add(board.object);
    }
    this.crowd = new Crowd(this.scene, CAPACITY);
  }

  private place(slot: number, level: number, id: number) {
    const angle = PRICES + AISLE + ((slot + 0.5 + (noise(id) - 0.5) * 0.4) / slotsAt(level)) * (Math.PI * 2 - AISLE * 2);
    const r = octagonRadius(angle, ringMiddle(level) + (noise(id + 50) - 0.5) * 0.16);
    return { x: Math.sin(angle) * r, y: ringTop(level), z: Math.cos(angle) * r };
  }

  private send(i: number, x: number, y: number, z: number, scale: number, instant: boolean, delay = 0) {
    [x, y, z, scale].forEach((v, n) => this.spots.set(i * 4 + n, v, instant, delay));
  }

  set({ orders, last }: PitState, instant: boolean) {
    const wanted = new Map(orders.map((o) => [o.id, o]));
    this.traders.forEach((t, i) => {
      if (!t || t.leaving) return;
      const order = wanted.get(t.id);
      if (order && order.side === t.pose && order.level === t.level) { wanted.delete(t.id); return; }
      if (order) wanted.delete(t.id);
      t.leaving = true;
      // The deal happens at the centre, in front of everybody.
      this.send(i, noise(t.id) * 0.8 - 0.4, 0.2, 0.75, 0, instant);
      if (order) wanted.set(order.id, order);
    });
    for (const order of wanted.values()) {
      const i = this.traders.findIndex((t) => !t);
      if (i < 0) break;
      const taken = new Set(this.traders.filter((t) => t && !t.leaving && t.level === order.level).map((t) => t!.slot));
      const slots = slotsAt(order.level);
      const slot = freeSlot(taken, Math.floor(noise(order.id + 1) * slots), slots);
      this.traders[i] = { id: order.id, pose: order.side, level: order.level, slot, leaving: false };
      const to = this.place(slot, order.level, order.id);
      const out = 1.12 * RIM / Math.hypot(to.x, to.z);
      this.send(i, to.x * out, ringTop(LEVELS - 1), to.z * out, 0.2, true);
      this.send(i, to.x, to.y, to.z, 1, instant);
    }
    this.rings.forEach((_, i) => this.glow.set(i, i === last ? 1 : 0, instant));
    this.boards.forEach((b) => b.write(String(priceAt(last))));
  }

  step(dt: number) {
    const moving = this.spots.step(dt);
    const fading = this.glow.step(dt);
    this.rings.forEach((m, i) => m.color.copy(this.base).lerp(this.pale, i % 2).lerp(this.lit, Math.min(1, this.glow.value[i]!)));
    this.traders.forEach((t, i) => {
      if (!t) return;
      const [x, y, z, scale] = [0, 1, 2, 3].map((n) => this.spots.value[i * 4 + n]!) as [number, number, number, number];
      if (t.leaving && scale < 0.04) { this.traders[i] = null; return; }
      const far = Math.hypot(this.spots.target[i * 4]! - x, this.spots.target[i * 4 + 2]! - z);
      this.crowd.put({ x, y: y + Math.sin(Math.min(1, far / 2) * Math.PI) * 0.7, z, face: Math.atan2(-x, -z), scale: Math.max(0, scale) * 1.55, pose: t.pose }, t.id);
    });
    this.crowd.done();
    return moving || fading;
  }

  frame(aspect: number): Frame {
    return aspect > 1.25
      ? { center: new THREE.Vector3(0, 1.9, 0), size: new THREE.Vector3(17, 4.6, 16.6), direction: new THREE.Vector3(0.1, 0.86, 1) }
      : { center: new THREE.Vector3(0, 1.4, 0), size: new THREE.Vector3(15.6, 4.6, 16), direction: new THREE.Vector3(0.1, 1.15, 1) };
  }
}
