import * as THREE from 'three';
import { COMPANIES } from '@/domain/index-math';
import { box, COMPANY_PAINT, drawn, FONT, group, join, many, mesh, octagon, paint, PAINT, rod, tube, turned } from './parts';

type P3 = [number, number, number];
const v = (p: P3) => new THREE.Vector3(...p);
const curve = (points: P3[], radius: number, segments = 40, sides = 7, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v), closed), segments, radius, sides, closed);
const turnedAround = (count: number, radius: number, y = 0, from = 0): [number, number, number, number][] =>
  Array.from({ length: count }, (_, i) => { const a = from + (i / count) * Math.PI * 2; return [Math.sin(a) * radius, y, Math.cos(a) * radius, a]; });
const wheel = (radius: number, thick: number, spokes: number, color: string) => {
  const g = group(mesh(new THREE.TorusGeometry(radius, thick, 8, 32), color), mesh(tube(thick * 1.7, thick * 1.7, thick * 3, 14).rotateX(Math.PI / 2), color));
  for (let i = 0; i < spokes; i++) g.add(mesh(new THREE.CylinderGeometry(thick * 0.45, thick * 0.6, radius * 2, 6).rotateZ((i * Math.PI) / spokes), color));
  return g;
};

/** The five made-up companies. Wide means many shares, tall means expensive shares. */
export const companySize = (i: number) => ({ radius: 0.13 * Math.sqrt(COMPANIES[i]!.shares), height: 0.0115 * COMPANIES[i]!.price });

/** What each company does, as a brass and enamel piece about one unit wide: servers, a windmill, an engine, a mortar, a cup. */
export function emblem(i: number): THREE.Group {
  if (i === 0) {
    const g = group(mesh(box(1.1, 0.06, 0.5), PAINT.steel, 0, 0.03, 0));
    for (const x of [-0.36, 0, 0.36]) {
      g.add(mesh(box(0.31, 0.62, 0.4), PAINT.ink, x, 0.37, 0));
      g.add(mesh(many(new THREE.BoxGeometry(0.25, 0.018, 0.02), Array.from({ length: 7 }, (_, n) => [x, 0.14 + n * 0.075, 0.2])), PAINT.steel));
      g.add(mesh(many(new THREE.SphereGeometry(0.012, 6, 5), Array.from({ length: 7 }, (_, n) => [x + 0.1, 0.175 + n * 0.075, 0.205])), new THREE.MeshStandardMaterial({ color: '#9fe6d6', emissive: '#6fd8c2', emissiveIntensity: 1 })));
    }
    return g;
  }
  if (i === 1) {
    const g = group(mesh(turned([[0, 0], [0.3, 0], [0.22, 0.55], [0.25, 0.57], [0.25, 0.61], [0.19, 0.74], [0, 0.84]], 24), PAINT.paper), mesh(box(0.1, 0.18, 0.02), PAINT.walnut, 0, 0.1, 0.275), mesh(tube(0.03, 0.03, 0.26, 10).rotateX(Math.PI / 2), PAINT.brass, 0, 0.64, 0.24));
    const sails = new THREE.Group();
    for (let n = 0; n < 4; n++) {
      const s = group(mesh(new THREE.BoxGeometry(0.02, 0.62, 0.02), PAINT.walnut, 0, 0.31, 0), mesh(new THREE.BoxGeometry(0.13, 0.46, 0.006), PAINT.paper, 0.075, 0.37, -0.005), mesh(many(new THREE.BoxGeometry(0.14, 0.01, 0.018), Array.from({ length: 6 }, (_, k) => [0.075, 0.15 + k * 0.088, 0])), PAINT.walnut));
      s.rotation.z = (n * Math.PI) / 2 + 0.35;
      sails.add(s);
    }
    sails.position.set(0, 0.64, 0.36);
    return group(g, sails);
  }
  if (i === 2) {
    const g = group(mesh(box(1.1, 0.07, 0.34), PAINT.ink, 0, 0.17, 0), mesh(tube(0.16, 0.16, 0.68, 24).rotateZ(Math.PI / 2), PAINT.teal, 0.16, 0.38, 0), mesh(many(new THREE.TorusGeometry(0.163, 0.012, 6, 24).rotateY(Math.PI / 2), [[-0.08, 0.38, 0], [0.12, 0.38, 0], [0.32, 0.38, 0], [0.49, 0.38, 0]]), PAINT.brass),
      mesh(turned([[0, 0], [0.05, 0], [0.045, 0.14], [0.075, 0.2], [0.07, 0.24], [0, 0.24]], 16), PAINT.ink, 0.38, 0.52, 0), mesh(new THREE.SphereGeometry(0.065, 14, 10), PAINT.brass, 0.1, 0.54, 0), mesh(tube(0.045, 0.045, 0.04, 14).rotateZ(Math.PI / 2), PAINT.brass, 0.53, 0.42, 0),
      mesh(box(0.3, 0.34, 0.34), PAINT.teal, -0.34, 0.37, 0), mesh(box(0.38, 0.04, 0.42), PAINT.ink, -0.34, 0.565, 0), mesh(box(0.14, 0.13, 0.35), PAINT.glass, -0.34, 0.44, 0));
    for (const z of [-0.19, 0.19]) for (const [x, r] of [[-0.36, 0.14], [-0.04, 0.14], [0.24, 0.1], [0.45, 0.1]] as const) { const w = wheel(r, 0.018, 4, PAINT.brass); w.position.set(x, r, z); g.add(w); }
    return g;
  }
  if (i === 3) {
    const pestle = mesh(turned([[0, 0], [0.05, 0.01], [0.055, 0.06], [0.026, 0.14], [0.026, 0.5], [0.045, 0.55], [0, 0.59]], 16), PAINT.paper, 0.02, 0.24, 0);
    pestle.rotation.z = -0.55;
    const bowl = mesh(turned([[0, 0], [0.24, 0], [0.24, 0.05], [0.13, 0.1], [0.12, 0.15], [0.26, 0.24], [0.33, 0.5], [0.36, 0.53], [0.33, 0.55], [0.29, 0.5], [0.2, 0.28], [0, 0.24]], 32), PAINT.brass);
    return group(bowl, pestle);
  }
  const handle = mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 20), PAINT.paper, 0.33, 0.25, 0);
  return group(mesh(turned([[0, 0], [0.2, 0], [0.24, 0.02], [0.42, 0.06], [0.43, 0.08], [0.22, 0.045], [0, 0.04]], 36), PAINT.paper), mesh(turned([[0, 0.05], [0.14, 0.05], [0.16, 0.09], [0.27, 0.26], [0.3, 0.42], [0.285, 0.425], [0.25, 0.28], [0, 0.25]], 36), PAINT.paper), handle, mesh(new THREE.CircleGeometry(0.272, 32).rotateX(-Math.PI / 2), '#3a2217', 0, 0.36, 0, 'plain'));
}

