import * as THREE from 'three';
import { CRASHES, valley } from '@/domain/crashes';
import { SceneModel, type Frame } from '../engine';
import { Crowd, light, mesh, paint, PAINT, sign, type Sign } from '../parts';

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
      const group = new THREE.Group();
      group.add(mesh(g, [paint(PAINT.brick, 0.85), paint(PAINT.step, 0.85)] as unknown as THREE.Material));
      group.visible = false;
      this.scene.add(group);
      return { group, path };
    });
    CRASHES.forEach((c, i) => {
      const { path } = this.blocks[i]!;
      const curve = new THREE.CurvePath<THREE.Vector3>();
      const points = path.slice(1, 4).map(([x, y]) => new THREE.Vector3(x, y, THICK + 0.08));
      points.slice(1).forEach((p, n) => curve.add(new THREE.LineCurve3(points[n]!, p)));
      const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.045, 6), new THREE.MeshBasicMaterial({ color: PAINT.paper, toneMapped: false }));
      // Each year stands where that fall was finally recovered.
      const year = sign(c.id, 1.5, 0.62, PAINT.paper).object;
      year.position.set(Math.max(0.2, path[3]![0]), 1.4, THICK + 0.08);
      this.lines.push({ line, year });
      this.scene.add(line, year);
    });
    // Years are measured along the front edge.
    for (let y = 0; y <= END; y += 5) {
      this.scene.add(mesh(new THREE.BoxGeometry(0.05, y % 10 ? 0.22 : 0.4, 0.06), PAINT.ink, y * YEAR, FLOOR + (y % 10 ? 0.11 : 0.2), THICK + 0.03));
      const s = sign('', 2.7, 0.9, PAINT.ink);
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
    this.crowd.put({ x, y: y + hop, z: THICK - 0.75, face: this.walked < 1 ? 1.2 : 0.2, scale: 1.7, pose: this.walked < 1 ? 'calm' : 'buy', color: PAINT.paper }, 4);
    this.crowd.done();
    return moving;
  }

  frame(aspect: number): Frame {
    const width = END * YEAR + LIP + 0.6;
    if (aspect > 1.5) return { center: new THREE.Vector3(width / 2 - LIP, -1.8, 1), size: new THREE.Vector3(width + 0.6, 8.2, 2.4), direction: new THREE.Vector3(-0.12, 0.34, 1) };
    return { center: new THREE.Vector3(width / 2 - LIP, -1.8, 1), size: new THREE.Vector3(width + 0.2, 7.8, 2.4), direction: new THREE.Vector3(-0.1, 0.45, 1) };
  }
}
