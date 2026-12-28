import * as THREE from 'three';
import { isDark } from '@/ui/theme';

/**
 * The scenes look like an architect's model: limestone, walnut, brass and lacquer.
 * Blue buys and amber sells. Nothing else may use those two.
 */
export const PAINT = {
  buy: '#1f5fe0', sell: '#e2971c', ink: '#263331', paper: '#ece8df', stone: '#d5d0c4', stoneDark: '#aaa598',
  walnut: '#7a4e31', oak: '#a97c50', brass: '#c9a25a', steel: '#b4bec0', glass: '#1d3038',
  teal: '#3d7f78', brick: '#94493a', plum: '#50627a', copper: '#b57a56', white: '#ffffff', leaf: '#5d7a48',
} as const;
export const COMPANY_PAINT = [PAINT.teal, PAINT.brick, PAINT.paper, PAINT.plum, PAINT.copper];

export type Kind = 'plain' | 'stone' | 'wood' | 'post' | 'metal' | 'cloth' | 'facade' | 'strata' | 'planks';
const KIND: Record<string, Kind> = {
  [PAINT.paper]: 'stone', [PAINT.stone]: 'stone', [PAINT.stoneDark]: 'stone',
  [PAINT.walnut]: 'wood', [PAINT.oak]: 'wood', [PAINT.brass]: 'metal', [PAINT.steel]: 'metal',
};
const SURFACE: Record<Kind, [roughness: number, metalness: number]> = {
  plain: [0.48, 0], stone: [0.82, 0], wood: [0.5, 0], post: [0.5, 0], metal: [0.3, 0.92], cloth: [0.9, 0], facade: [0.6, 0], strata: [0.88, 0], planks: [0.62, 0],
};

const NOISE = /* glsl */ `
varying vec3 vSpot;
varying vec3 vSide;
uniform float uSeed;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.0) * 0.29 + vn(p * 4.3 + 3.0) * 0.16; }
/** A soft line at every whole number, as wide as \`w\`, that fades out when it is too small to draw. */
float seam(float x, float w) { float d = abs(fract(x + 0.5) - 0.5), a = fwidth(x); return (1.0 - smoothstep(w, w + a * 1.5, d)) * (1.0 - smoothstep(0.35, 0.8, a)); }
`;
/** Each one changes \`c\` (colour) and \`r\` (roughness) from the real position on the object, so cut faces show the inside. */
const GRAIN: Record<Kind, string> = {
  plain: 'r += (vn(p * 9.0) - 0.5) * 0.12;',
  stone: 'float v = fbm(p * vec3(1.6, 6.0, 1.6)); c *= 0.86 + 0.2 * v; c *= 1.0 - 0.1 * smoothstep(0.5, 0.52, 1.0 - abs(fbm(p * 1.7 + 5.0) - 0.5) * 30.0); c *= 0.97 + 0.06 * vn(p * 60.0);',
  wood: 'vec3 q = p * vec3(0.7, 8.0, 5.0); float g = fbm(q + 1.6 * fbm(p * vec3(0.5, 2.0, 1.3))); c *= 0.62 + 0.72 * g; c *= 0.93 + 0.12 * vn(p * vec3(3.0, 70.0, 45.0)); r += 0.22 * (0.5 - g);',
  post: 'float g = fbm(p * vec3(9.0, 0.8, 9.0) + 1.4 * fbm(p * vec3(2.0, 0.5, 2.0))); c *= 0.62 + 0.72 * g; r += 0.2 * (0.5 - g);',
  metal: 'r += 0.2 * (vn(p * vec3(3.0, 46.0, 3.0)) - 0.4) + 0.12 * fbm(p * 2.0); c *= 0.92 + 0.12 * fbm(p * 3.0);',
  cloth: 'c *= 0.9 + 0.16 * vn(p * 90.0);',
  facade: `float up = vSpot.y / 0.2, side = step(abs(vSide.y), 0.5);
    float along = abs(vSide.x) > 0.02 && abs(vSide.z) > 0.02 ? atan(vSpot.x, vSpot.z) * length(vSpot.xz) : (abs(vSide.x) > 0.5 ? vSpot.z : vSpot.x);
    float a = fwidth(along) * 1.2 / 0.15, b = fwidth(up) * 1.2; vec2 f = vec2(fract(along / 0.15), fract(up));
    float pane = smoothstep(0.16, 0.16 + a, f.x) * (1.0 - smoothstep(0.84 - a, 0.84, f.x)) * smoothstep(0.26, 0.26 + b, f.y) * (1.0 - smoothstep(0.86 - b, 0.86, f.y)) * side;
    pane = mix(pane, 0.42 * side, smoothstep(0.3, 0.9, max(a, b)));
    float lit = step(0.86, h31(vec3(floor(along / 0.15), floor(up), uSeed)));
    c = mix(c * (0.94 + 0.1 * vn(p * 5.0)), mix(c * 0.2 + vec3(0.012, 0.02, 0.026), vec3(0.9, 0.66, 0.34), lit * 0.55), pane * 0.88); r = mix(r, 0.12, pane);`,
  strata: 'float w = p.y * 1.7 + 1.1 * fbm(p * vec3(0.28, 0.3, 0.7)) + 0.12 * fbm(p * 3.0); float n = floor(w), t = smoothstep(0.75, 1.0, fract(w)); float k = mix(h31(vec3(n, 2.0, 5.0)), h31(vec3(n + 1.0, 2.0, 5.0)), t); c = mix(c, c * vec3(0.72, 0.78, 0.84), k); c *= 0.84 + 0.3 * k; c *= 0.8 + 0.4 * fbm(p * vec3(2.5, 5.0, 3.5)); c *= 0.93 + 0.14 * vn(p * vec3(16.0, 24.0, 16.0));',
  planks: 'float g = fbm(p * vec3(1.2, 9.0, 3.0)); c *= 0.66 + 0.6 * g; c *= 1.0 - 0.55 * seam(p.y / 0.105, 0.06); c *= 0.9 + 0.18 * h31(vec3(floor(p.y / 0.105), floor(p.x / 0.8 + h31(vec3(floor(p.y / 0.105)))), 1.0));',
};

