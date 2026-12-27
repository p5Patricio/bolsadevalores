import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, light, mesh, noise, octagon, octagonRadius, paint, PAINT, tube, type Person } from '../parts';
import { basket, monitor, rocket, ticker, tile } from '../props';
import { Springs } from '../springs';

export interface HistoryState { event: number }
interface Set3D { object: THREE.Group; people: Person[] }

const ring = (count: number, apothem: number, make: (i: number, a: number) => Partial<Person>, y = 0, from = 0, to = Math.PI * 2): Person[] =>
  Array.from({ length: count }, (_, i) => {
    const a = from + ((i + 0.5) / count) * (to - from), r = octagonRadius(a, apothem);
    return { x: Math.sin(a) * r, y, z: Math.cos(a) * r, face: a + Math.PI, scale: 1.2, pose: 'calm', ...make(i, a) };
  });
const crier = (i: number): Partial<Person> => ({ pose: noise(i + 4) > 0.5 ? 'buy' : 'sell' });

function ship(): Set3D {
  const g = new THREE.Group();
  const side = new THREE.Shape();
  side.moveTo(-1.9, 1.05); side.lineTo(-1.75, 1.6); side.lineTo(-1.1, 1.55); side.lineTo(-0.95, 1.0); side.quadraticCurveTo(0.6, 0.85, 1.75, 1.25);
  side.quadraticCurveTo(1.55, 0.35, 1.0, 0.1); side.lineTo(-1.4, 0.1); side.quadraticCurveTo(-1.75, 0.4, -1.9, 1.05);
  const hull = mesh(new THREE.ExtrudeGeometry(side, { depth: 0.7, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 4 }), PAINT.wood, 0, 0, -0.35);
  const stripe = mesh(box(2.5, 0.12, 1.16), PAINT.ink, -0.2, 0.66, 0);
  g.add(hull, stripe);
  for (const [x, h] of [[-0.95, 2.5], [0, 3.1], [0.95, 2.6]] as const) {
    g.add(mesh(tube(0.035, 0.055, h, 10), PAINT.ink, x, 0.9 + h / 2, 0));
    [0.36, 0.72].forEach((t, i) => {
      const w = (1.35 - i * 0.35) * (h / 3), tall = h * 0.33;
      const bend = w * 0.86;
      const sail = new THREE.CylinderGeometry(bend * 0.94, bend, tall, 14, 1, true, -0.62, 1.24);
      const m = paint(PAINT.paper); m.side = THREE.DoubleSide;
      // Turned on the mast so the wind and the reader both see it.
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.9 + h * t + 0.1, 0);
      pivot.rotation.y = 0.75;
      pivot.add(mesh(sail, m, 0, 0, -bend * 0.72));
      g.add(pivot);
    });
  }
  const pole = mesh(tube(0.03, 0.05, 1.3, 8), PAINT.ink, 2.05, 1.6, 0);
  pole.rotation.z = -1.1;
  const flag = mesh(box(0.5, 0.26, 0.02), PAINT.brick, -0.26, 4.05, 0);
  g.add(pole, flag);
  g.position.set(0.3, 0.05, -0.85);
  const sea = mesh(octagon(2.3, 0.12), PAINT.teal, 0.2, 0, -0.75);
  const out = new THREE.Group();
  out.add(sea, g, mesh(box(0.85, 0.5, 0.45), PAINT.plum, -1.9, 0.25, 1.75), mesh(box(0.42, 0.04, 0.3), PAINT.paper, -1.9, 0.52, 1.75));
  const people: Person[] = [{ x: -2.5, y: 0, z: 1.7, face: Math.PI / 2, scale: 1.4, pose: 'calm', color: PAINT.ink }];
  for (let i = 0; i < 10; i++) people.push({ x: -1.2 + i * 0.42, y: 0, z: 1.8 + Math.sin(i * 0.9) * 0.12, face: -Math.PI / 2, scale: 1.3, pose: 'calm', color: [PAINT.brick, PAINT.paper, PAINT.plum, PAINT.pink][i % 4]! });
  return { object: out, people };
}

