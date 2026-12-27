import * as THREE from 'three';
import { isDark } from '@/ui/theme';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Violet buys, yellow sells. Everything else stays out of those two colours. */
export const PAINT = {
  buy: '#5b21e6', sell: '#ffcf0d', ink: '#2c0f33', paper: '#fff0e8', step: '#ff9c86', stepLight: '#ffc7b6',
  plum: '#7d3c6b', teal: '#0c8a86', brick: '#d8432b', pink: '#ff6f9f', wood: '#8c4a3b', white: '#ffffff',
} as const;
export const COMPANY_PAINT = [PAINT.teal, PAINT.brick, PAINT.paper, PAINT.plum, PAINT.pink];

/** At night the page is almost ink, so ink objects turn lighter and page labels turn to paper. */
const NIGHT_INK = '#744b86';
let night = typeof document !== 'undefined' && isDark();
export const inkNow = () => (night ? NIGHT_INK : PAINT.ink);
export const setNight = (dark: boolean) => { night = dark; };

/** Repaints what depends on the theme inside one scene. */
export function retheme(scene: THREE.Scene) {
  scene.traverse((o) => {
    (o.userData.retheme as (() => void) | undefined)?.();
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[]) {
      if (m.userData.ink) (m as THREE.MeshStandardMaterial).color.set(inkNow());
      if (m.userData.shadow) m.opacity = shadowNow();
    }
  });
}
const shadowNow = () => (night ? 0.5 : 0.2);

export function paint(color: string, roughness = 0.62, metalness = 0) {
  const ink = color === PAINT.ink;
  const m = new THREE.MeshStandardMaterial({ color: ink ? inkNow() : color, roughness, metalness });
  m.userData.ink = ink;
  return m;
}

export function mesh(geometry: THREE.BufferGeometry, color: string | THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, typeof color === 'string' ? paint(color) : color);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const tube = (top: number, bottom: number, h: number, sides = 40) => new THREE.CylinderGeometry(top, bottom, h, sides);

export const fontsReady = () => Promise.all([
  document.fonts.load('900 80px "Big Shoulders Variable"', '0123 Añ'),
]).catch(() => undefined);

/** Sun, sky and a floor that only shows shadows. */
export function light(scene: THREE.Scene, reach: number, floor: number | null = 0) {
  const sun = new THREE.DirectionalLight('#fff4e6', 2.5);
  sun.position.set(-reach * 0.7, reach * 1.6, reach * 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#ff9c86', 0.9));
  if (floor !== null) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(reach * 8, reach * 8), new THREE.ShadowMaterial({ color: '#1d0823', opacity: shadowNow() }));
    ground.material.userData.shadow = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = floor;
    ground.receiveShadow = true;
    scene.add(ground);
  }
}

export interface Sign { object: THREE.Mesh; write(text: string): void }

/** Text painted on a flat plate. Use the colour 'page' when it stands on the page itself and not on an object. */
export function sign(text: string, width: number, height: number, color: string = PAINT.ink, back?: string): Sign {
  const canvas = document.createElement('canvas');
  canvas.height = 160;
  canvas.width = Math.round((160 * width) / height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const pen = canvas.getContext('2d')!;
  let shown: string | null = null;
  const write = (next: string, again = false) => {
    if (next === shown && !again) return;
    shown = next;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    if (back) { pen.fillStyle = back === PAINT.ink ? inkNow() : back; pen.fillRect(0, 0, canvas.width, canvas.height); }
    pen.fillStyle = color === 'page' ? (night ? PAINT.paper : PAINT.ink) : color;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    let size = 140;
    do pen.font = `850 ${size}px "Big Shoulders Variable", Impact, sans-serif`;
    while (pen.measureText(next).width > canvas.width * 0.92 && (size -= 6) > 30);
    pen.fillText(next, canvas.width / 2, canvas.height / 2 + size * 0.05);
    texture.needsUpdate = true;
  };
  write(text);
  const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: !back, toneMapped: false }));
  if (color === 'page' || back === PAINT.ink) object.userData.retheme = () => write(shown ?? '', true);
  return { object, write };
}

export const flat = (s: Sign, x: number, y: number, z: number) => {
  s.object.rotation.x = -Math.PI / 2;
  s.object.position.set(x, y, z);
  return s.object;
};

/** Distance from the centre to the side of an octagon whose flat faces sit at `apothem`. */
export function octagonRadius(angle: number, apothem: number) {
  const slice = Math.PI / 4;
  const local = ((((angle + slice / 2) % slice) + slice) % slice) - slice / 2;
  return apothem / Math.cos(local);
}

/** An eight-sided ring lying on the floor. Without an inner radius it is a full plate. */
export function octagon(outer: number, height: number, inner = 0) {
  const ring = (a: number, path: THREE.Path) => {
    const r = a / Math.cos(Math.PI / 8);
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI / 8 + (i * Math.PI) / 4;
      if (i) path.lineTo(Math.cos(t) * r, Math.sin(t) * r); else path.moveTo(Math.cos(t) * r, Math.sin(t) * r);
    }
  };
  const shape = new THREE.Shape();
  ring(outer, shape);
  if (inner) { const hole = new THREE.Path(); ring(inner, hole); shape.holes.push(hole); }
  const bevel = Math.min(0.035, height / 4);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height - bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, steps: 1 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/* ---------- People ---------- */

