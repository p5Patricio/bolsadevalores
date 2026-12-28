import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkNow, isNight, paint, PAINT, pageInk, shadowNow, type Kind } from './materials';

export { COMPANY_PAINT, inkNow, isNight, paint, PAINT, retheme, setNight } from './materials';
export { Crowd, type Hat, type Person, type Pose } from './people';

export function mesh(geometry: THREE.BufferGeometry, color: string | THREE.Material, x = 0, y = 0, z = 0, kind?: Kind) {
  const m = new THREE.Mesh(geometry, typeof color === 'string' ? paint(color, kind) : color);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const group = (...parts: THREE.Object3D[]) => { const g = new THREE.Group(); if (parts.length) g.add(...parts); return g; };

/** Real edges are never sharp: a fine bevel catches the light. */
export const box = (w: number, h: number, d: number, bevel = 0.022) => {
  const r = Math.min(bevel, Math.min(w, h, d) * 0.24);
  return r < 0.004 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, r);
};
/** A turned piece. Points go from the bottom up; each corner is doubled so edges stay crisp. */
export function turned(points: [radius: number, y: number][], sides = 40) {
  const out: THREE.Vector2[] = [];
  points.forEach(([r, y], i) => {
    const p = new THREE.Vector2(r, y), before = points[i - 1], after = points[i + 1];
    const near = (q: [number, number]) => { const d = new THREE.Vector2(q[0] - r, q[1] - y), l = d.length() || 1; return p.clone().addScaledVector(d, Math.min(0.012, l * 0.3) / l); };
    if (before) out.push(near(before));
    out.push(p);
    if (after) out.push(near(after));
  });
  return new THREE.LatheGeometry(out, sides);
}
export const tube = (top: number, bottom: number, h: number, sides = 40) => {
  const b = Math.min(0.02, h * 0.2, Math.min(top, bottom) * 0.25);
  return turned([[0, -h / 2], [bottom - b, -h / 2], [bottom, -h / 2 + b], [top, h / 2 - b], [top - b, h / 2], [0, h / 2]], sides);
};
/** Repeats one shape at many places as a single object. Each place is x, y, z and a turn around the vertical. */
export function many(geometry: THREE.BufferGeometry, places: [x: number, y: number, z: number, turn?: number, tilt?: number][]) {
  return mergeGeometries(places.map(([x, y, z, turn = 0, tilt = 0]) => geometry.clone().rotateX(tilt).rotateY(turn).translate(x, y, z)))!;
}
export const join = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;
/** A bar between two points. */
export function rod(from: THREE.Vector3Like, to: THREE.Vector3Like, radius: number, sides = 8) {
  const a = new THREE.Vector3().copy(from), d = new THREE.Vector3().copy(to).sub(a), l = d.length();
  return new THREE.CylinderGeometry(radius, radius, l, sides).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z);
}

export const FONT = '"Schibsted Grotesk Variable", system-ui, sans-serif';
export const fontsReady = () => Promise.all([
  document.fonts.load(`700 80px ${FONT}`, '0123 Añ'),
]).catch(() => undefined);

/** Studio light: a warm key, a cool rim from behind, and a floor that only shows shadows. */
export function light(scene: THREE.Scene, reach: number, floor: number | null = 0) {
  const sun = new THREE.DirectionalLight('#fff1de');
  sun.position.set(-reach * 0.75, reach * 1.5, reach * 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  const rim = new THREE.DirectionalLight('#cfe0ff');
  rim.position.set(reach, reach * 0.8, -reach);
  const sky = new THREE.HemisphereLight('#ffffff', '#a9a08f');
  const set = () => { sun.intensity = isNight() ? 1.75 : 2.05; rim.intensity = isNight() ? 0.9 : 0.5; sky.intensity = isNight() ? 0.2 : 0.3; };
  set();
  scene.userData.retheme = set;
  scene.add(sun, rim, sky);
  if (floor !== null) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(reach * 8, reach * 8), new THREE.ShadowMaterial({ color: '#050b0a', opacity: shadowNow() }));
    ground.material.userData.shadow = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = floor;
    ground.receiveShadow = true;
    scene.add(ground);
  }
}

export interface Sign { object: THREE.Mesh; write(text: string): void }

/** Text painted on a flat plate. Use the colour 'page' when it stands on the page itself and not on an object. */
export function sign(text: string, width: number, height: number, color: string = '#1d2927', back?: string): Sign {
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
    if (back) { pen.fillStyle = back; pen.fillRect(0, 0, canvas.width, canvas.height); }
    pen.fillStyle = color === 'page' ? pageInk() : color === PAINT.ink ? inkNow() : color;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    let size = 118;
    do pen.font = `650 ${size}px ${FONT}`;
    while (pen.measureText(next).width > canvas.width * 0.92 && (size -= 4) > 30);
    pen.fillText(next, canvas.width / 2, canvas.height / 2 + size * 0.05);
    texture.needsUpdate = true;
  };
  write(text);
  const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: !back, toneMapped: false }));
  if (color === 'page') object.userData.retheme = () => write(shown ?? '', true);
  return { object, write };
}