/** At night the page is almost ink, so ink objects turn lighter and page labels turn to paper. */
const NIGHT_INK = '#40524f';
let night = typeof document !== 'undefined' && isDark();
export const isNight = () => night;
export const inkNow = () => (night ? NIGHT_INK : PAINT.ink);
export const pageInk = () => (night ? '#e6ecea' : '#14211f');
export const shadowNow = () => (night ? 0.55 : 0.24);
export const setNight = (dark: boolean) => { night = dark; };

/** Repaints what depends on the theme inside one scene. */
export function retheme(scene: THREE.Scene) {
  scene.environmentIntensity = night ? 0.34 : 0.46;
  scene.traverse((o) => {
    (o.userData.retheme as (() => void) | undefined)?.();
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[]) {
      if (m.userData.ink) (m as THREE.MeshStandardMaterial).color.set(inkNow());
      if (m.userData.shadow) m.opacity = shadowNow();
    }
  });
}

let seeds = 0;
export function paint(color: string, kind: Kind = KIND[color] ?? 'plain', extra: THREE.MeshStandardMaterialParameters = {}) {
  const ink = color === PAINT.ink;
  const [roughness, metalness] = SURFACE[kind];
  const m = new THREE.MeshStandardMaterial({ color: ink ? inkNow() : color, roughness, metalness, ...extra });
  m.userData.ink = ink;
  const seed = { value: (seeds++ % 17) * 3.7 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uSeed = seed;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nvarying vec3 vSide;')
      // True size: a stretched tower gets more floors instead of taller ones.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));\nvSide = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 p = vSpot + uSeed; vec3 c = diffuseColor.rgb; float r = roughnessFactor;\n${GRAIN[kind]}\ndiffuseColor.rgb = c; roughnessFactor = clamp(r, 0.06, 1.0); }`);
  };
  m.customProgramCacheKey = () => kind;
  return m;
}
