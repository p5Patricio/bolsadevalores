import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkNow, paint, PAINT } from './materials';

export type Pose = 'buy' | 'sell' | 'calm';
export type Hat = 'brim' | 'tricorn' | 'bowler';
const SKIN = ['#e9bd9b', '#c08a62', '#85563a', '#dda684', '#5a3a29'];
const HAIR = ['#2a1d17', '#4a3224', '#7a7672', '#1a1716', '#8a6440'];
type P3 = [number, number, number];

const tint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color), n = g.attributes.position!.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
/** A limb that gets thinner from one point to the other. */
function limb(from: P3, to: P3, thick: number, thin: number, sides = 8) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), l = d.length();
  const g = new THREE.LatheGeometry([[0, -thick * 0.8], [thick * 0.75, -thick * 0.5], [thick, 0], [thin, l], [thin * 0.7, l + thin * 0.55], [0, l + thin * 0.75]].map(([x, y]) => new THREE.Vector2(x, y)), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(...from);
}
const lathe = (points: [number, number][], sides = 14) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);
const block = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z);

/**
 * People at the proportions of an architect's scale figure, seven and a half heads tall.
 * Traders really wore coloured jackets, and called with their hands: palm in to buy, palm out to sell.
 */
function figure(pose: Pose) {
  const jacket: THREE.BufferGeometry[] = [], fixed: THREE.BufferGeometry[] = [], skin: THREE.BufferGeometry[] = [];
  const wear = (g: THREE.BufferGeometry, color = '#ffffff') => jacket.push(tint(g, color));
  const keep = (g: THREE.BufferGeometry, color: string) => fixed.push(tint(g, color));
  const bare = (g: THREE.BufferGeometry) => skin.push(tint(g, '#ffffff'));

  for (const s of [-1, 1]) {
    keep(limb([s * 0.042, 0.4, 0], [s * 0.05, 0.045, s * 0.012], 0.047, 0.027), '#2b3236');
    keep(new THREE.SphereGeometry(1, 8, 6).scale(0.026, 0.021, 0.055).translate(s * 0.052, 0.02, s * 0.012 + 0.022), '#17181a');
  }
  // Jacket: flared hem, waist, chest and sloping shoulders, flattened front to back.
  wear(lathe([[0.0, 0.352], [0.094, 0.352], [0.097, 0.36], [0.086, 0.45], [0.082, 0.49], [0.094, 0.58], [0.098, 0.63], [0.08, 0.672], [0.04, 0.692], [0.024, 0.698]], 16).scale(1, 1, 0.64));
  // Shirt, tie and lapels.
  keep(new THREE.ConeGeometry(0.031, 0.17, 3).rotateY(Math.PI).rotateX(Math.PI).scale(1, 1, 0.42).translate(0, 0.607, 0.05), '#f4f2ec');
  keep(block(0.013, 0.12, 0.006, 0, 0.615, 0.068, -0.05), '#3a2530');
  for (const s of [-1, 1]) wear(block(0.026, 0.145, 0.007, s * 0.028, 0.607, 0.063, -0.05, s * 0.2), '#c9c9c9');
  keep(lathe([[0.03, 0.682], [0.034, 0.69], [0.027, 0.712]], 10), '#f4f2ec');
  for (const y of [0.5, 0.455]) keep(new THREE.SphereGeometry(0.0055, 5, 4).translate(0, y, 0.056), '#22262a');
  if (pose !== 'calm') keep(block(0.036, 0.024, 0.005, -0.048, 0.565, 0.061, 0, 0), '#f7f5ef');
  // Neck, head with a jaw and a nose, ears.
  bare(new THREE.CylinderGeometry(0.021, 0.024, 0.05, 8).translate(0, 0.715, 0.002));
  bare(new THREE.SphereGeometry(1, 14, 11).scale(0.044, 0.056, 0.05).translate(0, 0.785, 0.004));
  bare(new THREE.SphereGeometry(1, 10, 7).scale(0.032, 0.03, 0.034).translate(0, 0.756, 0.014));
  bare(new THREE.ConeGeometry(0.008, 0.02, 4).rotateX(-0.35).translate(0, 0.782, 0.055));
  for (const s of [-1, 1]) bare(new THREE.SphereGeometry(1, 6, 5).scale(0.006, 0.012, 0.009).translate(s * 0.044, 0.782, 0.002));

  const arm = (shoulder: P3, elbow: P3, wrist: P3, tilt: number, fingersUp: boolean) => {
    wear(limb(shoulder, elbow, 0.031, 0.024));
    wear(limb(elbow, wrist, 0.025, 0.02));
    const dir = new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow)).normalize();
    const at = (d: number) => new THREE.Vector3(...wrist).addScaledVector(dir, d);
    keep(new THREE.CylinderGeometry(0.0185, 0.0185, 0.012, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).translate(...at(0.018).toArray()), '#f4f2ec');
    const h = at(0.043);
    bare(new THREE.SphereGeometry(1, 8, 6).scale(0.019, 0.026, 0.011).rotateX(tilt).translate(h.x, h.y, h.z));
    if (fingersUp) for (let i = 0; i < 4; i++) bare(new THREE.CapsuleGeometry(0.0046, 0.026, 2, 5).rotateZ((1.5 - i) * 0.13).translate(h.x + (i - 1.5) * 0.0105, h.y + 0.034, h.z - Math.sin(tilt) * 0.02));
  };
  if (pose === 'buy') {
    arm([0.088, 0.652, 0], [0.15, 0.74, 0.03], [0.128, 0.875, 0.035], 0.15, true);
    arm([-0.088, 0.652, 0], [-0.125, 0.52, 0.01], [-0.108, 0.41, 0.045], 0, false);
  } else if (pose === 'sell') {
    for (const s of [-1, 1]) arm([s * 0.088, 0.652, 0], [s * 0.125, 0.575, 0.085], [s * 0.105, 0.665, 0.17], -0.25, true);
  } else {
    arm([0.088, 0.652, 0], [0.122, 0.525, -0.012], [0.112, 0.405, 0.03], 0, false);
    arm([-0.088, 0.652, 0], [-0.122, 0.525, -0.012], [-0.112, 0.405, 0.03], 0, false);
  }
  return { jacket: mergeGeometries(jacket.map(plain))!, fixed: mergeGeometries(fixed.map(plain))!, skin: mergeGeometries(skin.map(plain))! };
}
/** Merging needs the same attributes everywhere. */
const plain = (g: THREE.BufferGeometry) => { const n = g.index ? g : g; n.deleteAttribute('uv'); return n; };