/** Willow woven in and out of the stakes, with a braided rim and two handles. */
export function basket(scale = 1) {
  const STAKES = 26, weave: THREE.BufferGeometry[] = [];
  const ring = (y: number, r: number, wave: number, phase: number, thick: number, turns = STAKES / 2) =>
    curve(Array.from({ length: STAKES * 4 }, (_, i) => { const a = (i / (STAKES * 4)) * Math.PI * 2, k = r + Math.cos(a * turns + phase) * wave; return [Math.sin(a) * k, y + Math.sin(a * turns + phase) * wave * 0.15, Math.cos(a) * k] as P3; }), thick, STAKES * 5, 5, true);
  const at = (y: number) => 0.86 + y * 0.36;
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) weave.push(ring(0.05 + i * 0.062, at(0.05 + i * 0.062), 0.026, i % 2 ? 0 : Math.PI, 0.032));
  weave.forEach((w) => g.add(mesh(w, PAINT.oak)));
  const stakes = turnedAround(STAKES, 0.93);
  g.add(mesh(many(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6).rotateX(0.33).translate(0, 0.23, 0), stakes), PAINT.walnut));
  for (const p of [0, 2.1, 4.2]) g.add(mesh(ring(0.445, at(0.445), 0.03, p, 0.026, 18), PAINT.oak));
  for (const s of [-1, 1]) g.add(mesh(curve([[s * 1.0, 0.36, 0.24], [s * 1.12, 0.62, 0.16], [s * 1.15, 0.7, 0], [s * 1.12, 0.62, -0.16], [s * 1.0, 0.36, -0.24]], 0.035, 24), PAINT.walnut));
  g.add(mesh(tube(0.88, 0.86, 0.05), PAINT.walnut, 0, 0.03, 0));
  // Inside, a share of each of the five companies.
  const spots: P3[] = [[-0.38, 0.3, 0.38], [0.05, -0.55, 0.2], [0.45, -0.24, 0.27], [0.42, 0.42, 0.25], [0.02, 0.02, 0.19]];
  const heights = [0.46, 0.95, 0.62, 0.74, 0.5];
  spots.forEach(([x, z, r], i) => {
    const h = heights[i]!;
    g.add(mesh(turned([[0, 0], [r, 0], [r, 0.05], [r * 0.94, 0.07], [r * 0.94, h - 0.07], [r, h - 0.05], [r, h], [r * 0.8, h], [r * 0.78, h - 0.02], [0, h - 0.02]], 30), COMPANY_PAINT[i]!, x, 0.05, z, 'plain'));
    g.add(mesh(new THREE.TorusGeometry(r * 0.96, 0.012, 6, 30).rotateX(Math.PI / 2), PAINT.brass, x, h - 0.02, z));
    const e = emblem(i); e.scale.setScalar(r * 0.95); e.position.set(x, 0.03 + h, z); g.add(e);
  });
  g.scale.setScalar(scale);
  return g;
}

