import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, light, many, mesh, octagon, PAINT, type Person } from '../parts';
import { basket, bell, book, chair, columns, monitor, pile, scales, ticker, tile, warehouse } from '../props';
import { Springs } from '../springs';

export interface PeopleState { chosen: number }
const COUNT = 13;
const SUIT = ['#33413f', '#5a4a3c', '#46536a', '#5b5f52', '#6b4038'];
/** Coat and hat of the time each one lived in. */
const DRESS: Partial<Person>[] = [
  { color: SUIT[0], hat: 'brim' }, { color: SUIT[1], hat: 'brim' }, { color: SUIT[2], hat: 'bowler' }, { color: SUIT[3], hat: 'bowler' }, { color: SUIT[2], hair: 'short' }, { color: SUIT[4], hair: 'long' }, { color: SUIT[0], hair: 'parted' },
  { color: SUIT[1], hair: 'short' }, { color: SUIT[2], hair: 'short' }, { color: SUIT[3], hair: 'short' }, { color: SUIT[4], hair: 'bun' }, { color: SUIT[2], hair: 'long' }, { color: SUIT[0], hair: 'parted' },
];

/** An empty outline: a share sold by someone who does not own it. */
const missingShare = () => { const g = new THREE.Group(); const m = mesh(octagon(0.56, 0.1, 0.47), PAINT.brass, 0, 0.78, 0); m.rotation.x = Math.PI / 2; g.add(m, mesh(box(0.7, 0.08, 0.4), PAINT.walnut, 0, 0.04, 0.05), mesh(box(0.3, 0.16, 0.2), PAINT.walnut, 0, 0.15, 0.05)); return g; };
const tower = () => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const t = tile(i % 2 ? PAINT.copper : PAINT.steel, 1); t.position.y = i * 0.165; g.add(t); } return g; };
const fund = () => { const g = new THREE.Group(); const b = basket(0.5); b.position.y = 0.85; g.add(mesh(octagon(0.62, 0.08), PAINT.stoneDark), mesh(octagon(0.5, 0.7), PAINT.paper, 0, 0.08, 0), mesh(octagon(0.6, 0.07), PAINT.paper, 0, 0.78, 0), mesh(octagon(0.52, 0.02), PAINT.brass, 0, 0.12, 0), b); return g; };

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
    // Two steps of the ring: walnut risers with panels, stone treads, a brass nosing.
    [0.5, 1.1].forEach((h, i) => {
      const z = -0.35 - i * 1.1, front = z + 0.55, low = i ? 0.5 : 0;
      this.scene.add(
        mesh(box(8.2, h, 1.1), PAINT.walnut, 0, h / 2, z), mesh(box(8.3, 0.06, 1.16), PAINT.paper, 0, h - 0.028, z), mesh(box(8.3, 0.014, 0.03, 0), PAINT.brass, 0, h + 0.002, front - 0.02),
        mesh(many(box(1.02, (h - low) * 0.56, 0.03, 0.01), Array.from({ length: 7 }, (_, n) => [-3.48 + n * 1.16, low + (h - low) * 0.45, front + 0.005])), PAINT.oak),
      );
    });
    this.scene.add(mesh(octagon(1.75, 0.18), PAINT.walnut, 0, 0, 2.35), mesh(octagon(1.8, 0.06), PAINT.paper, 0, 0.18, 2.35), mesh(octagon(1.66, 0.01, 1.62), PAINT.brass, 0, 0.235, 2.35));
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
      this.crowd.put({ x: s.x + (-0.65 - s.x) * v, y: s.y + (0.24 - s.y) * v + Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) * 0.8, z: s.z + (2.5 - s.z) * v, face: 0.25 * v, scale: 1.75 + v * 1.05, pose: 'calm', skin: '#e3b593', hairColor: i < 7 ? '#4a3a2e' : '#7a7672', ...DRESS[i] }, i + 2);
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