const cap = (cut: number) => new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * cut);
const HEADWEAR = {
  short: () => [cap(0.5).scale(0.0475, 0.05, 0.053).rotateX(-0.42).translate(0, 0.795, -0.002)],
  parted: () => [cap(0.52).scale(0.049, 0.054, 0.054).rotateX(-0.36).rotateZ(0.12).translate(0.002, 0.796, -0.002), new THREE.SphereGeometry(1, 8, 6).scale(0.02, 0.013, 0.026).translate(0.014, 0.838, 0.028)],
  long: () => [cap(0.5).scale(0.05, 0.054, 0.055).rotateX(-0.42).translate(0, 0.796, -0.002), new THREE.SphereGeometry(1, 12, 8).scale(0.05, 0.062, 0.034).translate(0, 0.752, -0.026)],
  bun: () => [cap(0.5).scale(0.048, 0.051, 0.054).rotateX(-0.46).translate(0, 0.795, -0.002), new THREE.SphereGeometry(0.02, 8, 6).translate(0, 0.812, -0.056)],
  brim: () => [lathe([[0, 0.89], [0.032, 0.888], [0.04, 0.88], [0.046, 0.825], [0.09, 0.814], [0.094, 0.81], [0.046, 0.812]], 18)],
  bowler: () => [lathe([[0, 0.868], [0.026, 0.862], [0.045, 0.84], [0.05, 0.815], [0.066, 0.814], [0.07, 0.82], [0.068, 0.808], [0.05, 0.806]], 18)],
  tricorn: () => {
    const g = new THREE.CylinderGeometry(0.082, 0.058, 0.03, 24, 1, true), at = g.attributes.position!;
    for (let i = 0; i < at.count; i++) { const a = Math.atan2(at.getX(i), at.getZ(i)), k = 0.82 + 0.3 * Math.max(0, Math.cos(a * 3)); at.setXYZ(i, at.getX(i) * k, at.getY(i) + 0.824, at.getZ(i) * k); }
    return [g, cap(0.5).scale(0.046, 0.045, 0.05).translate(0, 0.815, 0)];
  },
};
type Style = keyof typeof HEADWEAR;
const STYLES = Object.keys(HEADWEAR) as Style[];
const MODERN: Style[] = ['short', 'parted', 'long', 'short', 'bun', 'parted', 'long'];