/** One unit of the ETF: an engraved token. */
export function tile(color: string = PAINT.copper, size = 0.5) {
  return group(mesh(octagon(size / 2, size * 0.16), color, 0, 0, 0, 'plain'), mesh(octagon(size * 0.42, size * 0.02, size * 0.37), PAINT.brass, 0, size * 0.155, 0), mesh(octagon(size * 0.2, size * 0.02), PAINT.brass, 0, size * 0.155, 0));
}

/** The stock ticker: two type wheels under a glass dome, and the strip they print. */
export function ticker() {
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.03, clearcoat: 1, depthWrite: false });
  const dome = mesh(new THREE.LatheGeometry([[0.95, 0], [0.95, 0.85], [0.9, 1.15], [0.72, 1.42], [0.42, 1.6], [0.08, 1.66], [0.06, 1.7], [0.1, 1.76], [0.06, 1.83], [0, 1.84]].map(([x, y]) => new THREE.Vector2(x, y)), 48), glass, 0, 0.56, 0);
  dome.castShadow = false;
  const g = group(
    mesh(turned([[0, 0], [1.24, 0], [1.24, 0.08], [1.14, 0.12], [1.08, 0.24], [1.12, 0.36], [1.12, 0.42], [1.04, 0.48], [0, 0.48]], 56), PAINT.walnut),
    mesh(turned([[0, 0.48], [1.0, 0.48], [1.02, 0.52], [1.02, 0.56], [0.97, 0.58], [0, 0.58]], 56), PAINT.brass),
    mesh(many(turned([[0, 0], [0.05, 0], [0.05, 0.03], [0, 0.05]], 6), turnedAround(8, 0.88, 0.58)), PAINT.brass),
  );
  for (const x of [-0.42, 0.42]) g.add(mesh(box(0.07, 0.86, 0.46), PAINT.brass, x, 1.01, -0.05), mesh(many(tube(0.045, 0.045, 0.03, 10).rotateZ(Math.PI / 2), [[x * 1.1, 1.35, 0.1], [x * 1.1, 1.35, -0.2], [x * 1.1, 0.7, 0.1]]), PAINT.steel));
  for (const [x, r] of [[-0.12, 0.27], [0.12, 0.27]] as const) {
    const w = wheel(r, 0.028, 5, PAINT.brass); w.rotation.y = Math.PI / 2; w.position.set(x, 1.32, 0); g.add(w);
    g.add(mesh(many(new THREE.BoxGeometry(0.06, 0.05, 0.022), Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [x, 1.32 + Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0, -a] as [number, number, number, number, number]; })), PAINT.steel));
  }
  g.add(mesh(tube(0.03, 0.03, 0.98, 12).rotateZ(Math.PI / 2), PAINT.steel, 0, 1.32, 0));
  // Two copper coils move the escapement.
  for (const x of [-0.2, 0.2]) {
    g.add(mesh(tube(0.13, 0.13, 0.36, 24), '#a8552f', x, 0.8, -0.32, 'metal'), mesh(many(new THREE.TorusGeometry(0.13, 0.009, 5, 24).rotateX(Math.PI / 2), Array.from({ length: 11 }, (_, i) => [x, 0.65 + i * 0.03, -0.32])), '#8a4326', 0, 0, 0, 'metal'));
    g.add(mesh(many(tube(0.15, 0.15, 0.03, 24), [[x, 0.61, -0.32], [x, 0.99, -0.32]]), PAINT.ink));
  }
  const reel = mesh(tube(0.2, 0.2, 0.12, 30).rotateZ(Math.PI / 2), PAINT.paper, 0, 0.84, 0.2); g.add(reel, mesh(tube(0.05, 0.05, 0.9, 10).rotateZ(Math.PI / 2), PAINT.brass, 0, 0.84, 0.2));

  const path = new THREE.CatmullRomCurve3(([[0, 1.0, 0.33], [0.1, 1.06, 0.6], [0.3, 0.9, 1.02], [0.62, 0.5, 1.3], [0.72, 0.1, 1.5], [0.4, 0.05, 1.78], [-0.3, 0.07, 1.62], [-0.72, 0.28, 1.72], [-1.15, 0.06, 1.72], [-1.7, 0.05, 1.42], [-2.2, 0.06, 1.0]] as P3[]).map(v));
  const n = 160, half = 0.095, points: number[] = [], uvs: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = path.getPoint(i / n), t = path.getTangent(i / n), side = new THREE.Vector3(-t.z, 0.35 * (1 - Math.abs(t.y)), t.x).normalize().multiplyScalar(half);
    points.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, Math.max(0.012, p.y - side.y), p.z - side.z);
    uvs.push((i / n) * 5, 0, (i / n) * 5, 1);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  strip.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  strip.setIndex(index);
  strip.computeVertexNormals();
  const print = drawn(1, 0.2, (pen, w, h) => { pen.fillStyle = '#f1ecdd'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#26302f'; pen.font = `600 ${h * 0.52}px ${FONT}`; pen.textBaseline = 'middle'; pen.fillText('NYC 104   ERIE 71¼', w * 0.03, h * 0.54); }).material as THREE.MeshStandardMaterial;
  print.map!.wrapS = THREE.RepeatWrapping;
  print.side = THREE.DoubleSide;
  g.add(mesh(strip, print), dome);
  return g;
}

const quotes = (pen: CanvasRenderingContext2D, w: number, h: number) => {
  pen.fillStyle = '#07211f'; pen.fillRect(0, 0, w, h);
  pen.font = `600 ${h * 0.1}px ${FONT}`;
  ['MSFT', 'INTC', 'AAPL', 'AMAT', 'KLAC'].forEach((name, i) => {
    const y = h * (0.17 + i * 0.13);
    pen.fillStyle = '#8fe3cf'; pen.fillText(name, w * 0.07, y);
    pen.fillStyle = '#d9f5ec'; pen.fillText((21.5 + i * 7.25).toFixed(2), w * 0.36, y);
  });
  pen.strokeStyle = '#8fe3cf'; pen.lineWidth = h * 0.014; pen.beginPath();
  [0.5, 0.42, 0.47, 0.33, 0.38, 0.22, 0.28, 0.14].forEach((y, i) => pen.lineTo(w * (0.64 + i * 0.043), h * (0.15 + y * 1.1)));
  pen.stroke();
  pen.fillStyle = '#2f6b60'; pen.fillRect(w * 0.07, h * 0.84, w * 0.86, h * 0.02); pen.fillRect(w * 0.07, h * 0.9, w * 0.5, h * 0.03);
};

/** A dealer's terminal on its desk. */
export function monitor() {
  const screen = drawn(0.6, 0.42, quotes, 1);
  screen.position.set(0, 1.0, 0.262);
  const keys: [number, number, number][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) keys.push([-0.27 + c * 0.049, 0.725 + (3 - r) * 0.008, 0.33 + r * 0.045]);
  const shell = mesh(new THREE.CylinderGeometry(0.33, 0.5, 0.34, 4, 1).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).scale(1.12, 0.84, 1), '#cfc9ba', 0, 0.99, -0.02, 'plain');
  return group(
    shell, mesh(box(0.8, 0.6, 0.12, 0.04), '#d8d2c3', 0, 1.0, 0.18, 'plain'), mesh(box(0.66, 0.48, 0.03, 0.02), PAINT.ink, 0, 1.0, 0.243), screen,
    mesh(tube(0.02, 0.02, 0.02, 12).rotateX(Math.PI / 2), PAINT.brass, 0.34, 0.75, 0.25),
    mesh(box(0.66, 0.035, 0.24), '#cfc9ba', 0, 0.695, 0.4, 'plain'), mesh(many(new THREE.BoxGeometry(0.038, 0.022, 0.035), keys), PAINT.ink),
    mesh(box(1.02, 0.05, 0.86), PAINT.walnut, 0, 0.655, 0.1), mesh(box(0.3, 0.6, 0.7), PAINT.walnut, 0.32, 0.32, 0.08), mesh(many(box(0.24, 0.16, 0.02), [[0.32, 0.13, 0.44], [0.32, 0.32, 0.44], [0.32, 0.51, 0.44]]), PAINT.oak), mesh(many(new THREE.SphereGeometry(0.018, 8, 6), [[0.32, 0.13, 0.462], [0.32, 0.32, 0.462], [0.32, 0.51, 0.462]]), PAINT.brass),
    mesh(many(box(0.05, 0.62, 0.05), [[-0.45, 0.32, 0.47], [-0.45, 0.32, -0.27]]), PAINT.walnut),
  );
}

