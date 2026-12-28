import * as THREE from 'three';
import { CRASHES, valley } from '@/domain/crashes';
import { SceneModel, type Frame } from '../engine';
import { Crowd, group, join, light, many, mesh, noise, paint, PAINT, sign, tube, type Sign } from '../parts';

export interface CrashState { chosen: number; ticks: string[] }
const YEAR = 0.5, DEPTH = 4.6, LIP = 1.6, END = 35, THICK = 2.2, FLOOR = -5.4;

/** Every fall is cut from the same block, at the same scale. Lines over it show the other falls. */
export default class CrashScene extends SceneModel<CrashState> {
  private readonly blocks: { group: THREE.Group; path: [number, number][] }[];
  private readonly crowd: Crowd;
  private readonly ticks: Sign[] = [];
  private readonly lines: { line: THREE.Mesh; year: THREE.Mesh }[] = [];
  private chosen = -1;
  private walked = 1;

  constructor() {
    super();
    light(this.scene, 14, null);
    this.blocks = CRASHES.map((c) => {
      const v = valley(c), fall = v.fall * YEAR, back = v.recovery * YEAR;
      const path: [number, number][] = [[-LIP, 0], [0, 0], [fall, -v.drop * DEPTH], [back, 0], [END * YEAR + 0.6, 0]];
      const shape = new THREE.Shape(path.map(([x, y]) => new THREE.Vector2(x, y)));
      shape.lineTo(END * YEAR + 0.6, FLOOR);
      shape.lineTo(-LIP, FLOOR);
      const g = new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
      const cliff = group(mesh(g, [paint('#a05a41', 'strata'), paint('#b98a68', 'strata')] as unknown as THREE.Material));
      // A flagstone path follows the ground, and a flag marks the old high and the day it came back.
      const stones: THREE.BufferGeometry[] = [], scree: [number, number, number, number][] = [];
      for (let n = 1; n < path.length; n++) {
        const [x0, y0] = path[n - 1]!, [x1, y1] = path[n]!, long = Math.hypot(x1 - x0, y1 - y0), count = Math.max(1, Math.floor(long / 0.3));
        for (let i = 0; i < count; i++) {
          const f = (i + 0.5) / count, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
          stones.push(new THREE.BoxGeometry(0.25, 0.035, 0.5 + noise(i + n * 9) * 0.12).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate(x, y + 0.012, THICK - 0.75 + (noise(i * 3) - 0.5) * 0.06));
          if (noise(i * 7 + n) > 0.45) scree.push([x, y, noise(i + 31) > 0.5 ? 0.3 + noise(i) * 0.8 : THICK - 0.22, noise(i) * 6]);
        }
      }
      cliff.add(mesh(join(stones), PAINT.stone));
      if (scree.length) cliff.add(mesh(many(new THREE.DodecahedronGeometry(0.07, 0).scale(1.3, 0.8, 1), scree), '#8a5a44', 0, 0, 0, 'stone'));
      const posts: [number, number, number][] = [[-0.2, 0.42, 0.45], [Math.max(back, 0.35) + 0.12, 0.42, 0.45]];
      cliff.add(mesh(many(tube(0.022, 0.03, 0.84, 10), posts), PAINT.brass));
      posts.forEach(([x], i) => {
        const cloth = new THREE.PlaneGeometry(0.5, 0.27, 14, 1).translate(0.25, 0, 0), at = cloth.attributes.position!;
        for (let k = 0; k < at.count; k++) at.setZ(k, Math.sin(at.getX(k) * 11) * 0.045);
        cloth.computeVertexNormals();
        cliff.add(mesh(cloth, paint(i ? PAINT.teal : PAINT.ink, 'cloth', { side: THREE.DoubleSide }), x, 0.7, 0.45));
      });
      cliff.visible = false;
      this.scene.add(cliff);
      return { group: cliff, path };
    });
    CRASHES.forEach((c, i) => {
      const { path } = this.blocks[i]!;
      const curve = new THREE.CurvePath<THREE.Vector3>();
      const points = path.slice(1, 4).map(([x, y]) => new THREE.Vector3(x, y, THICK + 0.08));
      points.slice(1).forEach((p, n) => curve.add(new THREE.LineCurve3(points[n]!, p)));
      const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.045, 6), new THREE.MeshBasicMaterial({ color: '#fff4dc', toneMapped: false }));
      // Each year stands where that fall was finally recovered.
      const year = sign(c.id, 1.5, 0.62, '#fff4dc').object;
      year.position.set(Math.max(0.2, path[3]![0]), 1.75, THICK + 0.08);
      this.lines.push({ line, year });
      this.scene.add(line, year);
    });
    // Years are measured along the front edge.
    for (let y = 0; y <= END; y += 5) {
      this.scene.add(mesh(new THREE.BoxGeometry(0.05, y % 10 ? 0.22 : 0.4, 0.06), '#2b1d17', y * YEAR, FLOOR + (y % 10 ? 0.11 : 0.2), THICK + 0.03));
      const s = sign('', 2.7, 0.9, '#fff4dc');
      s.object.position.set(y * YEAR, FLOOR + 0.9, THICK + 0.04);
      this.ticks.push(s);
      if (!(y % 10)) this.scene.add(s.object);
    }
    this.crowd = new Crowd(this.scene, 2);
  }

  set({ chosen, ticks }: CrashState, instant: boolean) {
    ticks.forEach((t, i) => this.ticks[i]?.write(t));
    if (chosen !== this.chosen) {
      this.chosen = chosen;
      this.walked = instant ? 1 : 0;
    }
    if (instant) this.walked = 1;
    this.blocks.forEach((b, i) => { b.group.visible = i === chosen; });
    this.lines.forEach(({ line }, i) => { line.visible = i !== chosen; });
  }

  /** Years pass at one pace, down and up. Only the shortest falls are slowed enough to be seen. */
  step(dt: number) {
    const moving = this.walked < 1;
    if (this.chosen < 0) return false;
    const { path } = this.blocks[this.chosen]!;
    const back = path[3]![0];
    const low = path[2]![0], fall = Math.max(0.4, low * 0.24), climb = Math.max(0.7, (back - low) * 0.24);
    this.walked = Math.min(1, this.walked + dt / (fall + climb));
    const part = fall / (fall + climb), falling = this.walked < part;
    const x = falling ? -0.9 + (low + 0.9) * (this.walked / part) : low + (back + 1 - low) * ((this.walked - part) / (1 - part));
    let y = 0;
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1]!, [x1, y1] = path[i]!;
      if (x >= x0 && x <= x1) y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    const hop = this.walked < 1 ? Math.abs(Math.sin(x * 9)) * 0.1 : 0;
    this.crowd.put({ x, y: y + hop, z: THICK - 0.75, face: this.walked < 1 ? 1.2 : 0.2, scale: 1.7, pose: this.walked < 1 ? 'calm' : 'buy', color: '#33413f' }, 4);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    const width = END * YEAR + LIP + 0.6;
    if (aspect > 1.5) return { center: new THREE.Vector3(width / 2 - LIP, -1.8, 1), size: new THREE.Vector3(width + 0.6, 8.2, 2.4), direction: new THREE.Vector3(-0.12, 0.34, 1) };
    return { center: new THREE.Vector3(width / 2 - LIP, -1.8, 1), size: new THREE.Vector3(width + 0.2, 7.8, 2.4), direction: new THREE.Vector3(-0.1, 0.45, 1) };
  }
}
