import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, join, light, mesh, octagon, paint, PAINT } from '../parts';
import { Springs } from '../springs';

export interface ShareState { pieces: number; mine: number; growth: number }
const RADIUS = 2.7, HEIGHT = 1.6, FLOORS = 4, MAX = 24;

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
    this.scene.add(mesh(octagon(3.7, 0.12), PAINT.stoneDark), mesh(octagon(3.45, 0.06), PAINT.stone, 0, 0.12, 0), mesh(octagon(3.3, 0.012, 3.26), PAINT.brass, 0, 0.18, 0));
    this.crowd = new Crowd(this.scene, MAX);
    this.tall.set(0, 1, true);
  }

  /** Every piece is a real slice: windows outside, floors and rooms on the cut. */
  private build(pieces: number) {
    for (const w of this.wedges) {
      this.scene.remove(w.group);
      w.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    }
    const arc = (Math.PI * 2) / pieces, gap = 0.02, curveSegments = Math.ceil(64 / pieces);
    const slice = (radius: number, from: number, to: number, depth: number, start = 0) => {
      const shape = new THREE.Shape();
      const x = Math.cos((from + to) / 2) * start, y = Math.sin((from + to) / 2) * start;
      shape.moveTo(x, y);
      shape.absarc(0, 0, radius, from, to, false);
      shape.lineTo(x, y);
      return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments }).rotateX(-Math.PI / 2);
    };
    this.wedges = Array.from({ length: pieces }, (_, i) => {
      const from = i * arc + gap, to = (i + 1) * arc - gap, middle = (from + to) / 2;
      const roof = paint(PAINT.plum), wall = paint(PAINT.paper, 'facade');
      // Three keeps cylinder angles from +z, shapes from +x.
      const shell = new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, curveSegments, 1, true, Math.PI / 2 + from, to - from);
      const floors = Array.from({ length: FLOORS + 1 }, (_, n) => slice(RADIUS - 0.01, from, to, 0.045).translate(0, Math.min(HEIGHT - 0.045, (n * HEIGHT) / FLOORS), 0));
      const inset = Math.min(0.05, arc * 0.12);
      const ledge = (radius: number, h: number) => new THREE.CylinderGeometry(radius, radius, h, curveSegments, 1, true, Math.PI / 2 + from, to - from);
      const walls = Array.from({ length: 4 }, (_, n) => ledge(0.6 + n * 0.55, HEIGHT).translate(0, HEIGHT / 2, 0));
      const partitions = paint(PAINT.oak); partitions.side = THREE.DoubleSide;
      const parapet = new THREE.Shape();
      parapet.absarc(0, 0, RADIUS + 0.05, from, to, false);
      parapet.absarc(0, 0, RADIUS - 0.09, to, from, true);
      const edge = (h: number) => new THREE.ExtrudeGeometry(parapet, { depth: h, bevelEnabled: false, curveSegments }).rotateX(-Math.PI / 2);
      const group = new THREE.Group();
      group.add(
        mesh(shell, wall, 0, HEIGHT / 2, 0),
        mesh(slice(RADIUS - 0.16, from + inset, to - inset, HEIGHT), PAINT.walnut),
        mesh(join(floors), PAINT.paper), mesh(join(walls), partitions),
        mesh(edge(0.16), PAINT.stoneDark), mesh(ledge(RADIUS + 0.055, 0.02), PAINT.brass, 0, 0.17, 0),
        mesh(slice(RADIUS - 0.05, from, to, 0.1), roof, 0, HEIGHT, 0),
        mesh(edge(0.2), PAINT.paper, 0, HEIGHT, 0),
        mesh(edge(0.018), PAINT.brass, 0, HEIGHT + 0.2, 0),
      );
      // A door for every owner, and machinery on the roof.
      const door = mesh(box(0.05, 0.3, pieces > 12 ? 0.16 : 0.3), PAINT.brass, Math.cos(middle) * (RADIUS + 0.02), 0.31, -Math.sin(middle) * (RADIUS + 0.02));
      door.rotation.y = middle;
      const vent = mesh(box(0.2, 0.13, 0.16), PAINT.steel, Math.cos(middle) * 1.02, HEIGHT + 0.16, -Math.sin(middle) * 1.02);
      vent.rotation.y = middle;
      group.add(door, vent);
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
      w.wall.color.set(PAINT.paper).lerp(this.shade.set('#a9c2f7'), m);
      const r = (this.pieces > 12 ? 2.2 : 1.75) + out;
      this.crowd.put({ x: Math.cos(a) * r, y: 0.18 + (HEIGHT + 0.1) * h, z: -Math.sin(a) * r, face: a + Math.PI / 2, scale: this.pieces > 12 ? 1.05 : 1.55, pose: 'calm', color: m > 0.5 ? PAINT.buy : '#59676c' }, i + 3);
    });
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(0, 1.5, 0), size: new THREE.Vector3(7.2, 3.6, 6.6), direction: new THREE.Vector3(0.25, 0.72, 1) };
  }
}