export function bell() {
  const brass = paint(PAINT.brass, 'metal', { side: THREE.DoubleSide, roughness: 0.2 });
  const g = group(mesh(new THREE.LatheGeometry([[0, 0.92], [0.12, 0.91], [0.2, 0.87], [0.27, 0.74], [0.3, 0.55], [0.34, 0.36], [0.42, 0.18], [0.56, 0.05], [0.6, 0], [0.56, 0], [0.4, 0.14], [0.31, 0.34], [0.26, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 56), brass, 0, 0.6, 0),
    mesh(new THREE.TorusGeometry(0.5, 0.016, 6, 56).rotateX(Math.PI / 2), PAINT.brass, 0, 0.72, 0), mesh(new THREE.TorusGeometry(0.29, 0.014, 6, 48).rotateX(Math.PI / 2), PAINT.brass, 0, 1.24, 0),
    mesh(tube(0.02, 0.02, 0.6, 8), PAINT.ink, 0, 0.95, 0), mesh(new THREE.SphereGeometry(0.1, 20, 14), PAINT.ink, 0, 0.6, 0), mesh(new THREE.TorusGeometry(0.08, 0.026, 8, 20), PAINT.brass, 0, 1.58, 0));
  const post = turned([[0, 0], [0.13, 0], [0.13, 0.08], [0.07, 0.13], [0.09, 0.4], [0.06, 0.75], [0.09, 1.1], [0.07, 1.5], [0.11, 1.58], [0.11, 1.64], [0, 1.64]], 20);
  g.add(mesh(many(post, [[-0.78, 0.1, 0], [0.78, 0.1, 0]]), PAINT.walnut), mesh(box(1.9, 0.12, 0.42), PAINT.walnut, 0, 0.06, 0), mesh(box(1.86, 0.13, 0.16), PAINT.walnut, 0, 1.75, 0), mesh(many(turned([[0, 0], [0.05, 0.01], [0.03, 0.05], [0.06, 0.11], [0.03, 0.17], [0, 0.2]], 14), [[-0.78, 1.81, 0], [0.78, 1.81, 0]]), PAINT.brass));
  return g;
}

/** An open confusion: the first book about the exchange, bound in leather with raised bands. */
export function book(cover: string = '#6f3324') {
  const leather = (w: number, h: number, d: number, x: number, y: number) => mesh(box(w, h, d), cover, x, y, 0, 'cloth');
  const front = drawn(0.66, 0.96, (pen, w, h) => {
    pen.fillStyle = cover; pen.fillRect(0, 0, w, h); pen.strokeStyle = pen.fillStyle = '#d9b66c'; pen.lineWidth = 5; pen.strokeRect(w * 0.06, h * 0.045, w * 0.88, h * 0.91); pen.lineWidth = 2; pen.strokeRect(w * 0.1, h * 0.07, w * 0.8, h * 0.86);
    pen.textAlign = 'center'; pen.font = `600 ${w * 0.11}px ${FONT}`; ['Confusión', 'de', 'confusiones'].forEach((t, i) => pen.fillText(t, w / 2, h * (0.32 + i * 0.09))); pen.font = `500 ${w * 0.08}px ${FONT}`; pen.fillText('1688', w / 2, h * 0.8);
  });
  front.rotation.x = -Math.PI / 2; front.position.set(0.02, 0.334, 0);
  const g = group(leather(0.8, 0.045, 1.1, 0, 0.022), leather(0.8, 0.045, 1.1, 0, 0.308), mesh(box(0.72, 0.24, 1.02, 0.01), '#e6dcc2', 0.01, 0.165, 0, 'strata'),
    mesh(new THREE.CylinderGeometry(0.165, 0.165, 1.1, 20, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(0.55, 1, 1), cover, -0.385, 0.165, 0, 'cloth'), mesh(many(new THREE.TorusGeometry(0.166, 0.013, 6, 20, Math.PI).rotateZ(Math.PI / 2).scale(0.62, 1, 1), [[-0.385, 0.165, -0.36], [-0.385, 0.165, -0.12], [-0.385, 0.165, 0.12], [-0.385, 0.165, 0.36]]), PAINT.brass), front);
  g.rotation.set(1.12, 0.35, 0);
  g.position.y = 0.52;
  return group(g, mesh(box(0.9, 0.05, 0.5), PAINT.walnut, 0, 0.025, 0.16));
}

/** A fluted column from the ground up. */
export function pillar(radius: number, height: number, sides = 20) {
  const shaft = new THREE.CylinderGeometry(radius * 0.84, radius, height - radius * 1.5, sides * 2, 1), at = shaft.attributes.position!;
  for (let i = 0; i < at.count; i++) if (i % 2) { at.setX(i, at.getX(i) * 0.92); at.setZ(i, at.getZ(i) * 0.92); }
  shaft.computeVertexNormals();
  return { shaft: shaft.translate(0, height / 2, 0), ends: [turned([[0, 0], [radius * 1.4, 0], [radius * 1.4, radius * 0.28], [radius * 1.15, radius * 0.36], [radius * 1.2, radius * 0.55], [radius, radius * 0.75], [0, radius * 0.75]], 28), turned([[0, -radius * 0.75], [radius * 0.86, -radius * 0.75], [radius * 0.92, -radius * 0.6], [radius * 0.88, -radius * 0.5], [radius * 1.25, -radius * 0.25], [0, -radius * 0.25]], 28).translate(0, height, 0), new THREE.BoxGeometry(radius * 2.7, radius * 0.25, radius * 2.7).translate(0, height - radius * 0.125, 0)] };
}
export const pillars = (radius: number, height: number, places: [number, number, number, number?][], color: string = PAINT.paper) => {
  const p = pillar(radius, height);
  return group(mesh(many(p.shaft, places), color), ...p.ends.map((e) => mesh(many(e, places), color)));
};

/** The average drawn as a colonnade that climbs. */
export function columns() {
  const g = group(mesh(box(1.7, 0.08, 0.46), PAINT.walnut, 0, 0.04, 0));
  [0.42, 0.68, 0.56, 0.95, 1.25].forEach((h, i) => g.add(pillars(0.1, h, [[-0.64 + i * 0.32, 0.08, 0]], i === 4 ? PAINT.brass : PAINT.paper)));
  return g;
}

/** Price against value on a brass balance. */
export function scales() {
  const g = group(mesh(turned([[0, 0], [0.4, 0], [0.4, 0.05], [0.32, 0.09], [0.12, 0.13], [0.05, 0.2], [0.045, 0.6], [0.075, 0.66], [0.04, 0.72], [0.035, 1.28], [0.07, 1.34], [0.02, 1.42], [0, 1.5]], 32), PAINT.brass));
  const beam = mesh(curve([[-0.64, 0.05, 0], [-0.4, 0.07, 0], [0, 0, 0], [0.4, 0.07, 0], [0.64, 0.05, 0]], 0.024, 40), PAINT.brass, 0, 1.3, 0);
  beam.rotation.z = -0.13;
  g.add(beam);
  for (const [s, y] of [[-1, 0.52], [1, 0.36]] as const) {
    const top = { x: s * 0.63, y: 1.35 - s * 0.083, z: 0 };
    g.add(mesh(turned([[0, -0.07], [0.16, -0.055], [0.27, 0], [0.28, 0.015], [0.26, 0.012], [0, -0.05]], 30), PAINT.brass, top.x, y, 0));
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; g.add(mesh(rod(top, { x: top.x + Math.sin(a) * 0.27, y, z: Math.cos(a) * 0.27 }, 0.006, 5), PAINT.brass)); }
  }
  g.add(mesh(many(tube(0.13, 0.13, 0.045, 24), [[-0.63, 0.5, 0], [-0.63, 0.545, 0.01], [-0.62, 0.59, 0]]), PAINT.steel));
  const e = emblem(2); e.scale.setScalar(0.34); e.position.set(0.63, 0.31, 0); g.add(e);
  return g;
}

/** A seat on the exchange, the kind one had to buy to trade. */
export function chair() {
  const red = '#7c2f2a';
  const leg = turned([[0, 0], [0.03, 0], [0.024, 0.06], [0.036, 0.2], [0.026, 0.3], [0.04, 0.42], [0.04, 0.54], [0, 0.54]], 14);
  const g = group(mesh(many(leg, [[-0.27, 0, 0.25], [0.27, 0, 0.25], [-0.27, 0, -0.24], [0.27, 0, -0.24]]), PAINT.walnut), mesh(box(0.68, 0.08, 0.62), PAINT.walnut, 0, 0.56, 0), mesh(box(0.6, 0.12, 0.54, 0.05), red, 0, 0.64, 0.01, 'cloth'));
  const back = group(mesh(many(box(0.06, 0.92, 0.06), [[-0.3, 0.46, 0], [0.3, 0.46, 0]]), PAINT.walnut), mesh(box(0.7, 0.14, 0.07), PAINT.walnut, 0, 0.92, 0), mesh(box(0.5, 0.5, 0.09, 0.04), red, 0, 0.52, 0.015, 'cloth'), mesh(many(new THREE.SphereGeometry(0.014, 8, 6), Array.from({ length: 22 }, (_, i) => { const side = i < 8 ? 0 : i < 15 ? 1 : 2; return side === 0 ? [-0.21 + i * 0.06, 0.74, 0.062] : [side === 1 ? -0.23 : 0.23, 0.3 + ((i - 8) % 7) * 0.07, 0.062]; })), PAINT.brass), mesh(turned([[0, 0], [0.04, 0.02], [0.05, 0.07], [0, 0.11]], 14), PAINT.brass, 0, 0.99, 0));
  back.position.set(0, 0.58, -0.27); back.rotation.x = -0.12; g.add(back);
  for (const s of [-1, 1]) g.add(mesh(box(0.07, 0.045, 0.52), PAINT.walnut, s * 0.33, 0.88, -0.02), mesh(tube(0.022, 0.028, 0.28, 12), PAINT.walnut, s * 0.33, 0.73, 0.2));
  return g;
}

/** A warehouse and its receipt: the paper travels, the goods stay. That is where the ETF came from. */
export function warehouse() {
  const gable = new THREE.Shape([[-0.6, 0], [0.6, 0], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = group(mesh(new THREE.BoxGeometry(1.1, 0.72, 1.1), PAINT.brick, 0, 0.36, 0, 'planks'), mesh(new THREE.ExtrudeGeometry(gable, { depth: 1.1, bevelEnabled: false }), PAINT.brick, 0, 0.72, -0.55, 'planks'));
  for (const s of [-1, 1]) { const r = mesh(box(0.78, 0.04, 1.26), PAINT.ink, s * 0.32, 0.93, 0); r.rotation.z = -s * 0.565; g.add(r); }
  g.add(mesh(box(0.5, 0.52, 0.03), PAINT.oak, 0, 0.26, 0.56), mesh(many(new THREE.BoxGeometry(0.03, 0.66, 0.02), [[-0.12, 0.27, 0.58], [0.12, 0.27, 0.58]].map(([x, y, z]) => [x!, y!, z!, 0, 0])), PAINT.walnut), mesh(tube(0.1, 0.1, 0.03, 24).rotateX(Math.PI / 2), PAINT.glass, 0, 0.88, 0.56), mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 24), PAINT.paper, 0, 0.88, 0.57));
  const crate = (x: number, y: number, z: number, s: number) => g.add(mesh(box(s, s, s), PAINT.oak, x, y + s / 2, z), mesh(many(new THREE.BoxGeometry(s * 1.04, s * 0.12, s * 1.04), [[x, y + s * 0.1, z], [x, y + s * 0.9, z]]), PAINT.walnut));
  crate(-0.42, 0, 0.78, 0.24); crate(-0.38, 0.24, 0.76, 0.17);
  const paper = drawn(0.52, 0.68, (pen, w, h) => { pen.fillStyle = '#f3eee0'; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#50627a'; pen.lineWidth = 7; pen.strokeRect(14, 14, w - 28, h - 28); pen.fillStyle = '#50627a'; for (let i = 0; i < 6; i++) pen.fillRect(w * 0.16, h * (0.2 + i * 0.09), w * (i ? 0.68 - (i % 3) * 0.1 : 0.44), i ? 6 : 16); pen.fillStyle = '#9c3f31'; pen.beginPath(); pen.arc(w * 0.72, h * 0.82, w * 0.1, 0, 7); pen.fill(); });
  paper.position.set(0.78, 0.36, 0.72); paper.rotation.set(-0.12, -0.15, 0);
  g.add(paper, mesh(box(0.56, 0.72, 0.025), PAINT.walnut, 0.785, 0.36, 0.695));
  g.children.at(-1)!.rotation.set(-0.12, -0.15, 0);
  return g;
}

/** Businesses piled up over a lifetime: a mill, a railway, sweets. */
export function pile() {
  const g = group(mesh(box(1.3, 0.06, 0.9), PAINT.walnut, 0, 0.03, 0), mesh(new THREE.BoxGeometry(1.1, 0.5, 0.7), PAINT.brick, 0, 0.31, 0, 'facade'), mesh(box(1.18, 0.05, 0.78), PAINT.paper, 0, 0.585, 0), mesh(new THREE.BoxGeometry(0.72, 0.4, 0.52), PAINT.paper, -0.12, 0.81, 0, 'facade'), mesh(box(0.8, 0.05, 0.6), PAINT.plum, -0.12, 1.03, 0));
  g.add(mesh(turned([[0, 0], [0.09, 0], [0.065, 0.62], [0.085, 0.64], [0.085, 0.69], [0, 0.69]], 20), PAINT.brick, 0.43, 0.61, 0));
  const train = emblem(2); train.scale.setScalar(0.62); train.position.set(-0.12, 1.055, 0); g.add(train);
  return g;
}

/** A stainless steel rocket beside its launch tower. */
export function rocket() {
  const steel = paint(PAINT.steel, 'metal', { roughness: 0.3, metalness: 0.55 });
  const body = group(mesh(turned([[0, 0.5], [0.4, 0.5], [0.44, 0.56], [0.44, 3.1], [0.42, 3.5], [0.34, 3.9], [0.2, 4.25], [0.06, 4.45], [0, 4.48]], 48), steel), mesh(many(new THREE.TorusGeometry(0.442, 0.008, 5, 48).rotateX(Math.PI / 2), Array.from({ length: 9 }, (_, i) => [0, 0.75 + i * 0.29, 0])), PAINT.ink), mesh(tube(0.446, 0.446, 0.1), PAINT.ink, 0, 1.92, 0));
  const nozzle = turned([[0, 0.24], [0.05, 0.24], [0.055, 0.16], [0.11, 0], [0.095, 0], [0.04, 0.15]], 18);
  body.add(mesh(many(nozzle, [[0, 0.27, 0], ...turnedAround(6, 0.26, 0.27)]), PAINT.copper, 0, 0, 0, 'metal'));
  const flap = (w: number, h: number) => { const s = new THREE.Shape([[0, 0], [w, h * 0.12], [w, h * 0.62], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -0.02); };
  for (const s of [0, Math.PI]) { const low = mesh(flap(0.3, 0.75), PAINT.ink, 0, 2.1, 0), high = mesh(flap(0.22, 0.5), PAINT.ink, 0, 3.4, 0); low.position.x = Math.cos(s) * 0.42; high.position.x = Math.cos(s) * 0.36; low.rotation.y = high.rotation.y = s; body.add(low, high); }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const fin = mesh(box(0.2, 0.03, 0.22, 0.006), PAINT.steel, Math.sin(a) * 0.54, 1.78, Math.cos(a) * 0.54); fin.rotation.y = a; body.add(fin); }
  // Lattice tower with the two arms that catch it.
  const bars: THREE.BufferGeometry[] = [], w = 0.17, x0 = -0.86;
  const at = (i: number, y: number) => ({ x: x0 + (i % 3 ? w : -w), y, z: i < 2 ? w : -w });
  for (let c = 0; c < 4; c++) { bars.push(rod(at(c, 0), at(c, 4.6), 0.018, 6)); for (let n = 0; n < 11; n++) { const y = n * 0.418; bars.push(rod(at(c, y), at((c + 1) % 4, y), 0.01, 5), rod(at(c, y), at((c + 1) % 4, y + 0.418), 0.008, 5)); } }
  for (const z of [-0.5, 0.5]) bars.push(rod({ x: x0, y: 3.15, z: z * 0.4 }, { x: 0.35, y: 3.15, z }, 0.028, 8), rod({ x: x0, y: 3.45, z: z * 0.4 }, { x: -0.1, y: 3.17, z: z * 0.8 }, 0.012, 6));
  return group(body, mesh(join(bars), PAINT.ink));
}