function courtyard(): Set3D {
  const g = new THREE.Group();
  g.add(mesh(octagon(2.95, 0.12), PAINT.stepLight));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = octagonRadius(a, 2.65);
    if (Math.cos(a) > 0.6) continue;
    g.add(mesh(tube(0.09, 0.11, 1.35, 14), PAINT.paper, Math.sin(a) * r, 0.75, Math.cos(a) * r));
    const arch = mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 16, Math.PI), PAINT.paper);
    const b = a + Math.PI / 24, rb = octagonRadius(b, 2.65);
    arch.position.set(Math.sin(b) * rb, 1.4, Math.cos(b) * rb);
    arch.rotation.y = b;
    g.add(arch);
  }
  // The front is cut open so the courtyard can be seen.
  const shape = new THREE.Shape();
  const from = -Math.PI * 0.5 + 1.0, to = Math.PI * 1.5 - 1.0;
  const point = (t: number, r: number) => { const a = Math.PI / 2 + t; const R = octagonRadius(a, r); return new THREE.Vector2(Math.sin(a) * R, -Math.cos(a) * R); };
  const outer: THREE.Vector2[] = [], inner: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) { const t = from + ((to - from) * i) / 48; outer.push(point(t, 3)); inner.push(point(t, 2.35)); }
  shape.setFromPoints([...outer, ...inner.reverse()]);
  const roof = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false }).rotateX(-Math.PI / 2), PAINT.brick, 0, 1.75, 0);
  g.add(roof, mesh(box(0.7, 1.5, 0.7), PAINT.paper, 0, 3.05, -2.65), mesh(new THREE.ConeGeometry(0.62, 0.9, 4).rotateY(Math.PI / 4), PAINT.ink, 0, 4.25, -2.65), mesh(tube(0.24, 0.24, 0.06), PAINT.ink, 0, 3.3, -2.28).rotateX(Math.PI / 2));
  const people = Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.4, r = 0.35 + Math.sqrt(i / 34) * 1.8;
    return { x: Math.sin(a) * r, y: 0.12, z: Math.cos(a) * r + 0.2, face: noise(i) * 6.3, scale: 1.15, ...crier(i) } as Person;
  });
  return { object: g, people };
}

function tree(): Set3D {
  const g = new THREE.Group();
  g.add(mesh(tube(0.26, 0.46, 2.1, 12), PAINT.wood, 0, 1.05, 0));
  for (const [x, y, z, r] of [[0, 3.2, 0, 1.15], [-0.95, 2.75, 0.2, 0.85], [0.95, 2.8, 0.1, 0.9], [0.1, 2.65, 0.85, 0.75], [0, 2.8, -0.9, 0.85], [-0.45, 3.85, 0.1, 0.75], [0.55, 3.8, -0.1, 0.7]] as const) g.add(mesh(new THREE.IcosahedronGeometry(r, 3), PAINT.teal, x, y, z));
  g.add(mesh(box(0.9, 0.5, 0.5), PAINT.plum, 0, 0.25, 1.35), mesh(box(0.55, 0.04, 0.36), PAINT.paper, 0, 0.52, 1.35));
  const coats = [PAINT.brick, PAINT.paper, PAINT.ink, PAINT.plum];
  return { object: g, people: [...ring(14, 2.45, (i) => ({ color: coats[i % 4]!, scale: 1.3 })), ...ring(10, 1.75, (i) => ({ color: coats[(i + 2) % 4]!, scale: 1.3 }), 0, 0.5, Math.PI * 2 - 0.5)] };
}

function telegraph(): Set3D {
  const g = ticker();
  g.scale.setScalar(1.45);
  g.position.z = -0.5;
  return { object: new THREE.Group().add(g) as THREE.Group, people: [{ x: 2.45, y: 0, z: 0.4, face: -1.2, scale: 1.5, pose: 'buy' }, { x: -2.5, y: 0, z: -0.3, face: 1.1, scale: 1.5, pose: 'sell' }] };
}

function collapse(): Set3D {
  const g = new THREE.Group();
  const people: Person[] = [];
  const tops = [2.6, 2.35, 1.9, 1.2, 0.55, 0.25, 0.12];
  tops.forEach((h, i) => {
    const s = mesh(box(0.82, h, 2.6), i % 2 ? PAINT.step : PAINT.stepLight, -2.45 + i * 0.82, h / 2, 0);
    s.rotation.z = i > 2 ? -0.05 * i : 0;
    g.add(s);
    for (let n = 0; n < 4; n++) people.push({ x: -2.45 + i * 0.82 + (noise(i * 9 + n) - 0.5) * 0.3, y: h + (i > 2 ? 0.02 : 0), z: -0.9 + n * 0.6, face: Math.PI / 2 + (noise(n + i) - 0.5), scale: 1.15, pose: 'sell' });
  });
  const sheet = paint(PAINT.paper);
  sheet.side = THREE.DoubleSide;
  for (let i = 0; i < 46; i++) {
    const p = mesh(box(0.2, 0.012, 0.28), sheet, (noise(i) - 0.5) * 6, 0.7 + noise(i + 60) * 3.6, (noise(i + 120) - 0.5) * 4);
    p.rotation.set(noise(i + 7) * 3, noise(i + 8) * 3, noise(i + 9) * 3);
    g.add(p);
  }
  return { object: g, people };
}

function terminals(): Set3D {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const m = monitor();
    m.position.set(Math.sin(a) * 2.25, 0, Math.cos(a) * 2.25);
    // They face out of the ring at the back and in at the front, so every screen can be seen.
    m.rotation.y = Math.cos(a) > 0 ? a : a + Math.PI;
    g.add(m);
    const wire = mesh(box(0.07, 0.05, 2), PAINT.ink, Math.sin(a) * 1.1, 0.03, Math.cos(a) * 1.1);
    wire.rotation.y = a;
    g.add(wire);
  }
  g.add(mesh(octagon(0.55, 0.9), PAINT.ink), mesh(octagon(0.42, 0.1), PAINT.teal, 0, 0.9, 0));
  return { object: g, people: [] };
}

