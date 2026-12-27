import * as THREE from 'three';
import { COMPANIES } from '@/domain/index-math';
import { box, COMPANY_PAINT, mesh, octagon, paint, PAINT, tube } from './parts';

const group = (...parts: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...parts); return g; };

/** The five made-up companies. Wide means many shares, tall means expensive shares. */
export const companySize = (i: number) => ({ radius: 0.13 * Math.sqrt(COMPANIES[i]!.shares), height: 0.0115 * COMPANIES[i]!.price });

export function basket(scale = 1) {
  const g = group(mesh(octagon(1, 0.12), PAINT.ink), mesh(octagon(1, 0.3, 0.92), PAINT.ink));
  const spots: [number, number, number][] = [[-0.38, 0.3, 0.36], [0.05, -0.62, 0.17], [0.42, -0.32, 0.25], [0.45, 0.4, 0.22], [0.1, 0.05, 0.15]];
  const heights = [0.3, 0.85, 0.45, 0.6, 0.25];
  spots.forEach(([x, z, r], i) => g.add(mesh(tube(r, r, heights[i]!), COMPANY_PAINT[i]!, x, 0.12 + heights[i]! / 2, z)));
  g.scale.setScalar(scale);
  return g;
}

export function tile(color: string = PAINT.sell, size = 0.5) {
  return group(mesh(octagon(size / 2, size * 0.16), color));
}

