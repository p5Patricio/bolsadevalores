import * as THREE from 'three';
import { weights, type Method } from '@/domain/index-math';
import { SceneModel, type Frame } from '../engine';
import { box, COMPANY_PAINT, flat, group, light, many, mesh, octagon, paint, PAINT, sign, turned, type Sign } from '../parts';
import { companySize, emblem } from '../props';
import { Springs } from '../springs';

export interface IndexState { moves: number[]; method: Method; level: string; names: string[] }
const STACK = 4.2;

/** Five companies, and a column made of them. How thick each slice is depends on the recipe. */
export default class IndexScene extends SceneModel<IndexState> {
  private readonly towers: THREE.Mesh[] = [];
  private readonly crowns: THREE.Group[] = [];
  private readonly joints: THREE.Mesh[] = [];
  private readonly slices: THREE.Mesh[] = [];
  private readonly heights = new Springs(10, 120, 13);
  private readonly board: Sign;
  private readonly where: number[] = [];
  private named = false;

  constructor() {
    super();
    light(this.scene, 8);
    const gap = 0.42;
    let x = -5.2;
    COMPANY_PAINT.forEach((color, i) => {
      const { radius } = companySize(i);
      const pad = Math.max(radius, 0.62);
      x += pad;
      this.where.push(x);
      // A building with a stone foot and a cornice. The shaft stretches; foot and roof keep their size.
      const shaft = paint(color, 'facade');
      const t = mesh(new THREE.CylinderGeometry(radius, radius, 1, 72, 1, true), shaft, x, 0.5, 0);
      const crown = group(
        mesh(turned([[0, -0.06], [radius + 0.01, -0.06], [radius + 0.02, -0.03], [radius + 0.07, 0.01], [radius + 0.07, 0.05], [radius - 0.02, 0.05], [radius - 0.03, 0.0], [0, 0.0]], 72), PAINT.stone),
        mesh(new THREE.TorusGeometry(radius + 0.03, 0.012, 6, 72).rotateX(Math.PI / 2), PAINT.brass, 0, -0.05, 0),
      );
      const what = emblem(i);
      what.scale.setScalar([1.45, 0.72, 1.05, 0.98, 1.05][i]!);
      crown.add(what);
      crown.position.x = x;
      const foot = group(mesh(turned([[0, 0], [radius + 0.13, 0], [radius + 0.13, 0.05], [radius + 0.07, 0.07], [radius + 0.07, 0.13], [radius + 0.01, 0.15], [0, 0.15]], 72), PAINT.stoneDark), mesh(box(0.17, 0.24, 0.05, 0.01), PAINT.brass, 0, 0.2, radius + 0.01));
      foot.position.x = x;
      for (const o of [t, crown, foot]) o.userData.pick = i;
      this.pickable.push(t, crown);
      this.crowns.push(crown);
      this.towers.push(t);
      this.scene.add(t, crown, foot);
      x += pad + gap;
    });
    this.scene.add(mesh(octagon(1.4, 0.08), PAINT.walnut, 5.7, 0, 0), mesh(octagon(1.25, 0.08), PAINT.paper, 5.7, 0.08, 0));
    COMPANY_PAINT.forEach((color) => {
      const s = mesh(new THREE.CylinderGeometry(0.92, 0.92, 1, 72).translate(0, 0.5, 0), color, 5.7, 0, 0, 'facade');
      const joint = mesh(turned([[0, -0.03], [0.96, -0.03], [0.98, 0], [0.96, 0.03], [0, 0.03]], 72), PAINT.stone, 5.7, 0, 0);
      this.slices.push(s);
      this.joints.push(joint);
      this.scene.add(s, joint);
    });
    // Four brass rods carry a gauge. Its ring marks 100, where every recipe starts.
    const at = [1, 3, 5, 7].map((i) => { const a = (i * Math.PI) / 4; return [5.7 + Math.sin(a) * 1.13, 0.16, Math.cos(a) * 1.13] as [number, number, number]; });
    this.scene.add(mesh(many(turned([[0, 0], [0.06, 0], [0.06, 0.04], [0.022, 0.08], [0.022, STACK + 0.1], [0.05, STACK + 0.13], [0, STACK + 0.2]], 14), at), PAINT.brass), mesh(octagon(1.16, 0.06, 1.0), PAINT.ink, 5.7, 0.13 + STACK, 0));
    this.scene.add(mesh(many(box(0.1, 0.012, 0.02, 0), Array.from({ length: 21 }, (_, i) => [5.7 + Math.sin(Math.PI / 4) * 1.13 - (i % 5 ? 0.05 : 0.09), 0.16 + (i * STACK) / 20, Math.cos(Math.PI / 4) * 1.13])), PAINT.ink));
    this.board = sign('100', 1.9, 0.9, 'page');
    this.scene.add(this.board.object);
  }

  set({ moves, method, level, names }: IndexState, instant: boolean) {
    if (!this.named) {
      this.named = true;
      // Tilted up like place cards: the camera is low and would squash them flat on the floor.
      names.forEach((n, i) => {
        const card = flat(sign(n, 1.75, 0.5, 'page'), this.where[i]!, 0.26, 2.35);
        card.rotation.x = -0.45;
        this.scene.add(card);
      });
    }
    const w = weights(method);
    moves.forEach((m, i) => {
      this.heights.set(i, companySize(i).height * m, instant);
      this.heights.set(5 + i, w[i]! * m * STACK, instant);
    });
    this.board.write(level);
  }

  step(dt: number) {
    const moving = this.heights.step(dt);
    this.towers.forEach((t, i) => { const h = this.heights.value[i]!; t.scale.y = h; t.position.y = h / 2; this.crowns[i]!.position.y = h; });
    let y = 0.16;
    this.slices.forEach((s, i) => { const h = Math.max(0.001, this.heights.value[5 + i]!); s.scale.y = h; s.position.y = y; y += h; this.joints[i]!.position.y = y - 0.01; });
    this.board.object.position.set(5.7, Math.max(y, 0.2 + STACK) + 0.95, 0.3);
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(1.5, 2.5, 0.3), size: new THREE.Vector3(13.8, 6, 3), direction: new THREE.Vector3(0, 0.38, 1) };
  }
}
