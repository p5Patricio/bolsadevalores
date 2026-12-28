import * as THREE from 'three';
import { SceneModel, type Frame } from '../engine';
import { box, Crowd, drawn, FONT, group, join, light, many, mesh, noise, octagon, octagonRadius, paint, PAINT, rail, rod, tiers, tube, turned, type Hat, type Person } from '../parts';
import { basket, monitor, pillars, rocket, ticker, tile } from '../props';
import { Springs } from '../springs';

export interface HistoryState { event: number }
interface Set3D { object: THREE.Group; people: Person[] }
type P3 = [number, number, number];

const ring = (count: number, apothem: number, make: (i: number, a: number) => Partial<Person>, y = 0, from = 0, to = Math.PI * 2): Person[] =>
  Array.from({ length: count }, (_, i) => {
    const a = from + ((i + 0.5) / count) * (to - from), r = octagonRadius(a, apothem);
    return { x: Math.sin(a) * r, y, z: Math.cos(a) * r, face: a + Math.PI, scale: 1.2, pose: 'calm', ...make(i, a) };
  });
const crier = (i: number): Partial<Person> => ({ pose: noise(i + 4) > 0.5 ? 'buy' : 'sell' });
const line = (points: P3[], radius: number, segments = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 6);
const WOOL = ['#3d4a4f', '#6a4a35', '#5b5f52', '#74463c', '#46536a'];
const period = (hat: Hat) => (i: number): Partial<Person> => ({ color: WOOL[i % WOOL.length]!, hat, scale: 1.25 });

/** Water with a slow swell, cut to the eight sides of the stage. */
function sea(apothem: number) {
  const g = new THREE.RingGeometry(0.001, 1, 96, 26).rotateX(-Math.PI / 2), at = g.attributes.position!;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z), R = octagonRadius(a, apothem) * r;
    const px = Math.sin(a) * R, pz = Math.cos(a) * R;
    at.setXYZ(i, px, 0.13 + (Math.sin(px * 4.1 + pz * 1.7) * 0.03 + Math.sin(px * 2.3 - pz * 5.2 + 1) * 0.022 + Math.sin(pz * 9 + px * 6) * 0.008), pz);
  }
  g.computeVertexNormals();
  return group(mesh(octagon(apothem, 0.05), '#1d4a52', 0, 0, 0, 'plain'), mesh(g, paint('#2c6b74', 'plain', { roughness: 0.16, metalness: 0.15 })));
}

