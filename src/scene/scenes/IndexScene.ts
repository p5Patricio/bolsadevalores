import * as THREE from 'three';
import { weights, type Method } from '@/domain/index-math';
import { SceneModel, type Frame } from '../engine';
import { COMPANY_PAINT, flat, light, mesh, octagon, PAINT, sign, tube, type Sign } from '../parts';
import { companySize } from '../props';
import { Springs } from '../springs';

export interface IndexState { moves: number[]; method: Method; level: string; names: string[] }
const STACK = 4.2;

/** Five companies, and a column made of them. How thick each slice is depends on the recipe. */
export default class IndexScene extends SceneModel<IndexState> {
  private readonly towers: THREE.Mesh[] = [];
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
      const t = mesh(tube(radius, radius, 1), color, x, 0.5, 0);
      t.userData.pick = i;
      this.pickable.push(t);
      this.towers.push(t);
      this.scene.add(t);
      x += pad + gap;
    });
    this.scene.add(mesh(octagon(1.25, 0.16), PAINT.ink, 5.7, 0, 0));
    COMPANY_PAINT.forEach((color) => {
      const s = mesh(octagon(0.95, 1), color, 5.7, 0, 0);
      this.slices.push(s);
      this.scene.add(s);
    });
    // The line marks 100, where every recipe starts.
    this.scene.add(mesh(octagon(1.12, 0.05, 0.97), PAINT.ink, 5.7, 0.16 + STACK, 0));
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
    this.towers.forEach((t, i) => { const h = this.heights.value[i]!; t.scale.y = h; t.position.y = h / 2; });
    let y = 0.16;
    this.slices.forEach((s, i) => { const h = Math.max(0.001, this.heights.value[5 + i]!); s.scale.y = h; s.position.y = y; y += h; });
    this.board.object.position.set(5.7, Math.max(y, 0.2 + STACK) + 0.95, 0.3);
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(1.5, 2.5, 0.3), size: new THREE.Vector3(13.8, 6, 3), direction: new THREE.Vector3(0, 0.38, 1) };
  }
}
