import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { Crowd, light, mesh, octagon, PAINT } from '../parts';
import { basket, bell, book, chair, columns, monitor, pile, scales, ticker, tile, warehouse } from '../props';
import { Springs } from '../springs';

export interface PeopleState { chosen: number }
const COUNT = 13;
const COATS = [PAINT.brick, PAINT.teal, PAINT.plum, PAINT.paper, PAINT.ink, PAINT.pink, PAINT.teal, PAINT.brick, PAINT.paper, PAINT.ink, PAINT.pink, PAINT.plum, PAINT.teal];

/** An empty outline: a share sold by someone who does not own it. */
const missingShare = () => { const g = new THREE.Group(); const m = mesh(octagon(0.6, 0.16, 0.46), PAINT.ink, 0, 0.72, 0); m.rotation.x = Math.PI / 2; g.add(m); return g; };
const tower = () => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const t = tile(i % 2 ? PAINT.pink : PAINT.paper, 1); t.position.y = i * 0.165; g.add(t); } return g; };
const fund = () => { const g = new THREE.Group(); const b = basket(0.5); b.position.y = 0.85; g.add(mesh(octagon(0.55, 0.85), PAINT.paper), b); return g; };

/** Two rows on the steps. Whoever you choose comes down to the front with their object. */
export default class PeopleScene extends SceneModel<PeopleState> {
  private readonly out = new Springs(COUNT, 70, 13);
  private readonly props: THREE.Object3D[];
  private readonly crowd: Crowd;

  constructor() {
    super();
    light(this.scene, 7);
    const scaled = (o: THREE.Object3D, s: number) => { o.scale.setScalar(s); return new THREE.Group().add(o); };
    this.props = [missingShare(), book(), scaled(ticker(), 0.62), columns(), scales(), chair(), scaled(basket(0.72), 0.72), warehouse(), pile(), tower(), fund(), monitor(), scaled(bell(), 0.85)];
    this.props.forEach((p) => { p.position.set(0.85, 0.24, 2.35); this.scene.add(p); });
    // Three straight steps cut from the ring.
    [[0, 0.5], [1, 1.1]].forEach(([i, h]) => this.scene.add(mesh(new THREE.BoxGeometry(8.2, h!, 1.1), i ? PAINT.stepLight : PAINT.step, 0, h! / 2, -0.35 - i! * 1.1)));
    this.scene.add(mesh(octagon(1.75, 0.24), PAINT.stepLight, 0, 0, 2.35));
    this.crowd = new Crowd(this.scene, COUNT);
    // Invisible posts make small figures easy to hit.
    const ghost = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < COUNT; i++) {
      const s = this.seat(i);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.6, 0.7), ghost);
      post.position.set(s.x, s.y + 0.75, s.z);
      post.userData.pick = i;
      this.pickable.push(post);
      this.scene.add(post);
    }
  }

  private seat(i: number) {
    const back = i < 7;
    return back ? { x: -3.6 + i * 1.2, y: 1.1, z: -1.4 } : { x: -3 + (i - 7) * 1.2, y: 0.5, z: -0.3 };
  }

  set({ chosen }: PeopleState, instant: boolean) {
    for (let i = 0; i < COUNT; i++) this.out.set(i, i === chosen ? 1 : 0, instant);
  }

  step(dt: number) {
    const moving = this.out.step(dt);
    for (let i = 0; i < COUNT; i++) {
      const v = this.out.value[i]!, s = this.seat(i);
      this.crowd.put({ x: s.x + (-0.65 - s.x) * v, y: s.y + (0.24 - s.y) * v + Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) * 0.8, z: s.z + (2.5 - s.z) * v, face: 0.25 * v, scale: 1.75 + v * 1.05, pose: 'calm', color: COATS[i]!, skin: '#f0c09c' }, i + 2);
      const p = this.props[i]!;
      p.visible = v > 0.03;
      p.scale.setScalar(Math.max(0.001, v));
    }
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(0, 1.15, 0.8), size: new THREE.Vector3(8.4, 3, 5.4), direction: new THREE.Vector3(0.12, 0.42, 1) };
  }
}
