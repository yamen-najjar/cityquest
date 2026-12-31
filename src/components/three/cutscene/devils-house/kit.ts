// Collects boxes, extruded shapes and turned pieces per material and merges them, so a building made of a
// thousand stones costs a dozen draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Part = 'brick' | 'stone' | 'slate' | 'copper' | 'iron' | 'frame' | 'glassLit' | 'glassDark' | 'shutterX' | 'shutterZ' | 'gold' | 'lamp';
export type M4 = THREE.Matrix4;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Kit {
  private buckets = new Map<Part, THREE.BufferGeometry[]>();
  add(mat: Part, geo: THREE.BufferGeometry, m: M4, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const local = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
    g.applyMatrix4(m.clone().multiply(local));
    (this.buckets.get(mat) ?? this.buckets.set(mat, []).get(mat)!).push(g);
  }
  /** A box with its base centre at (x, y, z) and UVs in metres. */
  box(mat: Part, m: M4, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    // A shutter shows its whole picture on every face, which is what a plain box already does.
    if (mat === 'shutterX' || mat === 'shutterZ') return this.add(mat, g, m, x, y + h / 2, z, ry);
    const uv = g.attributes.uv!;
    const f: [number, number][] = [
      [d, h],
      [d, h],
      [w, d],
      [w, d],
      [w, h],
      [w, h],
    ];
    // Offset by position, so joints do not line up on every block.
    const o = m.elements,
      ox = (o[12]! + o[14]!) * 0.7 + x,
      oy = y;
    f.forEach(([a, b], i) => {
      for (let k = i * 4; k < i * 4 + 4; k++) uv.setXY(k, uv.getX(k) * a + ox, uv.getY(k) * b + oy);
    });
    this.add(mat, g, m, x, y + h / 2, z, ry);
  }
  shape(mat: Part, m: M4, s: THREE.Shape, depth: number, x: number, y: number, z: number, ry = 0) {
    this.add(mat, new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }), m, x, y, z, ry);
  }
  lathe(mat: Part, m: M4, pts: [number, number][], x: number, y: number, z: number, seg = 18, s = 1) {
    this.add(
      mat,
      new THREE.LatheGeometry(
        pts.map(([r, h]) => new THREE.Vector2(r, h)),
        seg,
      ),
      m,
      x,
      y,
      z,
      0,
      0,
      0,
      s,
    );
  }
  /** One geometry per material, so the whole house is a dozen draw calls. */
  merged(): Map<Part, THREE.BufferGeometry> {
    return new Map([...this.buckets].map(([part, list]) => [part, mergeGeometries(list)]));
  }
}