function bigBasket(): Set3D {
  const g = new THREE.Group();
  const b = basket(2.1);
  b.position.y = 0.3;
  g.add(mesh(octagon(2.5, 0.3), PAINT.stepLight), b);
  for (let i = 0; i < 5; i++) { const t = tile(PAINT.pink, 0.8); t.position.set(1.9, 0.3 + i * 0.13, 2); g.add(t); }
  return { object: g, people: [...ring(5, 2.75, () => ({ scale: 1.35, pose: 'buy' }), 0, -1.3, -0.2), ...ring(3, 2.75, () => ({ scale: 1.35, pose: 'sell' }), 0, 0.9, 1.6)] };
}

function servers(): Set3D {
  const g = new THREE.Group();
  const dark = PAINT.ink;
  for (let x = 0; x < 6; x++) for (let z = 0; z < 4; z++) {
    const hole = (x === 2 || x === 3) && z > 0;
    const h = hole ? 0.22 : 1.9 + noise(x * 5 + z) * 0.5;
    const cx = -2.25 + x * 0.9, cz = -1.6 + z * 1.05;
    g.add(mesh(box(0.72, h, 0.8), hole ? PAINT.brick : dark, cx, h / 2, cz));
    if (hole) continue;
    for (let n = 0; n < 5; n++) {
      const lamp = new THREE.Mesh(box(0.5, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: PAINT.teal, emissive: PAINT.teal, emissiveIntensity: 0.9 }));
      lamp.position.set(cx, 0.4 + n * 0.32, cz + 0.41);
      g.add(lamp);
    }
  }
  return { object: g, people: [] };
}

function night(): Set3D {
  const g = new THREE.Group();
  const r = rocket();
  r.position.set(-1.75, 0.1, -0.7);
  g.add(r, mesh(octagon(0.95, 0.12), PAINT.ink, -1.75, 0, -0.7));
  for (let i = 0; i < 3; i++) g.add(mesh(octagon(0.95 + i * 0.36, 0.18 + i * 0.26, 0.59 + i * 0.36), i % 2 ? PAINT.stepLight : PAINT.step, 1.05, 0, 0.7));
  const lampPaint = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffe08a', emissiveIntensity: 1.2 });
  for (const s of [-1, 1]) {
    const x = 1.05 + s * 1.55;
    g.add(mesh(tube(0.04, 0.06, 2.6, 10), PAINT.ink, x, 1.3, -0.7), mesh(new THREE.SphereGeometry(0.2, 20, 14), lampPaint, x, 2.7, -0.7));
  }
  const moon = mesh(new THREE.SphereGeometry(0.6, 32, 20), paint(PAINT.paper, 0.9), 1.05, 3.9, -1.7);
  g.add(moon);
  return { object: g, people: Array.from({ length: 26 }, (_, i) => { const k = i % 3, a = 0.3 + (i / 26) * Math.PI * 2, rr = octagonRadius(a, 0.77 + k * 0.36); return { x: 1.05 + Math.sin(a) * rr, y: 0.18 + k * 0.26, z: 0.7 + Math.cos(a) * rr, face: a + Math.PI, scale: 0.9, ...crier(i) } as Person; }) };
}

/** One stage. The set changes, the eight-sided floor stays. */
export default class HistoryScene extends SceneModel<HistoryState> {
  private readonly makers = [ship, courtyard, tree, telegraph, collapse, terminals, bigBasket, servers, night];
  private readonly sets: (Set3D | undefined)[] = [];
  private readonly size = new Springs(9, 110, 15);
  private readonly root = new THREE.Group();
  private readonly crowd: Crowd;

  constructor() {
    super();
    light(this.scene, 7, -0.35);
    this.scene.add(mesh(octagon(3.7, 0.35), PAINT.step, 0, -0.35, 0), this.root);
    this.crowd = new Crowd(this.scene, 140);
  }

  set({ event }: HistoryState, instant: boolean) {
    if (!this.sets[event]) {
      this.sets[event] = this.makers[event]!();
      this.root.add(this.sets[event]!.object);
    }
    for (let i = 0; i < 9; i++) this.size.set(i, i === event ? 1 : 0, instant, i === event ? 0.16 : 0);
  }

  step(dt: number) {
    const moving = this.size.step(dt);
    this.sets.forEach((s, i) => {
      if (!s) return;
      const v = this.size.value[i]!;
      s.object.visible = v > 0.02;
      s.object.scale.set(0.6 + v * 0.4, Math.max(0.001, v), 0.6 + v * 0.4);
      if (v > 0.05) s.people.forEach((p, n) => this.crowd.put({ ...p, x: p.x * (0.6 + v * 0.4), z: p.z * (0.6 + v * 0.4), y: p.y * v, scale: p.scale * v }, n + i * 7));
    });
    this.crowd.done();
    return moving;
  }

  frame(): Frame {
    return { center: new THREE.Vector3(0, 1.75, 0), size: new THREE.Vector3(7.4, 4.7, 6), direction: new THREE.Vector3(0.28, 0.6, 1) };
  }
}