export const flat = (s: Sign, x: number, y: number, z: number) => {
  s.object.rotation.x = -Math.PI / 2;
  s.object.position.set(x, y, z);
  return s.object;
};

/** A picture drawn once with a 2D pen: certificates, screens, clock faces. */
export function drawn(width: number, height: number, draw: (pen: CanvasRenderingContext2D, w: number, h: number) => void, glow = 0) {
  const canvas = document.createElement('canvas');
  const k = 512 / Math.max(width, height);
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  draw(canvas.getContext('2d')!, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial(glow ? { color: '#000000', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow, roughness: 0.25 } : { map, roughness: 0.85 });
  return new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(new THREE.PlaneGeometry(width, height), m);
}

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
  const bevel = Math.min(0.022, height / 4);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, steps: 1 });
  g.rotateX(-Math.PI / 2).translate(0, bevel, 0);
  return g;
}

/** Eight-sided tiers of walnut with stone treads and a brass line on every edge. Returns one tread paint per tier. */
export function tiers(count: number, core: number, width: number, rise: number, lip = 0.05) {
  const g = new THREE.Group(), treads: THREE.MeshStandardMaterial[] = [];
  const thick = Math.min(0.07, rise * 0.3);
  for (let i = 0; i < count; i++) {
    const inner = core + i * width, top = (i + 1) * rise, last = i === count - 1;
    const tread = paint(i % 2 ? PAINT.stone : PAINT.paper, 'stone');
    treads.push(tread);
    g.add(mesh(octagon(inner + width + 0.02, top - thick, inner), PAINT.walnut));
    g.add(mesh(octagon(inner + width + (last ? lip : 0.01), thick, inner - lip), tread, 0, top - thick, 0));
    g.add(mesh(octagon(inner - lip + 0.045, 0.012, inner - lip + 0.02), PAINT.brass, 0, top - 0.004, 0));
  }
  return { group: g, treads };
}

/** Brass rail with turned posts along an octagon. `open` leaves out the sides you name. */
export function rail(apothem: number, base: number, height: number, open: number[] = []) {
  const posts: [number, number, number][] = [], bars: THREE.BufferGeometry[] = [];
  const corner = (i: number) => { const a = Math.PI / 8 + (i * Math.PI) / 4, r = apothem / Math.cos(Math.PI / 8); return new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r); };
  for (let side = 0; side < 8; side++) {
    if (open.includes(side)) continue;
    const a = corner(side - 1), b = corner(side);
    for (let n = 0; n <= 4; n++) { const p = a.clone().lerp(b, n / 4); posts.push([p.x, base, p.z]); }
    for (const [h, r] of [[1, 0.026], [0.55, 0.013]] as const) bars.push(rod({ x: a.x, y: base + height * h, z: a.z }, { x: b.x, y: base + height * h, z: b.z }, r));
  }
  const post = turned([[0, 0], [0.045, 0], [0.045, 0.03], [0.018, 0.05], [0.018, height - 0.03], [0.034, height], [0.034, height + 0.03], [0, height + 0.06]], 10);
  return group(mesh(many(post, posts), PAINT.brass), mesh(mergeGeometries(bars)!, PAINT.brass));
}

/** Pilasters and mouldings that dress the outside of an eight-sided wall. */
export function panelling(apothem: number, height: number, perSide = 4) {
  const places: [number, number, number, number][] = [];
  const side = 2 * apothem * Math.tan(Math.PI / 8);
  for (let s = 0; s < 8; s++) for (let n = 0; n < perSide; n++) {
    const a = (s * Math.PI) / 4, along = ((n + 0.5) / perSide - 0.5) * side;
    places.push([Math.sin(a) * apothem + Math.cos(a) * along, height / 2, Math.cos(a) * apothem - Math.sin(a) * along, a]);
  }
  const wide = side / perSide;
  return group(
    mesh(many(box(wide * 0.76, height * 0.6, 0.05, 0.02), places), PAINT.oak),
    mesh(octagon(apothem + 0.07, Math.min(0.16, height * 0.12), apothem - 0.05), PAINT.ink),
    mesh(octagon(apothem + 0.045, 0.03, apothem - 0.05), PAINT.brass, 0, height * 0.88, 0),
  );
}

/** Repeatable scatter, so nothing jumps between visits. */
export const noise = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
