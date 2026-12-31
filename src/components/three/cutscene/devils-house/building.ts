// The Devil's House in Arnhem, simplified from photographs and not measured. Metres; the front (arcade)
// faces +z, the long facade with the bay faces -x, and the corner between them is the origin.
import * as THREE from 'three';
import { Kit, V, type M4, type Part } from './kit';
import { BIG, course, crest, crossWindow, facet, finial, grille, lantern, pediment, pilaster } from './masonry';

export type Head = 'head-bearded' | 'head-horned';
export type Devil = 'devil-left' | 'devil-middle' | 'devil-right';

export interface DevilsHouse {
  parts: Map<Part, THREE.BufferGeometry>;
  /** Where the carved heads go: on the string courses and on top of the consoles. */
  heads: { head: Head; matrix: THREE.Matrix4 }[];
  /** The consoles under the bay, seen from the street: left, middle, right. `turn` as for an actor. */
  devils: { devil: Devil; x: number; z: number; turn: number }[];
  /** The middle of the doorway under the bay. */
  door: THREE.Vector3;
}

const DEVILS: DevilsHouse['devils'] = [
  { devil: 'devil-left', x: -0.78, z: -7.0, turn: -Math.PI / 2 },
  { devil: 'devil-middle', x: -0.78, z: -4.7, turn: -Math.PI / 2 + 0.12 },
  { devil: 'devil-right', x: -0.5, z: -2.25, turn: -Math.PI / 2 + 0.55 },
];
const DOOR_Z = -3.45;

/** The hole in the base of the middle devil, where the key is hidden; the loose stone fills it. */
export const NICHE = { width: 0.48, height: 0.32, depth: 0.3, middle: 0.5 };

/** The base of a console, built around the niche in its front. */
function nichedBase(k: Kit, m: M4) {
  const [w, h, front, back] = [0.98, 0.85, 0.26, -0.36];
  const { width, height, depth, middle } = NICHE;
  const z = front - depth / 2,
    low = middle - height / 2,
    high = middle + height / 2,
    side = (w - width) / 2;
  k.box('stone', m, w, h, front - depth - back, 0, 0, (front - depth + back) / 2);
  k.box('stone', m, w, low, depth, 0, 0, z);
  k.box('stone', m, w, h - high, depth, 0, high, z);
  for (const s of [-1, 1]) k.box('stone', m, side, height, depth, (s * (width + side)) / 2, low, z);
}