export function ticker() {
  const brass = paint('#d99a2b', 0.3, 0.75);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, roughness: 0.05 });
  const dome = mesh(new THREE.SphereGeometry(0.95, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 1.55, 0);
  const wall = mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.05, 40, 1, true), glass, 0, 1.03, 0);
  dome.castShadow = wall.castShadow = false;
  const wheel = mesh(tube(0.42, 0.42, 0.16), brass, 0.1, 1.35, 0);
  wheel.rotation.x = Math.PI / 2;
  const reel = mesh(tube(0.3, 0.3, 0.2), PAINT.paper, -0.45, 1.0, 0.1);
  reel.rotation.x = Math.PI / 2;
  // The strip leaves the machine and curls on the floor.
  const path = new THREE.CatmullRomCurve3([[0.4, 1.1, 0.3], [1.05, 1.0, 0.5], [1.45, 0.35, 0.75], [1.2, 0.06, 1.35], [0.4, 0.05, 1.75], [-0.5, 0.08, 1.55], [-0.7, 0.3, 1.95], [-1.4, 0.05, 1.9], [-2.2, 0.06, 1.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const n = 120, half = 0.11, points: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = path.getPoint(i / n);
    points.push(p.x, p.y + half, p.z, p.x, p.y - half + 0.06, p.z + 0.05);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  strip.setIndex(index);
  strip.computeVertexNormals();
  const tapePaint = paint(PAINT.paper);
  tapePaint.side = THREE.DoubleSide;
  return group(
    mesh(tube(1.05, 1.2, 0.5), PAINT.ink, 0, 0.25, 0), mesh(tube(0.98, 0.98, 0.08), brass, 0, 0.54, 0),
    mesh(tube(0.07, 0.07, 1), brass, 0.1, 1, -0.16), mesh(box(0.7, 0.35, 0.5), brass, 0, 0.76, 0), wheel, reel, dome, wall, mesh(strip, tapePaint),
  );
}

export function monitor(glow: string = PAINT.teal) {
  const screen = new THREE.Mesh(box(0.62, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: '#10272b', emissive: glow, emissiveIntensity: 0.75 }));
  screen.position.set(0, 0.95, 0.265);
  const bars = [0.1, 0.18, 0.13, 0.26].map((h, i) => mesh(box(0.08, h, 0.02), PAINT.paper, -0.2 + i * 0.13, 0.79 + h / 2, 0.28));
  return group(mesh(box(0.8, 0.6, 0.5), PAINT.paper, 0, 0.94, 0), screen, ...bars, mesh(box(0.9, 0.62, 0.7), PAINT.plum, 0, 0.31, 0), mesh(box(0.7, 0.06, 0.26), PAINT.ink, 0, 0.65, 0.42));
}

export function bell() {
  const profile = [[0.02, 0.95], [0.2, 0.92], [0.3, 0.75], [0.36, 0.42], [0.5, 0.16], [0.6, 0.06], [0.58, 0], [0.45, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));
  const brass = paint('#d99a2b', 0.28, 0.8);
  brass.side = THREE.DoubleSide;
  return group(
    mesh(new THREE.LatheGeometry(profile, 40), brass, 0, 0.55, 0), mesh(new THREE.SphereGeometry(0.12, 16, 12), PAINT.ink, 0, 0.55, 0),
    mesh(box(0.12, 1.75, 0.12), PAINT.ink, -0.75, 0.87, 0), mesh(box(0.12, 1.75, 0.12), PAINT.ink, 0.75, 0.87, 0), mesh(box(1.62, 0.12, 0.12), PAINT.ink, 0, 1.7, 0), mesh(box(0.06, 0.2, 0.06), PAINT.ink, 0, 1.58, 0),
  );
}

export function book(cover: string = PAINT.brick) {
  const g = group(mesh(box(0.8, 0.06, 1.1), cover, 0, 0.03, 0), mesh(box(0.74, 0.2, 1.04), PAINT.paper, 0.01, 0.16, 0), mesh(box(0.8, 0.06, 1.1), cover, 0, 0.29, 0), mesh(box(0.06, 0.32, 1.1), cover, -0.38, 0.16, 0));
  g.rotation.set(1.15, 0.35, 0);
  g.position.y = 0.52;
  return group(g);
}

export function columns() {
  return group(...[0.35, 0.62, 0.5, 0.95, 1.25].map((h, i) => mesh(box(0.26, h, 0.26), i === 4 ? PAINT.brick : PAINT.paper, -0.64 + i * 0.32, h / 2, 0)));
}

export function scales() {
  const pan = (x: number, y: number, color: string, h: number) => group(mesh(tube(0.3, 0.22, 0.07), PAINT.ink, x, y, 0), mesh(tube(0.17, 0.17, h), color, x, y + 0.035 + h / 2, 0), mesh(tube(0.012, 0.012, 1.25 - y), PAINT.ink, x, y + (1.25 - y) / 2, 0));
  return group(mesh(tube(0.35, 0.42, 0.1), PAINT.ink, 0, 0.05, 0), mesh(tube(0.05, 0.05, 1.3), PAINT.ink, 0, 0.7, 0), mesh(box(1.3, 0.06, 0.08), PAINT.ink, 0, 1.28, 0), pan(-0.6, 0.45, PAINT.paper, 0.2), pan(0.6, 0.45, PAINT.teal, 0.55));
}

export function chair() {
  const g = group(mesh(box(0.66, 0.12, 0.6), PAINT.brick, 0, 0.58, 0), mesh(box(0.66, 0.85, 0.1), PAINT.brick, 0, 1.02, -0.26));
  for (const x of [-0.27, 0.27]) for (const z of [-0.24, 0.24]) g.add(mesh(box(0.08, 0.54, 0.08), PAINT.ink, x, 0.27, z));
  return g;
}

/** A warehouse with its receipt pinned in front. */
export function warehouse() {
  const roof = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 3), PAINT.brick, 0, 0.82, 0);
  roof.rotation.set(Math.PI / 2, Math.PI, 0);
  roof.scale.set(1, 1, 0.55);
  return group(mesh(box(1.05, 0.7, 1), PAINT.paper, 0, 0.35, 0), roof, mesh(box(0.42, 0.5, 0.04), PAINT.ink, 0, 0.25, 0.51), mesh(box(0.5, 0.66, 0.03), PAINT.white, 0.75, 0.33, 0.6), ...[0.5, 0.4, 0.3, 0.2].map((y) => mesh(box(0.34, 0.035, 0.035), PAINT.plum, 0.75, y, 0.605)));
}

/** Businesses piled up over a lifetime. */
export function pile() {
  return group(...COMPANY_PAINT.map((c, i) => mesh(tube(0.62 - i * 0.09, 0.62 - i * 0.09, 0.27), c, 0, 0.135 + i * 0.27, 0)));
}

export function rocket() {
  const skin = paint(PAINT.paper, 0.3, 0.35);
  const nose = [[0, 1.1], [0.14, 0.95], [0.32, 0.6], [0.42, 0.2], [0.45, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const g = group(mesh(tube(0.45, 0.45, 3.1), skin, 0, 2.05, 0), mesh(new THREE.LatheGeometry(nose, 36), skin, 0, 3.6, 0), mesh(tube(0.462, 0.462, 0.16), PAINT.ink, 0, 2.1, 0), mesh(tube(0.3, 0.42, 0.3), PAINT.ink, 0, 0.38, 0));
  for (let i = 0; i < 4; i++) {
    const fin = mesh(box(0.06, 0.75, 0.5), PAINT.brick, 0, 0.75, 0);
    fin.position.set(Math.sin((i * Math.PI) / 2) * 0.62, 0.72, Math.cos((i * Math.PI) / 2) * 0.62);
    fin.rotation.y = (i * Math.PI) / 2;
    g.add(fin);
  }
  return g;
}