/** An East Indiaman: planked hull, stern castle, gun ports, square sails and rigging. */
function ship(): Set3D {
  const g = new THREE.Group();
  const LONG = 40, ROUND = 14, points: number[] = [], index: number[] = [];
  const keel = (t: number) => 0.1 + 0.28 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2) + 0.1 * Math.pow(Math.max(0, (0.12 - t) / 0.12), 2);
  const deck = (t: number) => 0.98 + 0.62 * Math.pow(Math.max(0, (0.34 - t) / 0.34), 1.3) + 0.3 * Math.pow(Math.max(0, (t - 0.68) / 0.32), 1.5);
  const beam = (t: number) => 0.46 * Math.pow(Math.min(1, (1.0 - t) / 0.42), 0.55) * (0.72 + 0.28 * Math.min(1, t / 0.2));
  const X = (t: number) => -1.85 + t * 3.75;
  const side = (t: number, k: number, s: number): P3 => { const w = beam(t) * Math.pow(Math.sin(Math.min(1, k * 1.45) * Math.PI / 2), 0.7) * (k > 0.69 ? 1 - (k - 0.69) * 0.5 : 1); return [X(t), keel(t) + (deck(t) - keel(t)) * k, s * w]; };
  for (let i = 0; i <= LONG; i++) for (let j = -ROUND; j <= ROUND; j++) points.push(...side(i / LONG, Math.abs(j) / ROUND, Math.sign(j) || 1));
  const row = ROUND * 2 + 1;
  for (let i = 0; i < LONG; i++) for (let j = 0; j < row - 1; j++) { const a = i * row + j; index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); hull.setIndex(index); hull.computeVertexNormals();
  g.add(mesh(hull, paint('#7d5334', 'planks', { side: THREE.DoubleSide })));
  // Rails, wales and the painted band with its gun ports.
  for (const s of [-1, 1]) {
    for (const [k, r, c] of [[1, 0.026, PAINT.walnut], [0.82, 0.016, PAINT.brass], [0.62, 0.02, PAINT.ink], [0.5, 0.018, PAINT.ink]] as const) g.add(mesh(line(Array.from({ length: 24 }, (_, i) => side(0.01 + (i / 23) * 0.97, k, s * 1.015)), r, 60), c));
    g.add(mesh(many(box(0.12, 0.1, 0.05, 0.01), Array.from({ length: 8 }, (_, i) => { const p = side(0.2 + i * 0.082, 0.72, s); return [p[0], p[1], p[2] + s * 0.005]; })), PAINT.brick), mesh(many(tube(0.022, 0.026, 0.12, 10).rotateX(Math.PI / 2), Array.from({ length: 8 }, (_, i) => { const p = side(0.2 + i * 0.082, 0.72, s); return [p[0], p[1], p[2] + s * 0.06]; })), PAINT.ink));
  }
  const planking = (a: number, b: number, lift: number) => { const edge = Array.from({ length: 15 }, (_, i) => { const t = a + ((b - a) * i) / 14; return new THREE.Vector2(X(t), beam(t) * 0.84); }); return new THREE.ExtrudeGeometry(new THREE.Shape([...edge, ...edge.map((p) => new THREE.Vector2(p.x, -p.y)).reverse()]), { depth: 0.03, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, lift, 0); };
  g.add(mesh(planking(0.02, 0.96, 0.92), PAINT.oak), mesh(planking(0.01, 0.24, 1.2), PAINT.oak), mesh(planking(0.01, 0.1, 1.46), PAINT.oak));
  // Transom: windows, a carved arch and the lantern.
  const stern = new THREE.Shape([[-0.3, 0.55], [0.3, 0.55], [0.33, 1.1], [0.24, 1.6], [0, 1.74], [-0.24, 1.6], [-0.33, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.add(mesh(new THREE.ExtrudeGeometry(stern, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateY(-Math.PI / 2), PAINT.walnut, -1.83, 0, 0));
  g.add(mesh(many(box(0.03, 0.15, 0.085, 0.01), [-0.18, -0.06, 0.06, 0.18].flatMap((z) => [[-1.9, 1.08, z], [-1.9, 1.32, z * 0.9]] as [number, number, number][])), '#f0c878'), mesh(many(box(0.05, 0.025, 0.6, 0.01), [[-1.9, 0.97, 0], [-1.9, 1.2, 0], [-1.9, 1.45, 0]]), PAINT.brass));
  g.add(mesh(turned([[0, 0], [0.03, 0], [0.05, 0.05], [0.06, 0.15], [0.03, 0.2], [0, 0.24]], 12), PAINT.brass, -1.86, 1.76, 0));
  const canvas = paint('#e7dfca', 'cloth', { side: THREE.DoubleSide });
  const masts: [number, number][] = [[-1.05, 2.5], [-0.1, 3.15], [0.95, 2.7]];
  const ropes: THREE.BufferGeometry[] = [];
  const yaw = -0.95;
  masts.forEach(([x, h], m) => {
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.05, h, 12), PAINT.walnut, x, 0.85 + h / 2, 0), mesh(tube(0.11, 0.08, 0.06, 18), PAINT.walnut, x, 0.85 + h * 0.64, 0));
    const rig = new THREE.Group(); rig.position.set(x, 0.85, 0); rig.rotation.y = yaw; g.add(rig);
    [[0.6, 0.33, 0.66], [0.9, 0.24, 0.46]].forEach(([top, tall, wide]) => {
      const W = wide! * (h / 2.9), H = tall! * h, y = top! * h;
      const sail = new THREE.PlaneGeometry(1, 1, 16, 12), at = sail.attributes.position!;
      for (let i = 0; i < at.count; i++) {
        const u = at.getX(i) * 2, t = at.getY(i) + 0.5, belly = (1 - u * u) * Math.sin(Math.PI * (0.12 + (1 - t) * 0.78));
        at.setXYZ(i, 0.03 + belly * 0.26 * W + 0.02, y - H * (1 - t) + (1 - t) * (1 - u * u) * 0.07, u * W * (1.06 - 0.16 * t));
      }
      sail.computeVertexNormals();
      rig.add(mesh(sail, canvas), mesh(new THREE.CylinderGeometry(0.02, 0.02, W * 2.15, 8).rotateX(Math.PI / 2), PAINT.walnut, 0.03, y + 0.01, 0));
      // Reef bands follow the belly of the sail.
      for (const f of [0.3, 0.68]) rig.add(mesh(line(Array.from({ length: 9 }, (_, i) => { const u = -0.98 + (i / 8) * 1.96, belly = (1 - u * u) * Math.sin(Math.PI * (0.12 + f * 0.78)); return [0.055 + belly * 0.26 * W, y - H * f + f * (1 - u * u) * 0.07, u * W * (1.06 - 0.16 * (1 - f))] as P3; }), 0.005), '#b7a988', 0, 0, 0, 'cloth'));
    });
    for (const s of [-1, 1]) {
      const foot = (i: number) => ({ x: x - 0.2 + i * 0.1, y: 1.0, z: s * 0.42 }), head = { x, y: 0.85 + h * 0.62, z: s * 0.04 };
      for (let i = 0; i < 5; i++) ropes.push(rod(foot(i), head, 0.0055, 4));
      for (let k = 1; k < 9; k++) { const f = k / 11, p = (i: number) => new THREE.Vector3().copy(foot(i)).lerp(new THREE.Vector3().copy(head), f); ropes.push(rod(p(0), p(4), 0.0035, 4)); }
    }
    ropes.push(rod({ x, y: 0.85 + h * 0.95, z: 0 }, m < 2 ? { x: masts[m + 1]![0], y: 1.0, z: 0 } : { x: 2.75, y: 1.72, z: 0 }, 0.006, 4));
    const pennant = drawn(0.52, 0.24, (pen, w, hh) => { ['#a8432f', '#f1ece0', '#2d4a6e'].forEach((c, i) => { pen.fillStyle = c; pen.fillRect(0, (i * hh) / 3, w, hh / 3 + 1); }); });
    const cloth = pennant.geometry = new THREE.PlaneGeometry(0.5, 0.24, 14, 1), at = cloth.attributes.position!;
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin((at.getX(i) + 0.25) * 13) * 0.035);
    cloth.computeVertexNormals(); (pennant.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; pennant.castShadow = true;
    pennant.position.set(x + 0.27, 0.8 + h * 0.98, 0); g.add(pennant);
  });
  g.add(mesh(join(ropes), '#4a3b2c', 0, 0, 0, 'cloth'), mesh(rod({ x: 1.6, y: 1.14, z: 0 }, { x: 2.75, y: 1.74, z: 0 }, 0.03, 10), PAINT.walnut));
  g.position.set(0.05, 0.02, -0.95);
  // The quay: a clerk's table with the subscription book, crates and barrels.
  const barrel = turned([[0, 0], [0.13, 0], [0.165, 0.12], [0.17, 0.19], [0.165, 0.26], [0.13, 0.38], [0.11, 0.38], [0.11, 0.36], [0, 0.36]], 20);
  const casks: [number, number, number][] = [[2.35, 0.1, 1.5], [2.72, 0.1, 1.3], [2.55, 0.1, 1.85]];
  const ledger = drawn(0.46, 0.3, (pen, w, h) => { pen.fillStyle = '#f2ead4'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#6b5a44'; pen.fillRect(w * 0.495, 0, w * 0.01, h); for (let i = 0; i < 9; i++) for (const x of [0.07, 0.56]) pen.fillRect(w * x, h * (0.13 + i * 0.085), w * (0.24 + noise(i + x * 9) * 0.13), h * 0.016); });
  ledger.rotation.x = -Math.PI / 2; ledger.position.set(-2.0, 0.695, 1.72);
  const quay = new THREE.ExtrudeGeometry(new THREE.Shape([[-3.55, 1.1], [3.55, 1.1], [3.55, 1.47], [1.47, 3.55], [-1.47, 3.55], [-3.55, 1.47]].map(([x, z]) => new THREE.Vector2(x, -z!))), { depth: 0.2, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  const onQuay = new THREE.Group(); onQuay.position.y = 0.09;
  onQuay.add(
    mesh(quay, PAINT.stone, 0, -0.09, 0), mesh(many(box(0.95, 0.07, 0.16, 0.02), Array.from({ length: 7 }, (_, i) => [-2.95 + i * 0.98, 0.13, 1.2])), PAINT.stoneDark),
    mesh(many(turned([[0, 0], [0.07, 0], [0.05, 0.1], [0.05, 0.16], [0.085, 0.2], [0.07, 0.25], [0, 0.26]], 14), [[-1.0, 0.13, 1.25], [1.6, 0.13, 1.25]]), PAINT.ink),
    mesh(box(0.9, 0.05, 0.5), PAINT.walnut, -2.0, 0.66, 1.7), mesh(many(turned([[0, 0], [0.03, 0], [0.024, 0.2], [0.04, 0.4], [0.03, 0.52], [0, 0.52]], 12), [[-2.37, 0.13, 1.52], [-1.63, 0.13, 1.52], [-2.37, 0.13, 1.88], [-1.63, 0.13, 1.88]]), PAINT.walnut), ledger, mesh(turned([[0, 0], [0.035, 0], [0.03, 0.05], [0, 0.05]], 12), PAINT.ink, -1.68, 0.685, 1.6),
    mesh(many(barrel, casks), PAINT.oak), mesh(many(new THREE.TorusGeometry(0.163, 0.01, 5, 22).rotateX(Math.PI / 2), casks.flatMap(([x, y, z]) => [[x, y + 0.09, z], [x, y + 0.29, z]] as [number, number, number][])), PAINT.ink));
  const out = group(sea(3.5), g, onQuay);
  const people: Person[] = [{ x: -2.55, y: 0.22, z: 1.75, face: Math.PI / 2, scale: 1.3, pose: 'calm', color: '#26323a', hat: 'brim' }];
  for (let i = 0; i < 9; i++) people.push({ x: -1.25 + i * 0.4, y: 0.22, z: 1.95 + Math.sin(i * 0.9) * 0.14, face: -Math.PI / 2, pose: 'calm', ...period('brim')(i), scale: 1.25 } as Person);
  return { object: out, people };
}

/** Hendrick de Keyser's exchange: an arcaded courtyard, a tiled roof and a clock tower. */
function courtyard(): Set3D {
  const g = group(mesh(octagon(3.05, 0.12), PAINT.stone));
  const paving: [number, number, number][] = [];
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if ((x + z) % 2 === 0 && Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * 0.72) < 8.2) paving.push([x * 0.235, 0.123, z * 0.235]);
  g.add(mesh(many(new THREE.BoxGeometry(0.225, 0.012, 0.225), paving), PAINT.stoneDark));
  const spots: [number, number, number, number][] = [], arches: [number, number, number, number][] = [], windows: [number, number, number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = octagonRadius(a, 2.35), b = a + Math.PI / 24, rb = octagonRadius(b, 2.35);
    if (Math.cos(a) <= 0.55) spots.push([Math.sin(a) * r, 0.12, Math.cos(a) * r, a]);
    if (Math.cos(a) > 0.55 || Math.cos(a + Math.PI / 12) > 0.55) continue;
    const face = Math.round(b / (Math.PI / 4)) * (Math.PI / 4);
    arches.push([Math.sin(b) * rb, 1.2, Math.cos(b) * rb, face]); windows.push([Math.sin(b) * (rb - 0.05), 1.78, Math.cos(b) * (rb - 0.05), face]);
  }
  const span = new THREE.Shape([[-0.33, 0], [-0.33, 0.42], [0.33, 0.42], [0.33, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  span.lineTo(0.24, 0); span.absarc(0, 0, 0.24, 0, Math.PI, false); span.lineTo(-0.33, 0);
  g.add(pillars(0.075, 1.12, spots), mesh(many(new THREE.ExtrudeGeometry(span, { depth: 0.14, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.07), arches), PAINT.paper),
    mesh(many(box(0.3, 0.32, 0.05, 0.01), windows), PAINT.paper), mesh(many(box(0.2, 0.24, 0.07, 0.006), windows), PAINT.glass));
  // The front is cut open so the courtyard can be seen.
  const from = Math.PI * 0.32, to = Math.PI * 1.68;
  const band = (inner: number, outer: number, h: number) => { const side = (r: number) => Array.from({ length: 65 }, (_, i) => { const a = from + ((to - from) * i) / 64, R = octagonRadius(a, r); return new THREE.Vector2(Math.sin(a) * R, -Math.cos(a) * R); }); return new THREE.ExtrudeGeometry(new THREE.Shape([...side(outer), ...side(inner).reverse()]), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2); };
  g.add(mesh(band(2.3, 2.95, 0.05), PAINT.paper, 0, 1.6, 0), mesh(band(2.36, 2.92, 0.36), PAINT.brick, 0, 1.64, 0, 'planks'), mesh(band(2.28, 2.99, 0.06), PAINT.paper, 0, 1.98, 0));
  g.add(mesh(band(2.86, 2.94, 1.5), PAINT.brick, 0, 0.12, 0, 'planks'));
  // A pitched roof, course by course.
  for (let i = 0; i < 6; i++) g.add(mesh(band(2.3 + i * 0.055, 2.97 - i * 0.055, 0.07), i % 2 ? '#3f4a4c' : '#4a5759', 0, 2.04 + i * 0.065, 0, 'plain'));
  const clock = drawn(0.44, 0.44, (pen, w) => { pen.fillStyle = '#20302f'; pen.beginPath(); pen.arc(w / 2, w / 2, w / 2, 0, 7); pen.fill(); pen.strokeStyle = pen.fillStyle = '#e2c37d'; pen.lineWidth = w * 0.025; pen.beginPath(); pen.arc(w / 2, w / 2, w * 0.45, 0, 7); pen.stroke(); pen.translate(w / 2, w / 2); for (let i = 0; i < 12; i++) { pen.fillRect(-w * 0.012, -w * 0.41, w * 0.024, w * 0.09); pen.rotate(Math.PI / 6); } pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(0, 0); pen.lineTo(0, -w * 0.28); pen.moveTo(0, 0); pen.lineTo(w * 0.18, w * 0.05); pen.stroke(); });
  (clock.material as THREE.MeshStandardMaterial).transparent = true; clock.position.set(0, 3.0, -2.29);
  const louvre: [number, number, number][] = Array.from({ length: 5 }, (_, i) => [0, 3.52 + i * 0.07, -2.33]);
  g.add(mesh(new THREE.BoxGeometry(0.66, 1.75, 0.66), PAINT.brick, 0, 2.45, -2.64, 'planks'), mesh(many(box(0.1, 1.75, 0.1, 0.012), [[-0.3, 2.45, -2.33], [0.3, 2.45, -2.33], [-0.3, 2.45, -2.95], [0.3, 2.45, -2.95]]), PAINT.paper), mesh(box(0.82, 0.09, 0.82), PAINT.paper, 0, 3.36, -2.64), clock,
    mesh(box(0.52, 0.46, 0.52), PAINT.paper, 0, 3.63, -2.64), mesh(many(box(0.3, 0.03, 0.06, 0.006), louvre), PAINT.ink), mesh(box(0.66, 0.07, 0.66), PAINT.paper, 0, 3.89, -2.64),
    mesh(turned([[0, 0], [0.32, 0], [0.34, 0.08], [0.2, 0.26], [0.1, 0.34], [0.12, 0.42], [0.05, 0.56], [0.015, 0.62], [0.012, 0.86], [0, 0.87]], 8), '#5d7f76', 0, 3.92, -2.64, 'metal'));
  const people = Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.4, r = 0.35 + Math.sqrt(i / 34) * 1.65;
    return { x: Math.sin(a) * r, y: 0.13, z: Math.cos(a) * r + 0.2, face: noise(i) * 6.3, ...period('brim')(i), ...crier(i), scale: 1.05 } as Person;
  });
  return { object: g, people };
}

/** The buttonwood: a grown trunk, real branches and some thousands of leaves. */
function tree(): Set3D {
  const g = new THREE.Group();
  const limbs: THREE.BufferGeometry[] = [], tips: THREE.Vector3[] = [];
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, depth: number, seed: number) => {
    const to = from.clone().addScaledVector(dir, length);
    const bend = new THREE.Vector3(noise(seed) - 0.5, 0.1, noise(seed + 1) - 0.5).multiplyScalar(length * 0.32);
    const path = new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).add(bend), to);
    const tubeGeometry = new THREE.TubeGeometry(path, 7, radius, depth > 2 ? 12 : 6), at = tubeGeometry.attributes.position!, sides = (depth > 2 ? 12 : 6) + 1;
    for (let i = 0; i <= 7; i++) { const c = path.getPoint(i / 7), k = 1 - 0.38 * (i / 7); for (let j = 0; j < sides; j++) { const n = i * sides + j, bark = k * (1 + (depth > 2 ? 0.1 * Math.sin(j * 3.1 + i) : 0)); at.setXYZ(n, c.x + (at.getX(n) - c.x) * bark, c.y + (at.getY(n) - c.y) * bark, c.z + (at.getZ(n) - c.z) * bark); } }
    limbs.push(tubeGeometry);
    if (depth <= 1) { tips.push(to); if (depth === 0) return; }
    const count = depth > 3 ? 5 : 3;
    for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2 + noise(seed + i * 3) * 1.4, out = 0.75 + noise(seed + i) * 0.4; grow(to, new THREE.Vector3(Math.sin(a) * out + dir.x * 0.4, 0.55 + noise(seed + i * 7) * 0.4, Math.cos(a) * out + dir.z * 0.4).normalize(), length * (depth > 3 ? 0.62 : 0.66), radius * 0.56, depth - 1, seed * 3 + i * 11 + 1); }
  };
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, 1, 0), 1.45, 0.3, 4, 3);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; limbs.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.sin(a) * 0.16, 0.34, Math.cos(a) * 0.16), new THREE.Vector3(Math.sin(a) * 0.32, 0.08, Math.cos(a) * 0.32), new THREE.Vector3(Math.sin(a) * 0.72, -0.03, Math.cos(a) * 0.72)), 7, 0.075, 6)); }
  limbs.forEach((l) => { l.deleteAttribute('uv'); });
  g.add(mesh(join(limbs), '#8d8069', 0, 0, 0, 'post'));
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.055, 0.05, 0.012, 0, 0.15, 0.02, -0.055, 0.05, 0.012], 3)); leaf.setIndex([0, 1, 2, 0, 2, 3]); leaf.computeVertexNormals();
  const COUNT = 7200, leaves = new THREE.InstancedMesh(leaf, paint('#ffffff', 'cloth', { side: THREE.DoubleSide, roughness: 0.7 }), COUNT);
  const spot = new THREE.Object3D(), shade = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const tip = tips[i % tips.length]!, a = noise(i) * 6.283, b = Math.acos(2 * noise(i + 0.5) - 1), r = 0.46 * Math.cbrt(noise(i + 0.25));
    spot.position.set(tip.x + Math.sin(b) * Math.cos(a) * r, tip.y + Math.cos(b) * r * 0.75, tip.z + Math.sin(b) * Math.sin(a) * r);
    spot.rotation.set(noise(i + 0.7) * 6, noise(i + 0.8) * 6, noise(i + 0.9) * 6); spot.scale.setScalar(0.75 + noise(i + 0.1) * 0.6); spot.updateMatrix();
    leaves.setMatrixAt(i, spot.matrix); leaves.setColorAt(i, shade.set(PAINT.leaf).offsetHSL((noise(i + 0.3) - 0.5) * 0.05, 0, (noise(i + 0.6) - 0.5) * 0.13));
  }
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false; g.add(leaves);
  const stones: [number, number, number, number][] = [];
  for (let r = 0; r < 9; r++) { const n = 8 + r * 6, R = 0.9 + r * 0.29; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r * 0.3; if (octagonRadius(a, 3.4) > R) stones.push([Math.sin(a) * R, 0.008 + noise(i + r * 40) * 0.012, Math.cos(a) * R, a]); } }
  g.add(mesh(many(box(0.32, 0.05, 0.23, 0.02), stones), PAINT.stoneDark), mesh(tube(0.85, 0.88, 0.05), '#5b4634', 0, 0.02, 0, 'cloth'));
  const deed = drawn(0.36, 0.48, (pen, w, h) => { pen.fillStyle = '#f2e9d2'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#54432f'; for (let i = 0; i < 5; i++) pen.fillRect(w * 0.14, h * (0.12 + i * 0.05), w * (0.7 - (i === 4 ? 0.3 : 0)), 5); for (let i = 0; i < 24; i++) pen.fillRect(w * (i % 2 ? 0.55 : 0.14), h * (0.42 + Math.floor(i / 2) * 0.044), w * (0.16 + noise(i) * 0.14), 4); });
  deed.rotation.x = -Math.PI / 2; deed.position.set(-0.05, 0.695, 1.45);
  g.add(mesh(box(1.05, 0.05, 0.62), PAINT.walnut, 0, 0.665, 1.45), mesh(many(turned([[0, 0], [0.03, 0], [0.022, 0.18], [0.042, 0.4], [0.03, 0.64], [0, 0.64]], 12), [[-0.44, 0, 1.24], [0.44, 0, 1.24], [-0.44, 0, 1.68], [0.44, 0, 1.68]]), PAINT.walnut), deed, mesh(turned([[0, 0], [0.04, 0], [0.032, 0.06], [0, 0.06]], 12), PAINT.ink, 0.34, 0.69, 1.35));
  return { object: g, people: [...ring(13, 2.75, period('tricorn')), ...ring(9, 2.05, (i) => period('tricorn')(i + 2), 0, 0.55, Math.PI * 2 - 0.55), { x: 0.85, y: 0, z: 1.55, face: -Math.PI / 2, scale: 1.3, pose: 'calm', color: '#26323a', hat: 'tricorn' }] };
}

function telegraph(): Set3D {
  const g = ticker();
  g.scale.setScalar(1.5);
  g.position.z = -0.6;
  const pole = (x: number, z: number) => group(mesh(turned([[0, 0], [0.07, 0], [0.05, 3.6], [0, 3.62]], 12), PAINT.walnut, x, 0, z), mesh(box(1.0, 0.07, 0.07), PAINT.walnut, x, 3.2, z), mesh(box(0.8, 0.07, 0.07), PAINT.walnut, x, 2.9, z), mesh(many(turned([[0, 0], [0.035, 0], [0.045, 0.05], [0.03, 0.06], [0.035, 0.1], [0, 0.12]], 10), [-0.42, -0.2, 0.2, 0.42].map((d) => [x + d, 3.23, z])), '#7fa79f', 0, 0, 0, 'plain'));
  const wires = [-0.42, -0.2, 0.2, 0.42].map((d) => line([[-2.55 + d, 3.34, -2.2], [0, 2.98, -2.35], [2.55 + d, 3.34, -2.2]], 0.008, 30));
  return { object: group(g, pole(-2.55, -2.2), pole(2.55, -2.2), mesh(join(wires), PAINT.ink)), people: [{ x: 2.45, y: 0, z: 0.7, face: -1.1, scale: 1.45, pose: 'buy', hat: 'bowler' }, { x: -2.45, y: 0, z: -0.2, face: 1.1, scale: 1.45, pose: 'sell', hat: 'bowler' }] };
}

/** The colonnade still stands on one side. On the other the floor has gone. */
function collapse(): Set3D {
  const g = new THREE.Group();
  const people: Person[] = [];
  const tops = [2.0, 1.85, 1.55, 1.05, 0.55, 0.28, 0.12];
  tops.forEach((h, i) => {
    const slab = new THREE.BoxGeometry(0.84, 1, 2.5, 5, 1, 9), at = slab.attributes.position!;
    for (let n = 0; n < at.count; n++) if (i > 1 && Math.abs(at.getX(n)) > 0.4) at.setX(n, at.getX(n) + (noise(Math.round(at.getZ(n) * 9) + i * 31 + (at.getX(n) > 0 ? 7 : 0)) - 0.5) * 0.16);
    slab.computeVertexNormals();
    const s = group(mesh(slab.clone().scale(1, h, 1), PAINT.brick, 0, h / 2, 0, 'strata'), mesh(slab.scale(1.01, 0.09, 1.02), i % 2 ? PAINT.stone : PAINT.paper, 0, h, 0));
    s.position.x = -2.5 + i * 0.83; s.rotation.z = i > 2 ? -0.045 * i : 0; g.add(s);
    for (let n = 0; n < 4; n++) people.push({ x: -2.45 + i * 0.83 + (noise(i * 9 + n) - 0.5) * 0.3, y: h + 0.045, z: -0.75 + n * 0.55, face: Math.PI / 2 + (noise(n + i) - 0.5), scale: 1.1, pose: 'sell', color: undefined, hat: n % 2 ? 'bowler' : 'brim' });
  });
  const broad = [-2.55, -1.95, -1.35, -0.75].map((x) => [x, 2.0, -1.55] as [number, number, number]);
  g.add(mesh(new THREE.BoxGeometry(2.5, 2, 0.75), PAINT.stoneDark, -1.65, 1, -1.62), pillars(0.13, 1.65, broad), mesh(box(2.5, 0.2, 0.6), PAINT.paper, -1.65, 3.75, -1.6));
  const gable = new THREE.Shape([[-1.32, 0], [1.32, 0], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.add(mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.5, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), PAINT.paper, -1.65, 3.86, -1.85), mesh(tube(0.13, 0.13, 0.04).rotateX(Math.PI / 2), PAINT.brass, -1.65, 4.04, -1.3));
  // A fallen column, broken into drums.
  for (let i = 0; i < 4; i++) { const p = pillars(0.13, 0.5 - i * 0.05, [[0, 0, 0]]); p.rotation.set(0.2 * i, 0.5 * i, Math.PI / 2 + 0.1 * i); p.position.set(1.5 + i * 0.55, 0.35 - i * 0.06, -1.55 + (i % 2) * 0.2); g.add(p); }
  g.add(mesh(join(Array.from({ length: 46 }, (_, i) => new THREE.DodecahedronGeometry(0.05 + noise(i) * 0.11, 0).rotateX(i).translate(0.6 + noise(i + 90) * 2.6, 0.05, -1.7 + noise(i + 40) * 3.5))), PAINT.stoneDark));
  const sheet = drawn(0.22, 0.3, (pen, w, h) => { pen.fillStyle = '#f4efe2'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#6a6a62'; for (let i = 0; i < 9; i++) pen.fillRect(w * 0.14, h * (0.13 + i * 0.09), w * (i ? 0.7 : 0.4), i ? 7 : 20); }).material as THREE.MeshStandardMaterial;
  sheet.side = THREE.DoubleSide;
  const page = new THREE.PlaneGeometry(0.22, 0.3, 4, 1), at = page.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.pow(at.getX(i) * 9, 2) * 0.03);
  page.computeVertexNormals();
  g.add(mesh(join(Array.from({ length: 58 }, (_, i) => page.clone().rotateX(noise(i + 7) * 3).rotateY(noise(i + 8) * 3).rotateZ(noise(i + 9) * 3).translate((noise(i) - 0.5) * 6, 0.9 + noise(i + 60) * 3.3, (noise(i + 120) - 0.3) * 3))), sheet));
  return { object: g, people };
}

function terminals(): Set3D {
  const g = new THREE.Group(), wires: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const m = monitor();
    m.scale.setScalar(1.12);
    m.position.set(Math.sin(a) * 2.35, 0, Math.cos(a) * 2.35);
    // They face out of the ring at the front and in at the back, so every screen can be seen.
    m.rotation.y = Math.cos(a) > 0 ? a : a + Math.PI;
    g.add(m);
    wires.push(...[-0.06, 0, 0.06].map((d) => line([[Math.sin(a) * 0.45, 0.2, Math.cos(a) * 0.45], [Math.sin(a + d) * 0.9, 0.03, Math.cos(a + d) * 0.9], [Math.sin(a + d) * 1.5, 0.03, Math.cos(a + d) * 1.5], [Math.sin(a) * 2, 0.25, Math.cos(a) * 2]], 0.018)));
  }
  // The computer at the centre: tape reels, lamps and switches on every side.
  g.add(mesh(join(wires), PAINT.ink), mesh(octagon(0.72, 0.1), PAINT.ink), mesh(octagon(0.64, 1.85), '#cfc9ba', 0, 0.1, 0, 'plain'), mesh(octagon(0.68, 0.06), PAINT.brass, 0, 1.93, 0), mesh(octagon(0.6, 0.08), PAINT.ink, 0, 1.98, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, face = new THREE.Group();
    face.position.set(Math.sin(a) * 0.65, 0, Math.cos(a) * 0.65); face.rotation.y = a;
    const reel = group(mesh(tube(0.15, 0.15, 0.03, 30).rotateX(Math.PI / 2), PAINT.steel), mesh(tube(0.115, 0.115, 0.045, 30).rotateX(Math.PI / 2), '#4a3428', 0, 0, 0, 'plain'), mesh(tube(0.045, 0.045, 0.06, 16).rotateX(Math.PI / 2), PAINT.brass));
    const second = reel.clone(); reel.position.set(0, 1.68, 0.02); second.position.set(0, 1.34, 0.02);
    const lamps = drawn(0.4, 0.42, (pen, w, h) => { pen.fillStyle = '#152523'; pen.fillRect(0, 0, w, h); for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) { pen.fillStyle = noise(i * 61 + y * 8 + x) > 0.55 ? '#a6ead9' : '#2a4b46'; pen.fillRect(w * (0.07 + x * 0.112), h * (0.08 + y * 0.125), w * 0.065, h * 0.05); } }, 0.9);
    lamps.position.set(0, 0.85, 0.012);
    face.add(mesh(box(0.42, 0.74, 0.02, 0.01), PAINT.ink, 0, 1.51, 0), reel, second, lamps, mesh(many(box(0.03, 0.09, 0.03, 0.006), Array.from({ length: 7 }, (_, n) => [-0.18 + n * 0.06, 0.5, 0.01])), PAINT.steel));
    g.add(face);
  }
  return { object: g, people: [] };
}

function bigBasket(): Set3D {
  const g = new THREE.Group();
  const b = basket(1.95);
  b.position.y = 0.34;
  g.add(mesh(octagon(2.5, 0.16), PAINT.stoneDark), mesh(octagon(2.25, 0.18), PAINT.paper, 0, 0.16, 0), mesh(octagon(2.16, 0.012, 2.11), PAINT.brass, 0, 0.34, 0), b);
  for (let i = 0; i < 13; i++) { const t = tile(PAINT.copper, 0.62); t.position.set(1.75 + (i > 7 ? 0.62 : 0) + (noise(i) - 0.5) * 0.04, 0.16 + (i > 7 ? i - 8 : i) * 0.105 - (i > 7 ? 0.16 : 0), 1.75 - (i > 7 ? 0.5 : 0)); t.rotation.y = noise(i + 3) * 0.4; g.add(t); }
  return { object: g, people: [...ring(5, 2.85, () => ({ scale: 1.3, pose: 'buy' }), 0, -1.3, -0.2), ...ring(3, 2.85, () => ({ scale: 1.3, pose: 'sell' }), 0, 0.95, 1.65)] };
}

/** Racks in a data centre. Two of them have gone out. */
function servers(): Set3D {
  const g = new THREE.Group();
  const panel = (seed: number, dead: boolean) => drawn(0.62, 1.86, (pen, w, h) => {
    pen.fillStyle = '#0c1514'; pen.fillRect(0, 0, w, h);
    for (let u = 0; u < 17; u++) {
      const y = h * (0.015 + u * 0.058); pen.fillStyle = '#1b2927'; pen.fillRect(w * 0.04, y, w * 0.92, h * 0.048);
      pen.fillStyle = '#0c1514'; for (let k = 0; k < 9; k++) pen.fillRect(w * (0.36 + k * 0.058), y + h * 0.012, w * 0.035, h * 0.024);
      for (let k = 0; k < 4; k++) { pen.fillStyle = dead ? (k === 0 ? '#e5543f' : '#2a1b19') : noise(seed * 91 + u * 5 + k) > 0.32 ? '#7fe3cb' : '#24443e'; pen.fillRect(w * (0.08 + k * 0.06), y + h * 0.015, w * 0.032, h * 0.017); }
    }
  }, 1.25);
  const handles: [number, number, number][] = [];
  for (let x = 0; x < 6; x++) for (let z = 0; z < 3; z++) {
    const dead = (x === 2 || x === 3) && z === 2, cx = -2.2 + x * 0.88 , cz = -1.75 + z * 1.55;
    const rack = new THREE.Group(); rack.position.set(cx, 0.08, cz);
    const front = panel(x * 7 + z, dead); front.position.set(0, 1.03, 0.412);
    rack.add(mesh(box(0.78, 2.06, 0.8), PAINT.ink, 0, 1.03, 0), front, mesh(box(0.7, 0.05, 0.6), PAINT.steel, 0, 2.08, 0));
    if (dead) { rack.rotation.x = x === 2 ? 0.0 : 0.09; rack.rotation.z = x === 2 ? 0 : -0.06; }
    else handles.push([cx + 0.35, 1.1, cz + 0.43]);
    g.add(rack);
  }
  g.add(mesh(many(box(0.02, 0.4, 0.03, 0.006), handles), PAINT.steel));
  const floor: [number, number, number][] = [];
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) + Math.abs(z) < 6) floor.push([x * 0.88, 0.04, z * 0.88]);
  g.add(mesh(many(box(0.86, 0.07, 0.86, 0.012), floor), PAINT.stone));
  // Cable trays over each row.
  const cables: THREE.BufferGeometry[] = [], trays: [number, number, number][] = [];
  for (let z = 0; z < 3; z++) { const cz = -1.95 + z * 1.55; for (let n = 0; n < 5; n++) cables.push(line([[-2.7, 2.55 + n * 0.01, cz - 0.1 + n * 0.05], [0, 2.53 + n * 0.012, cz - 0.08 + n * 0.045], [2.7, 2.55, cz - 0.1 + n * 0.05]], 0.02)); for (let k = 0; k < 12; k++) trays.push([-2.6 + k * 0.47, 2.5, cz]); for (const s of [-0.16, 0.16]) cables.push(line([[-2.7, 2.51, cz + s], [0, 2.51, cz + s], [2.7, 2.51, cz + s]], 0.014)); }
  g.add(mesh(join(cables), PAINT.plum), mesh(many(box(0.03, 0.02, 0.34, 0.004), trays), PAINT.steel));
  return { object: g, people: [] };
}

