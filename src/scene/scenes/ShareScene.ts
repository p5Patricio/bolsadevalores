import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, light, mesh, octagon, paint, PAINT } from '../parts';
import { Springs } from '../springs';

export interface ShareState { pieces: number; mine: number; growth: number }
const RADIUS = 2.7, HEIGHT = 1.7, MAX = 24;

/** The company is a round building. Every piece has an owner standing on its roof. */
export default class ShareScene extends SceneModel<ShareState> {
  private wedges: { group: THREE.Group; wall: THREE.MeshStandardMaterial; roof: THREE.MeshStandardMaterial }[] = [];
  private readonly out = new Springs(MAX, 120, 15);
  private readonly mineness = new Springs(MAX, 140, 22);
  private readonly tall = new Springs(1, 70, 12);
  private readonly crowd: Crowd;
  private pieces = 0;
  private readonly shade = new THREE.Color();

  constructor() {
    super();
    light(this.scene, 6);
    this.scene.add(mesh(octagon(3.7, 0.18), PAINT.step));
    this.crowd = new Crowd(this.scene, MAX);
    this.tall.set(0, 1, true);
  }

  private build(pieces: number) {
    for (const w of this.wedges) {
      this.scene.remove(w.group);
      w.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    }
    const arc = (Math.PI * 2) / pieces, gap = 0.022;
    this.wedges = Array.from({ length: pieces }, (_, i) => {
      const from = i * arc + gap, to = (i + 1) * arc - gap;
      const shape = new THREE.Shape().moveTo(0, 0);
      shape.absarc(0, 0, RADIUS, from, to, false);
      shape.lineTo(0, 0);
      const body = new THREE.ExtrudeGeometry(shape, { depth: HEIGHT, bevelEnabled: false, curveSegments: Math.ceil(64 / pieces) }).rotateX(-Math.PI / 2);
      const cap = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: Math.ceil(64 / pieces) }).rotateX(-Math.PI / 2);
      const wall = paint(PAINT.paper), roof = paint(PAINT.plum);
      const group = new THREE.Group();
      const middle = (from + to) / 2;
      const windowWide = pieces > 12 ? 0.3 : 0.62;
      const lid = mesh(cap, roof, 0, HEIGHT, 0);
      group.add(mesh(body, wall), lid);
      for (const y of [0.42, 1.12]) {
        const w = mesh(box(0.06, 0.42, windowWide), PAINT.ink, Math.cos(middle) * RADIUS * (pieces > 12 ? 1 : 0.995), y, -Math.sin(middle) * RADIUS * (pieces > 12 ? 1 : 0.995));
        w.rotation.y = middle;
        group.add(w);
      }
      group.position.y = 0.18;
      this.scene.add(group);
      return { group, wall, roof };
    });
  }

  set({ pieces, mine, growth }: ShareState, instant: boolean) {
    if (pieces !== this.pieces) {
      this.build(pieces);
      this.pieces = pieces;
      for (let i = 0; i < pieces; i++) { this.out.set(i, instant ? 0 : 0.55, true); this.mineness.set(i, i < mine ? 1 : 0, true); }
    }
    // Yours start at the front so they are never hidden.
    for (let i = 0; i < pieces; i++) {
      this.out.set(i, this.isMine(i, mine) ? 0.5 : 0, instant);
      this.mineness.set(i, this.isMine(i, mine) ? 1 : 0, instant);
    }
    this.tall.set(0, growth, instant);
  }

  private isMine(i: number, mine: number) {
    const front = Math.floor(this.pieces * 0.75);
    const start = (front - Math.floor(mine / 2) + this.pieces) % this.pieces;
    return (i - start + this.pieces) % this.pieces < mine;
  }

  step(dt: number) {
    const moving = [this.out.step(dt), this.mineness.step(dt), this.tall.step(dt)].some(Boolean);
    const arc = (Math.PI * 2) / this.pieces, h = this.tall.value[0]!;
    this.wedges.forEach((w, i) => {
      const a = (i + 0.5) * arc, out = this.out.value[i]!, m = Math.min(1, Math.max(0, this.mineness.value[i]!));
      w.group.position.set(Math.cos(a) * out, 0.18, -Math.sin(a) * out);
      w.group.scale.y = h;
      w.roof.color.set(PAINT.plum).lerp(this.shade.set(PAINT.buy), m);
      w.wall.color.set(PAINT.paper).lerp(this.shade.set('#b9a0ff'), m);
      const r = (this.pieces > 12 ? 2.2 : 1.75) + out;
      this.crowd.put({ x: Math.cos(a) * r, y: 0.18 + (HEIGHT + 0.12) * h, z: -Math.sin(a) * r, face: a + Math.PI / 2, scale: this.pieces > 12 ? 1.05 : 1.55, pose: 'calm', color: m > 0.5 ? PAINT.buy : PAINT.paper }, i + 3);
    });
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(0, 1.5, 0), size: new THREE.Vector3(7.2, 3.6, 6.6), direction: new THREE.Vector3(0.25, 0.72, 1) };
  }
}