/** Builds the house. Deterministic: the same geometry every time. */
export function devilsHouse(): DevilsHouse {
  const k = new Kit(),
    I = new THREE.Matrix4();
  const heads: DevilsHouse['heads'] = [];
  const mask = (m: M4, x: number, y: number, z = 0.3, s = 1.5, head: Head = heads.length % 2 ? 'head-horned' : 'head-bearded', tilt = 0) => {
    const local = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), V(s, s, s));
    heads.push({ head, matrix: m.clone().multiply(local) });
  };
  const F0 = 4.5,
    S1 = 9.0,
    S2 = 13.7,
    TOP = 18.1; // floor of the bay, the two string courses, the tower cornice
  const W = 10,
    D = 27;

  // ---- Main body, set back under the bay so there is a covered corner.
  k.box('brick', I, W - 1.3, F0, D, 1.3 + (W - 1.3) / 2, 0, -D / 2);
  k.box('brick', I, W, S2 + BIG - F0, D, W / 2, F0, -D / 2);
  k.box('brick', I, 1.32, F0, D - 8.0, 0.66, 0, -8.0 - (D - 8.0) / 2);

  // ---- Tower block over the corner.
  k.box('brick', I, 3.2, TOP - S2, 7.3, 1.6, S2, -3.65);
  k.box('slate', I, 3.0, 0.4, 7.1, 1.6, TOP + 0.5, -3.65);

  // ---- Front wall: five pilasters, blank panels, leaded windows below.
  const [front] = facet([0, 0], [W, 0]);
  const px = [0.32, 2.66, 5, 7.34, 9.68];
  for (const x of px) {
    pilaster(k, front, x, F0 + 0.7, S1, 0.54);
    pilaster(k, front, x, S1 + BIG, S2, 0.54);
  }
  course(k, front, W, S1, true);
  course(k, front, W, S2, true);
  for (const i of [0, 2, 4]) {
    pediment(k, front, px[i]!, S1 + BIG, 1.25);
    pediment(k, front, px[i]!, S2 + BIG, 1.25);
  }
  for (let i = 0; i < 4; i++) {
    const x = (px[i]! + px[i + 1]!) / 2;
    grille(k, front, x, 5.75, 0.86, 2.5);
    k.box('stone', front, 1.25, 0.12, 0.2, x, 5.6, 0.06);
  }
  for (let i = 0; i < 12; i++) k.box('stone', front, 0.16, 0.3, 0.1, 0.5 + i * 0.82, S1 + 0.24, 0.2);

  // ---- The corner pier and the tower's upper front.
  k.box('stone', I, 1.75, F0, 1.7, 0.72, 0, -0.8);
  k.box('stone', I, 1.95, 0.55, 1.9, 0.72, 0, -0.8);
  k.box('stone', I, 1.95, 0.22, 1.9, 0.72, F0 - 0.5, -0.8);
  pilaster(k, front, 0.32, S2 + BIG, TOP, 0.6);
  pilaster(k, front, 2.9, S2 + BIG, TOP, 0.5);
  const [towerSide, tsL] = facet([3.2, 0], [3.2, -7.3]);
  crossWindow(k, towerSide, 1.5, S2 + 2.0, 1.15, 1.5, true);
  k.box('shutterZ', towerSide, 1.15, 0.8, 0.08, 1.5, S2 + 1.15, 0.05);

  // ---- The bay: three windowed facets on three floors.
  const T: [number, number][] = [
    [0, -7.6],
    [-1.95, -7.4],
    [-1.95, -5.0],
    [-1.55, -2.55],
    [0, -0.62],
    [0, 0],
  ];
  const bayShape = new THREE.Shape(T.map(([x, z]) => new THREE.Vector2(x, -z)));
  const bay = (mat: Part, y: number, h: number) =>
    k.add(mat, new THREE.ExtrudeGeometry(bayShape, { depth: h, bevelEnabled: false }), I, 0, y, 0, 0, 0, -Math.PI / 2);
  bay('brick', F0, TOP - F0);
  bay('stone', F0 - 0.22, 0.24);
  const lit = [
    [true, false, true],
    [false, true, true],
    [true, true, false],
  ];
  for (let i = 0; i < T.length - 1; i++) {
    const [m, L] = facet(T[i]!, T[i + 1]!);
    course(k, m, L, F0 - 0.1);
    course(k, m, L, S1 - 0.2, true);
    course(k, m, L, S2 - 0.2, true);
    course(k, m, L, TOP, true);
    k.box('stone', m, L + 0.2, 0.2, 0.3, L / 2, TOP + BIG, 0.05);
    if (L < 1) {
      pilaster(k, m, L / 2, F0 + 0.4, S1 - 0.2, L);
      pilaster(k, m, L / 2, S1 + BIG - 0.2, S2 - 0.2, L);
      pilaster(k, m, L / 2, S2 + BIG - 0.2, TOP, L);
      continue;
    }
    for (const [a, b] of [
      [F0 + 0.42, S1 - 0.2],
      [S1 + BIG - 0.2, S2 - 0.2],
      [S2 + BIG - 0.2, TOP],
    ] as const) {
      pilaster(k, m, 0.2, a, b, 0.4);
      pilaster(k, m, L - 0.2, a, b, 0.4);
    }
    if (i === 0) continue;
    const c = L / 2,
      w = L - 1.12,
      l = lit[i - 1]!;
    for (const x of [c - w * 0.36, c + w * 0.36]) k.box('stone', m, 0.34, 0.34, 0.07, x, F0 + 0.5, 0.03);
    crossWindow(k, m, c, 5.65, w, 2.45, l[0]!, 'shell');
    crossWindow(k, m, c, 10.0, w, 2.55, l[1]!, 'gable');
    crossWindow(k, m, c, 15.9, w, 1.3, l[2]!, 'shell');
    k.box('shutterZ', m, w, 1.12, 0.08, c, 14.72, 0.05);
    k.box('frame', m, w + 0.1, 0.07, 0.14, c, 14.68, 0.06);
    mask(m, 0.2, S1 + 0.3, 0.34);
    mask(m, L - 0.2, S1 + 0.3, 0.34);
    mask(m, c, S2 + 0.12, 0.36);
    mask(m, c, TOP + 0.4, 0.4, 1.7);
  }

  // ---- Parapet with crests, balls and the knight's pedestal.
  const roofY = TOP + BIG + 0.18;
  for (let i = 1; i < 4; i++) {
    const [m, L] = facet(T[i]!, T[i + 1]!);
    crest(k, m, L / 2, roofY, 1.05);
    finial(k, m, 0, roofY);
  }
  crest(k, front, 1.75, roofY, 1.05);
  finial(k, front, 3.05, roofY);
  crest(k, towerSide, 2.1, roofY, 1.0);
  crest(k, towerSide, 5.0, roofY, 1.0);
  course(k, towerSide, tsL, TOP, true);
  course(k, front, 3.2, TOP, true);
  k.box('stone', I, 0.85, 1.75, 0.85, 0.28, roofY, -0.35);
  k.box('stone', I, 1.05, 0.16, 1.05, 0.28, roofY + 1.75, -0.35);

  // ---- Consoles under the bay, each with a devil, and the arches between them.
  for (const d of DEVILS) {
    const m = new THREE.Matrix4().makeRotationY(d.turn).setPosition(d.x, 0, d.z);
    if (d.devil === 'devil-middle') nichedBase(k, m);
    else k.box('stone', m, 0.98, 0.85, 0.62, 0, 0, -0.05);
    k.box('stone', m, 1.12, 0.14, 0.78, 0, 0.8, -0.02);
    k.box('stone', m, 1.12, 0.2, 0.78, 0, 0, -0.02);
    k.box('stone', m, 0.8, F0 - 0.95, 0.5, 0, 0.94, -0.42);
    k.box('stone', m, 1.05, 0.2, 1.2, 0, 3.62, 0.32);
    k.box('stone', m, 0.8, 0.72, 1.2, 0, 3.8, 0.16);
    mask(m, 0, 4.17, 1.0, 1.75, 'head-bearded', 0.3);
  }
  for (let i = 0; i < 2; i++) {
    // stone arch ribs from console to console
    const a = DEVILS[i]!,
      b = DEVILS[i + 1]!,
      [m, L] = facet([a.x, a.z], [b.x, b.z]);
    const s = new THREE.Shape();
    s.moveTo(0.4, 0);
    s.lineTo(0.4, 1.2);
    s.lineTo(L - 0.4, 1.2);
    s.lineTo(L - 0.4, 0);
    s.absellipse(L / 2, 0, L / 2 - 0.4, 0.95, 0, Math.PI, false, 0);
    k.shape('stone', m, s, 0.35, 0, 3.12, -0.45);
  }
  k.box('stone', I, 3.4, 0.2, 7.6, -0.2, 4.2, -3.9);
  for (const side of [-1.15, 1.15]) k.box('stone', I, 0.2, 3.25, 0.3, 1.22, 0, DOOR_Z + side);
  k.box('stone', I, 0.24, 0.34, 2.7, 1.22, 3.1, DOOR_Z);

  // ---- The long facade: six bays, dormers, and a small tower with a copper dome at the end.
  const [side, sL] = facet([0, -26.4], [0, -7.5]);
  const n = 6,
    step = sL / n;
  k.box('stone', side, sL, 0.45, 0.2, sL / 2, 0, 0.08);
  course(k, side, sL, 4.2);
  course(k, side, sL, S1 - 0.35);
  course(k, side, sL, 12.75);
  const litL = [true, false, true, true, false, true],
    litU = [false, true, false, true, true, false],
    litD = [true, false, false, true, false, true];
  for (let i = 0; i <= n; i++) {
    const x = i * step;
    pilaster(k, side, x, 0.45, 4.2, 0.36);
    pilaster(k, side, x, 4.72, S1 - 0.35, 0.36);
    pilaster(k, side, x, S1 + 0.17, 12.75, 0.36);
    k.box('stone', side, 0.42, 2.7, 0.44, x, 13.27, -0.1);
    mask(side, x, S1 - 0.1, 0.32, 1.15);
    mask(side, x, 13.0, 0.32, 1.15);
    mask(side, x, 4.45, 0.3, 0.9);
    if (i === n) break;
    const c = x + step / 2,
      w = 1.5;
    crossWindow(k, side, c, 5.05, w, 2.55, litL[i]!, 'shell');
    crossWindow(k, side, c, 9.4, w, 2.35, litU[i]!, 'shell');
    k.box('brick', side, step, 2.75, 1.6, c, 13.2, -0.85);
    k.box('shutterX', side, w, 1.05, 0.08, c, 13.42, 0.0);
    crossWindow(k, side, c, 14.6, w, 1.15, litD[i]!);
    const g = new THREE.Shape();
    g.moveTo(-1.15, 0);
    g.lineTo(1.15, 0);
    g.bezierCurveTo(1.0, 0.45, 0.55, 0.8, 0.34, 1.55);
    g.lineTo(0.22, 1.95);
    g.lineTo(-0.22, 1.95);
    g.lineTo(-0.34, 1.55);
    g.bezierCurveTo(-0.55, 0.8, -1.0, 0.45, -1.15, 0);
    k.shape('stone', side, g, 0.3, c, 15.95, -0.18);
    k.box('stone', side, step, 0.14, 0.45, c, 15.88, -0.05);
    for (const s of [-1, 1]) k.add('stone', new THREE.TorusGeometry(0.17, 0.07, 6, 14), side, c + s * 0.2, 17.95, 0);
    for (const s of [-1, 1])
      for (const t of [0.3, 0.6]) k.add('stone', new THREE.SphereGeometry(0.11, 8, 6), side, c + s * (1.0 - t * 0.95), 15.95 + t * 1.75, 0.1);
    // The dormer's own little roof running back into the main roof.
    const r = new THREE.Shape();
    r.moveTo(-1.05, 0);
    r.lineTo(1.05, 0);
    r.lineTo(0, 1.5);
    r.closePath();
    k.shape('slate', side, r, 3.2, c, 15.95, -3.35);
  }
  // Main roof: ridge along z over the long wing, and along x over the front.
  const roof = new THREE.Shape();
  roof.moveTo(-0.1, 0);
  roof.lineTo(W + 0.1, 0);
  roof.lineTo(W / 2, 5.2);
  roof.closePath();
  k.shape('slate', I, roof, 21.5, 0, S2 + BIG - 0.2, -D);
  const fr = new THREE.Shape();
  fr.moveTo(0.25, 0);
  fr.lineTo(9.6, 0);
  fr.lineTo(4.9, 5.0);
  fr.closePath();
  k.shape('slate', I, fr, W - 3.35, 3.15, S2 + BIG - 0.1, 0, Math.PI / 2);
  k.box('copper', I, W - 3.4, 0.1, 0.2, 3.2 + (W - 3.4) / 2, S2 + BIG + 4.88, -4.9);
  // Stepped gables.
  const [gable] = facet([W, 0], [W, -9.8]);
  for (let i = 0; i < 6; i++) {
    const w = 9.8 - i * 1.62;
    k.box('brick', gable, w, 0.98, 0.55, 4.9, S2 + BIG + i * 0.95, -0.27);
    for (const s of [-1, 1]) k.box('stone', gable, 0.85, 0.1, 0.65, 4.9 + (s * (w - 0.8)) / 2, S2 + BIG + (i + 1) * 0.95, -0.27);
  }
  const [back] = facet([W, -D], [0, -D]);
  for (let i = 0; i < 6; i++) k.box('brick', back, W - i * 1.7, 1.05, 0.6, W / 2, S2 + BIG + i * 1.0, -0.3);
  for (const [x, z] of [
    [5, -15],
    [5, -26.6],
  ] as const) {
    k.box('brick', I, 1.1, 2.3, 0.9, x, 18.6, z);
    k.box('stone', I, 1.3, 0.14, 1.1, x, 20.9, z);
  }

  // The end tower.
  const R = 1.55,
    cx = -0.75,
    cz = -27.4;
  k.add('brick', new THREE.CylinderGeometry(R, R, 11.4, 8, 1, false), I, cx, 4.3 + 5.7, cz, Math.PI / 8);
  k.add('stone', new THREE.CylinderGeometry(0.34, 0.4, 4.3, 10), I, cx - 0.9, 2.15, cz + 0.4);
  for (const y of [4.2, S1 - 0.35, 12.75, 15.6])
    k.add('stone', new THREE.CylinderGeometry(R + 0.3, R + 0.12, 0.5, 8), I, cx, y + 0.25, cz, Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      m = new THREE.Matrix4().makeRotationY(a).setPosition(cx + Math.sin(a) * R * 0.924, 0, cz + Math.cos(a) * R * 0.924);
    k.box('stone', m, 0.24, 11, 0.14, 0.62, 4.6, 0.02);
    if (i > 2) {
      crossWindow(k, m, 0, 5.2, 0.76, 2.4, i % 2 === 0);
      crossWindow(k, m, 0, 9.5, 0.76, 2.2, i % 2 === 1);
      crossWindow(k, m, 0, 14.4, 0.76, 1.0, false);
      k.box('shutterX', m, 0.76, 0.95, 0.06, 0, 13.4, 0.04);
    }
    finial(k, m, 0.62, 16.1);
  }
  k.lathe(
    'copper',
    I,
    [
      [1.35, 0],
      [1.4, 0.15],
      [1.25, 0.35],
      [1.32, 0.8],
      [1.15, 1.5],
      [0.7, 2.05],
      [0.2, 2.3],
      [0.1, 2.5],
      [0, 2.55],
    ],
    cx,
    16.05,
    cz,
    16,
  );
  k.lathe(
    'gold',
    I,
    [
      [0.04, 0],
      [0.04, 0.8],
      [0.16, 0.95],
      [0.04, 1.1],
      [0.02, 1.6],
      [0, 1.62],
    ],
    cx,
    18.5,
    cz,
    8,
  );

  // ---- The arcade in front of the corner.
  const X0 = 1.75,
    PW = 9.6,
    PD = 3.1,
    H = 5.35;
  const arcade = (L: number, spans: [number, number][]) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    spans.forEach(([a, b], i) => {
      const shared = i > 0 && spans[i - 1]![1] > a - 0.9;
      if (!shared) {
        s.lineTo(a, 0);
      }
      s.lineTo(a, 2.55);
      s.absellipse((a + b) / 2, 2.55, (b - a) / 2, Math.min(1.25, (b - a) / 2), Math.PI, 0, true, 0);
      if (!(spans[i + 1] && spans[i + 1]![0] < b + 0.9)) s.lineTo(b, 0);
    });
    s.lineTo(L, 0);
    s.lineTo(L, H);
    s.lineTo(0, H);
    s.closePath();
    return s;
  };
  const side3: [M4, number, [number, number][]][] = [
    [facet([X0, 0], [X0, PD])[0], PD, [[0.8, 2.1]]],
    [
      facet([X0, PD], [X0 + PW, PD])[0],
      PW,
      [
        [1.2, 4.55],
        [5.05, 8.4],
      ],
    ],
    [facet([X0 + PW, PD], [X0 + PW, 0])[0], PD, [[0.9, 2.2]]],
  ];
  for (const [m, L, spans] of side3) {
    k.shape('stone', m, arcade(L, spans), 0.55, 0, 0, -0.55);
    course(k, m, L, 4.05);
    k.box('stone', m, L + 0.36, 0.16, 0.86, L / 2, H, -0.24);
    k.box('stone', m, L + 0.2, 0.12, 0.7, L / 2, H - 0.12, -0.24);
    const edges = [0, ...spans.flat(), L];
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i]!,
        b = edges[i + 1]!;
      if (b - a > 0.7) {
        k.box('stone', m, b - a + 0.12, 1.0, 0.72, (a + b) / 2, 0, -0.25);
        k.box('stone', m, b - a + 0.16, 0.12, 0.76, (a + b) / 2, 2.45, -0.25);
      }
    }
    const cnt = Math.max(1, Math.round(L / 1.55)),
      w = L / cnt;
    for (let i = 0; i < cnt; i++) {
      const dm = new THREE.Shape();
      const u = w * 0.36,
        v = 0.3;
      dm.moveTo(-u, 0);
      dm.lineTo(0, -v);
      dm.lineTo(u, 0);
      dm.lineTo(0, v);
      dm.closePath();
      const h = new THREE.Path();
      const q = 0.72;
      h.moveTo(-u * q, 0);
      h.lineTo(0, v * q);
      h.lineTo(u * q, 0);
      h.lineTo(0, -v * q);
      h.closePath();
      dm.holes.push(h);
      k.shape('stone', m, dm, 0.07, (i + 0.5) * w, 4.93, 0);
      k.box('stone', m, 0.14, 0.74, 0.08, i * w || 0.07, 4.57, 0.02);
    }
    for (const [a, b] of spans)
      k.add(
        'stone',
        new THREE.TorusGeometry(1, 0.07, 5, 20, Math.PI),
        m
          .clone()
          .multiply(
            new THREE.Matrix4().compose(
              V((a + b) / 2, 2.55, 0.02),
              new THREE.Quaternion(),
              V((b - a) / 2 + 0.05, Math.min(1.25, (b - a) / 2) + 0.05, 1),
            ),
          ),
      );
  }
  const pf = side3[1]![0];
  k.lathe(
    'stone',
    pf,
    [
      [0.5, 0],
      [0.5, 0.3],
      [0.38, 0.38],
      [0.34, 0.5],
      [0.3, 2.15],
      [0.4, 2.22],
      [0.36, 2.32],
      [0.5, 2.42],
      [0.5, 2.58],
    ],
    4.8,
    0,
    -0.28,
    16,
  );
  k.box('stone', I, PW, 0.24, PD, X0 + PW / 2, 4.4, PD / 2);
  lantern(k, I, X0 + 0.3, H + 0.16, PD - 0.3);
  lantern(k, I, X0 + PW - 0.3, H + 0.16, PD - 0.3);
  const sh = new THREE.Shape();
  sh.moveTo(-0.3, 0.75);
  sh.lineTo(0.3, 0.75);
  sh.lineTo(0.3, 0.3);
  sh.quadraticCurveTo(0.28, 0.05, 0, -0.08);
  sh.quadraticCurveTo(-0.28, 0.05, -0.3, 0.3);
  sh.closePath();
  k.shape('stone', pf, sh, 0.14, 4.8, 4.6, 0);
  return { parts: k.merged(), heads, devils: DEVILS, door: V(1.22, 0, DOOR_Z) };
}