export type Pose = 'buy' | 'sell' | 'calm';
const SKIN = ['#f3c6a0', '#c98a5e', '#8a5636', '#e8b08a', '#5c3826'];

const tint = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color), n = g.attributes.position!.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
};
/** A capsule that runs from one point to another. */
function limb(from: [number, number, number], to: [number, number, number], radius: number) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  const g = new THREE.CapsuleGeometry(radius, d.length(), 4, 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** Traders call with their hands: palm towards the face to buy, palm out to sell. */
function figure(pose: Pose) {
  const cloth = [
    tint(limb([-0.05, 0.03, 0], [-0.05, 0.24, 0], 0.038), '#33203a'),
    tint(limb([0.05, 0.03, 0], [0.05, 0.24, 0], 0.038), '#33203a'),
    tint(tube(0.085, 0.145, 0.27, 14).translate(0, 0.36, 0), '#ffffff'),
    tint(new THREE.SphereGeometry(0.085, 14, 8).translate(0, 0.492, 0), '#ffffff'),
  ];
  const skin = [
    tint(new THREE.SphereGeometry(0.088, 16, 12).translate(0, 0.63, 0), '#ffffff'),
    tint(new THREE.SphereGeometry(0.095, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.48).rotateX(-0.5).translate(0, 0.64, -0.008), '#3a2620'),
  ];
  const palm = (x: number, y: number, z: number, tilt = 0) => skin.push(tint(new THREE.SphereGeometry(1, 10, 8).scale(0.036, 0.05, 0.02).rotateX(tilt).translate(x, y, z), '#ffffff'));
  const arm = (...points: [number, number, number][]) => points.slice(1).forEach((p, i) => cloth.push(tint(limb(points[i]!, p, 0.031), '#ffffff')));
  if (pose === 'buy') {
    arm([0.1, 0.48, 0], [0.19, 0.58, 0.05], [0.16, 0.76, 0.03]);
    palm(0.155, 0.85, 0.02, -0.15);
    arm([-0.1, 0.48, 0], [-0.17, 0.34, 0.03]);
    palm(-0.18, 0.28, 0.035);
  } else if (pose === 'sell') {
    for (const s of [-1, 1]) {
      arm([s * 0.1, 0.48, 0], [s * 0.14, 0.45, 0.12], [s * 0.12, 0.53, 0.23]);
      palm(s * 0.12, 0.61, 0.25, 0.15);
    }
  } else {
    for (const s of [-1, 1]) {
      arm([s * 0.1, 0.48, 0], [s * 0.165, 0.32, 0.02]);
      palm(s * 0.17, 0.26, 0.025);
    }
  }
  return { cloth: mergeGeometries(cloth)!, skin: mergeGeometries(skin)! };
}

export interface Person { x: number; y: number; z: number; face: number; scale: number; pose: Pose; color?: string; skin?: string }

/** Many people drawn in six calls. Call `put` for each one, then `done`. */
export class Crowd {
  private readonly bodies = {} as Record<Pose, { cloth: THREE.InstancedMesh; skin: THREE.InstancedMesh; used: number }>;
  private readonly spot = new THREE.Object3D();
  private readonly shade = new THREE.Color();

  constructor(parent: THREE.Object3D, capacity: number) {
    const material = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    for (const pose of ['buy', 'sell', 'calm'] as const) {
      const g = figure(pose);
      const make = (geometry: THREE.BufferGeometry) => {
        const m = new THREE.InstancedMesh(geometry, material(), capacity);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.count = 0;
        m.setColorAt(0, this.shade.set('#ffffff'));
        parent.add(m);
        return m;
      };
      this.bodies[pose] = { cloth: make(g.cloth), skin: make(g.skin), used: 0 };
    }
  }

  /** `who` keeps the same face for the same person. */
  put(p: Person, who: number) {
    if (p.scale < 0.01) return;
    const body = this.bodies[p.pose], i = body.used++;
    this.spot.position.set(p.x, p.y, p.z);
    this.spot.rotation.y = p.face;
    this.spot.scale.setScalar(p.scale);
    this.spot.updateMatrix();
    body.cloth.setMatrixAt(i, this.spot.matrix);
    body.skin.setMatrixAt(i, this.spot.matrix);
    body.cloth.setColorAt(i, this.shade.set(p.color === PAINT.ink ? inkNow() : p.color ?? (p.pose === 'buy' ? PAINT.buy : p.pose === 'sell' ? PAINT.sell : PAINT.paper)));
    body.skin.setColorAt(i, this.shade.set(p.skin ?? SKIN[(who * 7) % SKIN.length]!));
  }

  done() {
    for (const body of Object.values(this.bodies)) {
      for (const m of [body.cloth, body.skin]) {
        m.count = body.used;
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor!.needsUpdate = true;
      }
      body.used = 0;
    }
  }
}

/** Repeatable scatter, so nothing jumps between visits. */
export const noise = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