export interface Person { x: number; y: number; z: number; face: number; scale: number; pose: Pose; color?: string; skin?: string; hat?: Hat; hair?: Style; hairColor?: string }
interface Batch { mesh: THREE.InstancedMesh; used: number }

/** Many people in a handful of draw calls. Call `put` for each one, then `done`. */
export class Crowd {
  private readonly bodies = {} as Record<Pose, { jacket: Batch; fixed: Batch; skin: Batch }>;
  private readonly heads = {} as Record<Style, Batch>;
  private readonly spot = new THREE.Object3D();
  private readonly shade = new THREE.Color();

  constructor(parent: THREE.Object3D, private readonly capacity: number) {
    const make = (geometry: THREE.BufferGeometry, cloth: boolean): Batch => {
      geometry.computeVertexNormals();
      const mesh = new THREE.InstancedMesh(geometry, paint('#ffffff', cloth ? 'cloth' : 'plain', { vertexColors: true, side: THREE.DoubleSide, roughness: cloth ? 0.88 : 0.62 }), capacity);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.setColorAt(0, this.shade.set('#ffffff'));
      parent.add(mesh);
      return { mesh, used: 0 };
    };
    for (const pose of ['buy', 'sell', 'calm'] as const) {
      const g = figure(pose);
      this.bodies[pose] = { jacket: make(g.jacket, true), fixed: make(g.fixed, true), skin: make(g.skin, false) };
    }
    for (const style of STYLES) this.heads[style] = make(mergeGeometries(HEADWEAR[style]().map((g) => tint(plain(g), '#ffffff')))!, true);
  }

  private add(batch: Batch, color: string) {
    if (batch.used >= this.capacity) return;
    batch.mesh.setMatrixAt(batch.used, this.spot.matrix);
    batch.mesh.setColorAt(batch.used++, this.shade.set(color));
  }

  /** `who` keeps the same face for the same person. */
  put(p: Person, who: number) {
    if (p.scale < 0.01) return;
    this.spot.position.set(p.x, p.y, p.z);
    this.spot.rotation.y = p.face;
    this.spot.scale.setScalar(p.scale);
    this.spot.updateMatrix();
    const body = this.bodies[p.pose];
    this.add(body.jacket, p.color === PAINT.ink ? inkNow() : p.color ?? (p.pose === 'buy' ? PAINT.buy : p.pose === 'sell' ? PAINT.sell : '#5d6b70'));
    this.add(body.fixed, '#ffffff');
    this.add(body.skin, p.skin ?? SKIN[(who * 7) % SKIN.length]!);
    if (p.hat) this.add(this.heads[p.hat], '#2a2624');
    else this.add(this.heads[p.hair ?? MODERN[(who * 5) % MODERN.length]!], p.hairColor ?? HAIR[(who * 3) % HAIR.length]!);
  }

  done() {
    const all = [...Object.values(this.bodies).flatMap((b) => Object.values(b)), ...Object.values(this.heads)];
    for (const b of all) {
      b.mesh.count = b.used;
      b.mesh.visible = b.used > 0;
      b.mesh.instanceMatrix.needsUpdate = true;
      b.mesh.instanceColor!.needsUpdate = true;
      b.used = 0;
    }
  }
}