function night(): Set3D {
  const g = new THREE.Group();
  const r = rocket();
  r.position.set(-1.65, 0.24, -0.8);
  g.add(r, mesh(octagon(1.25, 0.14), PAINT.stoneDark, -1.8, 0, -0.8), mesh(octagon(1.0, 0.1), PAINT.ink, -1.75, 0.14, -0.8));
  const pit = tiers(3, 0.55, 0.36, 0.24); pit.group.position.set(1.15, 0, 0.75);
  const barrier = rail(1.6, 0.72, 0.3, [0, 1, 7]); barrier.position.copy(pit.group.position); g.add(pit.group, barrier);
  const lampPaint = new THREE.MeshStandardMaterial({ color: '#fff3d2', emissive: '#ffdf9a', emissiveIntensity: 1.3 });
  for (const s of [-1, 1]) {
    const x = 1.15 + s * 1.5, z = -1.05;
    g.add(mesh(turned([[0, 0], [0.16, 0], [0.16, 0.06], [0.09, 0.14], [0.06, 0.3], [0.08, 0.36], [0.04, 0.46], [0.032, 2.1], [0.07, 2.16], [0, 2.18]], 18), PAINT.ink, x, 0, z), mesh(rod({ x: x - 0.3, y: 2.14, z }, { x: x + 0.3, y: 2.14, z }, 0.018), PAINT.ink));
    for (const d of [-0.3, 0, 0.3]) { const y = d ? 2.2 : 2.36; g.add(mesh(new THREE.SphereGeometry(0.1, 20, 14), lampPaint, x + d, y + 0.08, z), mesh(tube(0.05, 0.03, 0.05, 12), PAINT.brass, x + d, y - 0.02, z)); }
  }
  // A clock with 23 lit hours out of 24.
  const dial = drawn(1.5, 1.5, (pen, w) => {
    pen.fillStyle = '#15211f'; pen.beginPath(); pen.arc(w / 2, w / 2, w * 0.49, 0, 7); pen.fill(); pen.translate(w / 2, w / 2);
    for (let i = 0; i < 24; i++) { pen.save(); pen.rotate(((i + 0.5) / 24) * Math.PI * 2); pen.fillStyle = i === 20 ? '#3b4745' : '#f0cf88'; pen.beginPath(); pen.arc(0, 0, w * 0.43, -Math.PI / 2 - 0.105, -Math.PI / 2 + 0.105); pen.arc(0, 0, w * 0.33, -Math.PI / 2 + 0.105, -Math.PI / 2 - 0.105, true); pen.fill(); pen.restore(); }
    pen.fillStyle = '#f5ead0'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `700 ${w * 0.24}px ${FONT}`; pen.fillText('23/5', 0, w * 0.02);
  }, 1);
  (dial.material as THREE.MeshStandardMaterial).transparent = true;
  dial.geometry = new THREE.CircleGeometry(0.75, 64);
  dial.position.set(1.15, 3.55, -1.5);
  g.add(dial, mesh(new THREE.TorusGeometry(0.76, 0.045, 12, 64), PAINT.brass, 1.15, 3.55, -1.52), mesh(tube(0.75, 0.75, 0.1, 48).rotateX(Math.PI / 2), PAINT.ink, 1.15, 3.55, -1.58), mesh(turned([[0, 0], [0.2, 0], [0.2, 0.08], [0.09, 0.2], [0.06, 0.5], [0.05, 2.7], [0.1, 2.8], [0, 2.82]], 20), PAINT.ink, 1.15, 0, -1.58));
  return { object: g, people: Array.from({ length: 24 }, (_, i) => { const k = i % 3, a = 0.3 + (i / 24) * Math.PI * 2, rr = octagonRadius(a, 0.73 + k * 0.36); return { x: 1.15 + Math.sin(a) * rr, y: (k + 1) * 0.24, z: 0.75 + Math.cos(a) * rr, face: a + Math.PI, scale: 0.8, ...crier(i) } as Person; }) };
}

