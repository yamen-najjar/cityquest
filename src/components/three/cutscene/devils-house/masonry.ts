// The recurring stonework of the Devil's House: string courses, pilasters, windows, crests and lanterns.
// Every piece is placed in the frame of its wall: x along the wall, y up, z outwards.
import * as THREE from 'three';
import { V, type Kit, type M4 } from './kit';

/** The frame of a wall from P to Q (seen from outside, left to right): x along it, z outwards. */
export function facet(P: [number, number], Q: [number, number]): [M4, number] {
  const dx = Q[0] - P[0],
    dz = Q[1] - P[1];
  return [new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(P[0], 0, P[1]), Math.hypot(dx, dz)];
}

/** A stone string course: a stack of mouldings along a wall of length L. */
export function course(k: Kit, m: M4, L: number, y: number, big = false) {
  const rows: [number, number][] = big
    ? [
        [0.12, 0.16],
        [0.1, 0.22],
        [0.34, 0.14],
        [0.08, 0.24],
        [0.1, 0.34],
        [0.1, 0.44],
      ]
    : [
        [0.1, 0.13],
        [0.24, 0.1],
        [0.08, 0.2],
        [0.1, 0.3],
      ];
  for (const [h, out] of rows) {
    k.box('stone', m, L + out * 0.9, h, out + 0.1, L / 2, y, out / 2 - 0.05);
    y += h;
  }
  return y;
}
/** Height of the big string course. */
export const BIG = 0.84;

export function pilaster(k: Kit, m: M4, x: number, y0: number, y1: number, w = 0.46) {
  k.box('stone', m, w, y1 - y0, 0.16, x, y0, 0.06);
  k.box('stone', m, w + 0.12, 0.22, 0.24, x, y0, 0.08);
  k.box('stone', m, w + 0.1, 0.1, 0.24, x, y1 - 0.3, 0.08);
  k.box('stone', m, w + 0.16, 0.12, 0.3, x, y1 - 0.12, 0.1);
}

const tri = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  return s;
};

/** The small stone cap over a pilaster: a pediment on the string course. */
export function pediment(k: Kit, m: M4, x: number, y: number, w = 0.95) {
  k.shape('stone', m, tri(w, w * 0.42), 0.34, x, y, 0.05);
  k.shape('stone', m, tri(w * 0.62, w * 0.24), 0.05, x, y + 0.04, 0.38);
}

/** A cross window with leaded panes; `top` crowns it. */
export function crossWindow(k: Kit, m: M4, x: number, y: number, w: number, h: number, lit: boolean, top: 'shell' | 'gable' | 'none' = 'none') {
  k.add(lit ? 'glassLit' : 'glassDark', new THREE.PlaneGeometry(w, h), m, x, y + h / 2, 0.03);
  const f = 0.085;
  k.box('frame', m, f, h, 0.1, x - w / 2, y, 0.06);
  k.box('frame', m, f, h, 0.1, x + w / 2, y, 0.06);
  k.box('frame', m, f, h, 0.1, x, y, 0.07);
  k.box('frame', m, w + f, f, 0.1, x, y + h - f / 2, 0.06);
  k.box('frame', m, w + f, f, 0.12, x, y + h * 0.52, 0.07);
  k.box('stone', m, w + 0.34, 0.12, 0.26, x, y - 0.13, 0.08);
  if (top === 'none') return;
  k.box('stone', m, w + 0.24, 0.13, 0.16, x, y + h + 0.03, 0.06);
  if (top === 'gable') {
    k.shape('stone', m, tri(w + 0.3, 0.44), 0.14, x, y + h + 0.16, 0);
    return;
  }
  const s = new THREE.Shape();
  const r = w / 2 + 0.02;
  s.absellipse(0, 0, r, r * 0.72, 0, Math.PI, false, 0);
  s.closePath();
  k.shape('stone', m, s, 0.07, x, y + h + 0.16, 0);
  for (let i = 0; i < 7; i++) {
    const a = (Math.PI * (i + 0.5)) / 7,
      l = r * 0.74;
    k.add(
      'stone',
      new THREE.CylinderGeometry(0.055, 0.02, l, 6),
      m,
      x + Math.cos(a) * l * 0.52,
      y + h + 0.17 + Math.sin(a) * l * 0.4,
      0.075,
      0,
      a - Math.PI / 2,
    );
  }
  k.add(
    'stone',
    new THREE.TorusGeometry(r, 0.05, 6, 20, Math.PI),
    new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().compose(V(x, y + h + 0.16, 0.08), new THREE.Quaternion(), V(1, 0.72, 1))),
  );
}

/** One crest of the parapet: scrolls, a round opening and a pediment on top. */
export function crest(k: Kit, m: M4, x: number, y: number, s = 1) {
  const a = new THREE.Shape();
  a.moveTo(-0.82, 0);
  a.lineTo(0.82, 0);
  a.lineTo(0.82, 0.16);
  a.bezierCurveTo(0.8, 0.42, 0.62, 0.4, 0.55, 0.3);
  a.bezierCurveTo(0.52, 0.6, 0.36, 0.7, 0.36, 0.95);
  a.lineTo(0.36, 1.45);
  a.lineTo(-0.36, 1.45);
  a.lineTo(-0.36, 0.95);
  a.bezierCurveTo(-0.36, 0.7, -0.52, 0.6, -0.55, 0.3);
  a.bezierCurveTo(-0.62, 0.4, -0.8, 0.42, -0.82, 0.16);
  a.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0, 0.66, 0.2, 0.24, 0, Math.PI * 2, true, 0);
  a.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(a, { depth: 0.34, bevelEnabled: false, curveSegments: 10 });
  k.add('stone', g, m, x, y, -0.2, 0, 0, 0, s);
  k.box('stone', m, 0.94 * s, 0.13 * s, 0.56 * s, x, y + 1.45 * s, -0.03);
  k.add('stone', new THREE.ExtrudeGeometry(tri(1.04, 0.5), { depth: 0.56, bevelEnabled: false }), m, x, y + 1.58 * s, -0.03 - 0.28 * s, 0, 0, 0, s);
}
const FINIAL: [number, number][] = [
  [0, 0],
  [0.15, 0],
  [0.15, 0.12],
  [0.07, 0.18],
  [0.06, 0.26],
  [0.19, 0.42],
  [0.2, 0.52],
  [0.09, 0.62],
  [0.05, 0.68],
  [0.09, 0.75],
  [0.05, 0.83],
  [0, 0.86],
];
export const finial = (k: Kit, m: M4, x: number, y: number, z = 0) => k.lathe('stone', m, FINIAL, x, y, z, 12);

/** The copper lanterns on the arcade: a six-sided lantern held up by iron scrolls on a stone post. */
export function lantern(k: Kit, m: M4, x: number, y: number, z: number) {
  k.box('stone', m, 0.72, 0.9, 0.72, x, y, z);
  k.box('stone', m, 0.9, 0.14, 0.9, x, y + 0.9, z);
  y += 1.04;
  k.lathe(
    'iron',
    m,
    [
      [0.3, 0],
      [0.16, 0.12],
      [0.07, 0.35],
      [0.12, 0.55],
      [0.06, 0.75],
      [0.26, 0.86],
      [0.26, 0.9],
    ],
    x,
    y,
    z,
    12,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78;
    k.add('iron', new THREE.TorusGeometry(0.2, 0.05, 6, 16, 4.4), m, x + Math.cos(a) * 0.19, y + 0.42, z + Math.sin(a) * 0.19, -a, 0.9);
  }
  y += 0.9;
  k.add('lamp', new THREE.CylinderGeometry(0.27, 0.23, 0.92, 6, 1, true), m, x, y + 0.5, z);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    k.add('copper', new THREE.CylinderGeometry(0.03, 0.03, 0.98, 5), m, x + Math.sin(a) * 0.27, y + 0.5, z + Math.cos(a) * 0.27);
    for (const [t, s] of [
      [0.5, 0.75],
      [0.5, -0.75],
    ] as const)
      k.add('copper', new THREE.BoxGeometry(0.02, 0.62, 0.02), m, x + Math.sin(a + 0.52) * 0.24, y + t, z + Math.cos(a + 0.52) * 0.24, a + 0.52, s);
  }
  k.add('copper', new THREE.CylinderGeometry(0.33, 0.29, 0.1, 6), m, x, y + 0.02, z);
  k.lathe(
    'copper',
    m,
    [
      [0.37, 0],
      [0.37, 0.07],
      [0.3, 0.13],
      [0.27, 0.3],
      [0.15, 0.46],
      [0.07, 0.52],
      [0, 0.53],
    ],
    x,
    y + 0.98,
    z,
    12,
  );
  k.lathe(
    'gold',
    m,
    [
      [0.06, 0],
      [0.03, 0.05],
      [0.09, 0.13],
      [0.04, 0.2],
      [0, 0.26],
    ],
    x,
    y + 1.5,
    z,
    8,
  );
}

export function grille(k: Kit, m: M4, x: number, y: number, w: number, h: number) {
  k.add('glassDark', new THREE.PlaneGeometry(w, h), m, x, y + h / 2, 0.02);
  for (let i = 0; i <= 3; i++) k.box('iron', m, 0.025, h, 0.03, x - w / 2 + (w * i) / 3, y, 0.06);
  for (let i = 0; i <= 5; i++) k.box('iron', m, w, 0.025, 0.03, x, y + (h * i) / 5 - 0.012, 0.06);
  for (const t of [0.25, 0.5, 0.75]) k.add('iron', new THREE.TorusGeometry(w * 0.24, 0.018, 4, 14), m, x, y + h * t, 0.07);
}