/** One stage. The set changes, the eight-sided floor stays. */
export default class HistoryScene extends SceneModel<HistoryState> {
  private readonly makers = [ship, courtyard, tree, telegraph, collapse, terminals, bigBasket, servers, night];
  private readonly sets: (Set3D | undefined)[] = [];
  private readonly size = new Springs(9, 110, 19);
  private readonly root = new THREE.Group();
  private readonly crowd: Crowd;

  constructor() {
    super();
    light(this.scene, 7, -0.42);
    this.scene.add(mesh(octagon(3.75, 0.3), PAINT.walnut, 0, -0.42, 0), mesh(octagon(3.8, 0.03), PAINT.brass, 0, -0.14, 0), mesh(octagon(3.7, 0.11), PAINT.stone, 0, -0.11, 0), this.root);
    this.crowd = new Crowd(this.scene, 140);
  }

  set({ event }: HistoryState, instant: boolean) {
    this.build(event);
    for (let i = 0; i < 9; i++) this.size.set(i, i === event ? 1 : 0, instant, i === event ? 0.16 : 0);
  }

  prepare() {
    const next = this.makers.findIndex((_, i) => !this.sets[i]);
    if (next < 0) return false;
    this.build(next).object.visible = false;
    return true;
  }

  private build(event: number) {
    const made = (this.sets[event] ??= this.makers[event]!());
    if (!made.object.parent) this.root.add(made.object);
    return made;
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
    return { center: new THREE.Vector3(0, 1.85, 0), size: new THREE.Vector3(7.4, 4.9, 6), direction: new THREE.Vector3(0.28, 0.52, 1) };
  }
}
