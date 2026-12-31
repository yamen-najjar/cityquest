// Builds the files of the Devil's House set (Arnhem) into public/assets/duivelshuis:
//   figures.glb   the three devils, the heads on the string courses and the knight on the roof
//   *.jpg         brick, sandstone and slate, each with a normal map
// Everything is made here: the figures are sculpted as signed distance fields after photographs of the
// real house, the surfaces are drawn. Nothing is downloaded and no photograph is copied.
// Run: node scripts/build-devils-house.mjs  (about half a minute). The output is the same every time.
//
// meshoptimizer comes with @gltf-transform/cli and sharp with Next; neither is a dependency of the game.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const OUT = join(process.cwd(), 'public', 'assets', 'duivelshuis');

// ------------------------------------------------------------------ Distance functions

const { abs, min, max, sin, cos, exp, floor, hypot, atan2 } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx,
    b = (y - cy) / ry,
    c = (z - cz) / rz;
  const k0 = hypot(a, b, c),
    k1 = hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
const cap = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => {
  const px = x - ax,
    py = y - ay,
    pz = z - az,
    dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return hypot(px - dx * h, py - dy * h, pz - dz * h) - (r1 + (r2 - r1) * h);
};
const rbox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const a = abs(x - cx) - hx + r,
    b = abs(y - cy) - hy + r,
    c = abs(z - cz) - hz + r;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
};
const cylX = (x, y, z, cy, cz, r, h) => {
  const a = hypot(y - cy, z - cz) - r,
    b = abs(x) - h;
  return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0));
};
const hash = (i, j, k) => {
  const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return s - floor(s);
};
const noise = (x, y, z) => {
  const i = floor(x),
    j = floor(y),
    k = floor(z);
  let u = x - i,
    v = y - j,
    w = z - k;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return (
    L(
      L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
      L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
      w,
    ) *
      2 -
    1
  );
};

/** A stern horned head around (0,0,0), face to +z, about 0.32 high. `o` varies the figure. */
function head(x, y, z, o) {
  const X = abs(x);
  let d = ell(x, y, z, 0, 0.01, 0, 0.112, 0.15, 0.125);
  d = smin(d, ell(x, y, z, 0, -0.085, 0.035, 0.078, 0.07, 0.08), 0.05);
  d = smin(d, ell(X, y, z, 0.068, -0.035, 0.082, 0.035, 0.03, 0.03), 0.03); // cheekbones
  d = smin(d, cap(X, y, z, 0.014, 0.022, 0.123, 0.088, 0.052, 0.098, 0.021, 0.014), 0.018); // angry brow
  d = smax(d, -ell(X, y, z, 0.046, 0.0, 0.135, 0.03, 0.019, 0.034), 0.014); // sockets
  d = smin(d, ell(X, y, z, 0.045, -0.001, 0.099, 0.021, 0.016, 0.018), 0.004); // eyes
  d = smin(d, cap(x, y, z, 0, 0.02, 0.118, 0, -0.045, 0.152, 0.013, 0.021), 0.014); // nose
  d = smin(d, ell(X, y, z, 0.02, -0.05, 0.132, 0.014, 0.011, 0.016), 0.01);
  d = smax(d, -cap(x, y, z, -0.032, -0.083, 0.128, 0.032, -0.083, 0.128, 0.006, 0.006), 0.008);
  const strand = sin(X * 210 + sin(y * 38) * 1.4) * 0.0042;
  d = smin(d, cap(X, y, z, 0.006, -0.066, 0.13, 0.078, -0.098 - o.tash, 0.09, 0.017, 0.007) + strand * 0.5, 0.008);
  if (o.beard > 0) {
    const b = o.beard,
      wave = sin(y * 26) * 0.012 * b;
    let bd = cap(x - wave, y, z, 0, -0.12, 0.085, 0, -0.13 - 0.24 * b, 0.105, 0.066, 0.018);
    bd = smin(bd, cap(X, y, z, 0.085, -0.05, 0.03, 0.035, -0.17 - 0.12 * b, 0.08, 0.03, 0.02), 0.03);
    d = smin(d, bd + strand * 1.5, 0.02);
  } else d = smin(d, ell(x, y, z, 0, -0.135, 0.075, 0.034, 0.045, 0.03) + strand, 0.02);
  const hs = sin(x * 150 + z * 40 + sin(y * 30) * 2) * 0.005; // hair
  let hair = smax(ell(x, y, z, 0, 0.045, -0.018, 0.127, 0.137, 0.135), -(y - 0.045 - z * 0.55 + X * 0.25), 0.02) + hs;
  hair = smin(hair, ell(X, y, z, 0.118, -0.01, -0.01, 0.028, 0.085, 0.05) + hs, 0.02);
  d = smin(d, hair, 0.012);
  d = smin(d, cap(X, y, z, 0.12, 0.005, 0.0, 0.195, 0.06, -0.02, 0.026, 0.006), 0.016); // pointed ears
  // Horns: three joined tapers, ringed.
  const H = o.horn;
  let hd = 9;
  for (let i = 0; i < H.length - 1; i++) {
    const a = H[i],
      b = H[i + 1],
      t = i / (H.length - 1),
      u = (i + 1) / (H.length - 1);
    hd = smin(hd, cap(X, y, z, a[0], a[1], a[2], b[0], b[1], b[2], 0.05 * (1 - t) + 0.011, 0.05 * (1 - u) + 0.011), 0.012);
  }
  return smin(d, hd + sin((X * 0.9 + y) * 120) * 0.0028, 0.016);
}
const HORN_SIDE = [
  [0.06, 0.1, 0.07],
  [0.15, 0.125, 0.085],
  [0.245, 0.175, 0.075],
  [0.31, 0.275, 0.045],
];
const HORN_UP = [
  [0.055, 0.11, 0.075],
  [0.115, 0.2, 0.075],
  [0.2, 0.245, 0.055],
  [0.285, 0.2, 0.04],
];
const HORN_RAM = [
  [0.07, 0.1, 0.06],
  [0.16, 0.14, 0.03],
  [0.225, 0.06, 0.03],
  [0.2, -0.03, 0.085],
  [0.145, -0.02, 0.125],
];

/** The devil under the bay: a horned figure on a scrolled console. Origin at its foot, facing +z. */
const devil = (o) => (x, y, z0) => {
  const t = clamp(y / 2.7, 0, 1),
    z = z0 - 0.62 * t ** 2.3; // the console leans out towards the top
  const X = abs(x),
    taper = 0.74 + 0.26 * t;
  let d = rbox(x / taper, y, z, 0, 1.36, -0.16, 0.42, 1.36, 0.17, 0.03) * 0.8;
  d = smax(d, -rbox(x / taper, y, z, 0, 1.4, 0.04, 0.33, 1.05, 0.05, 0.02) * 0.8, 0.02); // sunk field
  d = smin(d, cylX(x, y, z, 0.1, 0.07, 0.115, 0.37), 0.02);
  d = smax(d, -(hypot(hypot(y - 0.1, z - 0.07) - 0.062, max(0, 0.37 - X)) - 0.014), 0.008);
  d = smin(d, cylX(x, y, z, 2.6, 0.06, 0.12, 0.45), 0.02);
  let b = ell(x, y, z, 0, 1.24, 0.09, 0.158, 0.22, 0.12);
  b = smin(b, ell(x, y, z, 0, 1.5, 0.1, 0.212, 0.2, 0.145), 0.09);
  b = smin(b, ell(X, y, z, 0.1, 1.575, 0.185, 0.108, 0.078, 0.066), 0.02);
  b = smin(b, ell(X, y, z, 0.12, 1.4, 0.15, 0.07, 0.12, 0.06) + sin((y + X * 0.7) * 95) * 0.0035, 0.03);
  b = smin(b, cap(X, y, z, 0.03, 1.665, 0.17, 0.2, 1.69, 0.13, 0.02, 0.016), 0.02);
  b = smin(b, ell(X, y, z, 0.25, 1.635, 0.08, 0.088, 0.09, 0.09), 0.06);
  b += (exp(-((x / 0.012) ** 2)) * 0.008 + abs(sin((y - 1.13) * 34)) ** 10 * 0.004 * exp(-((X / 0.09) ** 4))) * (y > 1.1 && y < 1.5 ? 1 : 0);
  b = smin(b, cap(X, y, z, 0.275, 1.62, 0.08, 0.33, 1.33, 0.05, 0.066, 0.053), 0.03);
  b = smin(b, cap(X, y, z, 0.33, 1.33, 0.05, 0.2, 1.1, 0.17, 0.053, 0.038), 0.02);
  b = smin(b, ell(X, y, z, 0.175, 1.075, 0.2, 0.05, 0.045, 0.045), 0.02);
  b = smin(b, max(cap(X, y, z, 0.302, 1.48, 0.068, 0.316, 1.41, 0.06, 0.072, 0.07), abs(y - 1.445 + (X - 0.31) * 0.2) - 0.02), 0.008);
  b = smin(b, cap(x, y, z, 0, 1.64, 0.09, 0, 1.8, 0.14, 0.1, 0.085), 0.05);
  b = smin(b, cap(X, y, z, 0.05, 1.82, 0.12, 0.2, 1.68, 0.06, 0.04, 0.05), 0.05);
  // Goat legs with shaggy thighs, banded ankles and hooves.
  const fur = sin(y * 60 + sin(X * 60) * 2 + noise(x * 14, y * 9, z * 14) * 3) * 0.0085;
  let l = cap(X, y, z, 0.115, 1.04, 0.13, 0.155, 0.68, 0.2, 0.128, 0.09) + fur;
  l = smin(l, ell(X, y, z, 0.155, 0.66, 0.2, 0.088, 0.115, 0.082) + fur, 0.03);
  l = smin(l, cap(X, y, z, 0.15, 0.62, 0.17, 0.14, 0.32, 0.11, 0.066, 0.05), 0.03);
  for (const by of [0.33, 0.4]) l = smin(l, max(hypot(X - 0.142, z - 0.12) - 0.074, abs(y - by) - 0.017), 0.006);
  l = smin(l, max(cap(X, y, z, 0.14, 0.33, 0.11, 0.14, 0.2, 0.15, 0.048, 0.085), 0.2 - y), 0.01);
  l = smax(l, -max(abs(X - 0.14) - 0.007, abs(y - 0.24) - 0.05, 0.16 - z), 0.006);
  b = smin(b, l, 0.05);
  // Apron of leaves with a small mask.
  let a = 9;
  for (const [ax, ay, r] of [
    [0.0, 0.93, 0],
    [0.085, 0.95, 0.18],
    [0.165, 0.99, 0.36],
  ]) {
    const c = cos(r),
      s = sin(r),
      u = (X - ax) * c + (y - ay) * s,
      v = -(X - ax) * s + (y - ay) * c;
    a = min(a, ell(u, v, z, 0, 0, 0.235 - ax * 0.42, 0.058, 0.15, 0.03) + abs(sin(v * 70 + abs(u) * 60)) * 0.005 - exp(-((u / 0.007) ** 2)) * 0.004);
  }
  a = smin(a, max(abs(y - 1.085) - 0.026, ell(x, y, z, 0, 1.085, 0.09, 0.2, 0.2, 0.165)), 0.01);
  b = smin(b, a, 0.012);
  const m = 2.3;
  b = smin(b, head(x * m, (y - 1.045) * m, (z - 0.245) * m, { tash: 0, beard: 0.5, horn: HORN_UP }) / m, 0.008);
  d = smin(d, b, 0.022);
  const c = cos(o.turn),
    s = sin(o.turn),
    hx = x * c - (z - 0.16) * s,
    hz = x * s + (z - 0.16) * c,
    S = 0.76;
  d = smin(d, head(hx * S, (y - 1.965) * S, hz * S, o) / S, 0.012);
  // Weather: broad erosion and fine pitting.
  return d + noise(x * 9, y * 9, z * 9) * 0.005 + noise(x * 34, y * 34, z * 34) * 0.0024 + max(0, noise(x * 17 + 5, y * 17, z * 17) - 0.45) * 0.012;
};
/** A grotesque head for the string courses and the top of the consoles. */
const mask = (o) => (x, y, z) =>
  smin(head(x, y, z, o), ell(x, y, z, 0, -0.02, -0.13, 0.13, 0.15, 0.09), 0.05) + noise(x * 20, y * 20, z * 20) * 0.003;

/** The knight on the roof corner: hat, slashed breeches, hand on the hip. Origin at the feet, facing +z, 1.8 high. */
const knight = (x, y, z) => {
  let d = cap(x, y, z, -0.12, 0.06, 0.06, -0.11, 0.5, 0.02, 0.05, 0.065);
  d = smin(d, cap(x, y, z, 0.14, 0.06, 0.1, 0.15, 0.5, 0.05, 0.05, 0.065), 0.02);
  d = smin(d, ell(x, y, z, -0.12, 0.04, 0.12, 0.05, 0.035, 0.11), 0.03);
  d = smin(d, ell(x, y, z, 0.15, 0.04, 0.16, 0.05, 0.035, 0.11), 0.03);
  const slash = sin(atan2(z, abs(x) - 0.12) * 9) * 0.012;
  d = smin(d, cap(x, y, z, -0.115, 0.55, 0.02, -0.09, 0.88, 0, 0.1, 0.13) + slash, 0.02);
  d = smin(d, cap(x, y, z, 0.145, 0.55, 0.04, 0.09, 0.88, 0, 0.1, 0.13) + slash, 0.02);
  d = smin(d, ell(x, y, z, 0, 1.12, 0, 0.17, 0.26, 0.13), 0.05);
  d = smin(d, ell(x, y, z, 0, 1.3, 0.01, 0.215, 0.15, 0.14), 0.05);
  d = smin(d, cap(x, y, z, 0.22, 1.36, 0, 0.4, 1.12, -0.02, 0.085, 0.055) + sin(y * 60) * 0.006, 0.03);
  d = smin(d, cap(x, y, z, 0.4, 1.12, -0.02, 0.2, 0.98, 0.09, 0.055, 0.042), 0.02);
  d = smin(d, cap(x, y, z, -0.22, 1.36, 0, -0.36, 1.18, 0.1, 0.085, 0.055) + sin(y * 60) * 0.006, 0.03);
  d = smin(d, cap(x, y, z, -0.36, 1.18, 0.1, -0.42, 1.36, 0.2, 0.05, 0.045), 0.02);
  d = smin(d, cap(x, y, z, 0, 1.4, 0, 0, 1.5, 0.01, 0.065, 0.055), 0.03);
  d = smin(d, ell(x, y, z, 0, 1.59, 0.02, 0.085, 0.115, 0.095), 0.02);
  d = smin(d, ell(x, y, z, 0, 1.5, 0.08, 0.05, 0.06, 0.04), 0.02);
  d = smin(d, ell(x, y - x * 0.18, z, 0, 1.675, 0, 0.2, 0.028, 0.19), 0.015);
  d = smin(d, ell(x, y, z, -0.02, 1.71, -0.01, 0.12, 0.075, 0.12), 0.02);
  d = smin(d, ell(x, y, z, 0.12, 1.75, -0.08, 0.11, 0.05, 0.05), 0.03);
  return d + noise(x * 16, y * 16, z * 16) * 0.004;
};

// ------------------------------------------------------------------ Meshing

/** Samples `f` on a grid of step `h`, meshes it (naive surface nets) and shades the crevices. */
function mesh(f, [x0, y0, z0], [x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1;
  const ny = Math.ceil((y1 - y0) / h) + 1;
  const nz = Math.ceil((z1 - z0) / h) + 1;
  const g = new Float32Array(nx * ny * nz).fill(1);
  const id = (i, j, k) => i + nx * (j + ny * k);
  const B = 6;
  // Coarse blocks first: one far from the surface takes the value at its centre.
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h);
        const far = abs(c) > B * h * 1.9 + 0.03;
        for (let kk = k; kk < min(nz, k + B); kk++)
          for (let jj = j; jj < min(ny, j + B); jj++)
            for (let ii = i; ii < min(nx, i + B); ii++) {
              g[id(ii, jj, kk)] = far ? c : f(x0 + ii * h, y0 + jj * h, z0 + kk * h);
            }
      }
  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const P = [];
  const EDGES = [
    [0, 1],
    [0, 2],
    [0, 4],
    [1, 3],
    [1, 5],
    [2, 3],
    [2, 6],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = [];
        let m = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = g[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          if (v[c] < 0) m |= 1 << c;
        }
        if (m === 0 || m === 255) continue;
        let sx = 0,
          sy = 0,
          sz = 0,
          n = 0;
        for (const [a, b] of EDGES) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          n++;
          sx += (a & 1) + t * ((b & 1) - (a & 1));
          sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
          sz += (a >> 2) + t * ((b >> 2) - (a >> 2));
        }
        vertex[id(i, j, k)] = P.length / 3;
        P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
      }
  const I = [];
  const quad = (a, b, c, d, flip) => {
    if (min(a, b, c, d) < 0) return;
    if (flip) I.push(a, c, b, a, d, c);
    else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = g[id(i, j, k)] < 0;
        if (s !== g[id(i + 1, j, k)] < 0)
          quad(vertex[id(i, j - 1, k - 1)], vertex[id(i, j, k - 1)], vertex[id(i, j, k)], vertex[id(i, j - 1, k)], !s);
        if (s !== g[id(i, j + 1, k)] < 0)
          quad(vertex[id(i - 1, j, k - 1)], vertex[id(i - 1, j, k)], vertex[id(i, j, k)], vertex[id(i, j, k - 1)], !s);
        if (s !== g[id(i, j, k + 1)] < 0)
          quad(vertex[id(i - 1, j - 1, k)], vertex[id(i, j - 1, k)], vertex[id(i, j, k)], vertex[id(i - 1, j, k)], !s);
      }
  // Normals from the field itself, and a stone colour: dark in the crevices, stained by rain.
  const N = [];
  const C = [];
  const e = h * 0.6;
  const DARK = [0.0123, 0.0086, 0.006];
  const LIGHT = [0.4072, 0.3278, 0.2159];
  for (let q = 0; q < P.length; q += 3) {
    const [x, y, z] = [P[q], P[q + 1], P[q + 2]];
    let a = f(x + e, y, z) - f(x - e, y, z),
      b = f(x, y + e, z) - f(x, y - e, z),
      c = f(x, y, z + e) - f(x, y, z - e);
    const l = hypot(a, b, c) || 1;
    N.push((a /= l), (b /= l), (c /= l));
    let open = 0;
    for (const r of [0.018, 0.05, 0.12]) open += clamp(f(x + a * r, y + b * r, z + c * r) / r, 0, 1) / 3;
    const shade = clamp((open - 0.3) / 0.68, 0, 1) ** 1.25;
    const broad = clamp((noise(x * 2.6, y * 2.6, z * 2.6) * 0.6 + noise(x * 6.5, y * 6.5, z * 6.5) * 0.4 + 0.44) / 0.76, 0, 1);
    const run = clamp((noise(x * 16, y * 1.6, z * 16) + 0.5) / 0.7, 0, 1);
    const stain = (0.5 + 0.6 * broad) * (0.76 + 0.29 * run);
    for (let i = 0; i < 3; i++) C.push(min(1, (DARK[i] + (LIGHT[i] - DARK[i]) * shade) * stain));
  }
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), I: new Uint32Array(I) };
}

/** Reduces a mesh to about `triangles`, keeping only the vertices still used. */
function reduce(m, triangles) {
  const [index] = MeshoptSimplifier.simplify(m.I, m.P, 3, triangles * 3, 0.02);
  const map = new Map();
  const P = [],
    N = [],
    C = [],
    I = [];
  for (const i of index) {
    if (!map.has(i)) {
      map.set(i, map.size);
      for (const [from, to] of [
        [m.P, P],
        [m.N, N],
        [m.C, C],
      ])
        to.push(from[i * 3], from[i * 3 + 1], from[i * 3 + 2]);
    }
    I.push(map.get(i));
  }
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), I: new Uint32Array(I) };
}

/** Writes named meshes to a plain GLB file. */
function writeGlb(file, meshes) {
  const json = {
    asset: { version: '2.0', generator: 'build-devils-house.mjs' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [{ name: 'stone', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.86 } }],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const parts = [];
  let offset = 0;
  const accessor = (data, type, target, extra = {}) => {
    parts.push(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.byteLength, target });
    offset += data.byteLength;
    json.accessors.push({
      bufferView: json.bufferViews.length - 1,
      componentType: data instanceof Uint32Array ? 5125 : 5126,
      count: data.length / (type === 'SCALAR' ? 1 : 3),
      type,
      ...extra,
    });
    return json.accessors.length - 1;
  };
  for (const [name, m] of meshes) {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    m.P.forEach((v, i) => {
      lo[i % 3] = min(lo[i % 3], v);
      hi[i % 3] = max(hi[i % 3], v);
    });
    const attributes = {
      POSITION: accessor(m.P, 'VEC3', 34962, { min: lo, max: hi }),
      NORMAL: accessor(m.N, 'VEC3', 34962),
      COLOR_0: accessor(m.C, 'VEC3', 34962),
    };
    json.meshes.push({ name, primitives: [{ attributes, indices: accessor(m.I, 'SCALAR', 34963), material: 0 }] });
    json.nodes.push({ name, mesh: json.meshes.length - 1 });
    json.scenes[0].nodes.push(json.nodes.length - 1);
  }
  json.buffers.push({ byteLength: offset });
  const text = Buffer.from(JSON.stringify(json));
  const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const chunk = (type, data) => {
    const h = Buffer.alloc(8);
    h.writeUInt32LE(data.length, 0);
    h.writeUInt32LE(type, 4);
    return Buffer.concat([h, data]);
  };
  const bodyParts = Buffer.concat([chunk(0x4e4f534a, head), chunk(0x004e4942, Buffer.concat(parts))]);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + bodyParts.length, 8);
  writeFileSync(file, Buffer.concat([header, bodyParts]));
}

// ------------------------------------------------------------------ Surfaces

const SIZE = 1024;
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${body}</svg>`);

/** Small spots all over the tile, repeated across its edges so it still tiles. */
function spots(r, count, size, fill) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = r() * SIZE,
      y = r() * SIZE,
      rx = size * (0.3 + r()),
      ry = rx * (0.4 + r() * 0.6),
      a = (r() * 180) | 0,
      c = fill(r());
    for (const dx of x < rx ? [0, SIZE] : x > SIZE - rx ? [0, -SIZE] : [0])
      for (const dy of y < rx ? [0, SIZE] : y > SIZE - rx ? [0, -SIZE] : [0]) {
        const cx = (x + dx).toFixed(1),
          cy = (y + dy).toFixed(1);
        out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${a} ${cx} ${cy})" ${c}/>`;
      }
  }
  return out;
}
/** A CSS colour from hue (degrees), saturation and lightness in linear light, as the renderer mixes them. */
function linearHsl(hue, saturation, lightness) {
  const channel = (n) => {
    const k = (n + hue / 30) % 12;
    const c = lightness - saturation * min(lightness, 1 - lightness) * max(-1, min(k - 3, 9 - k, 1));
    return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  };
  return `rgb(${channel(0)},${channel(8)},${channel(4)})`;
}
const ink = (rgb, opacity) => `fill="rgb(${rgb})" fill-opacity="${opacity}"`;

/** Red Guelders brick with pale joints, 10 stretchers by 32 courses (2.2 m across). */
function brick() {
  const r = random(91),
    rows = 32,
    cols = 10,
    h = SIZE / rows,
    w = SIZE / cols;
  let colour = `<rect width="100%" height="100%" fill="#75695b"/>`,
    height = `<rect width="100%" height="100%" fill="#383838"/>`;
  for (let y = 0; y < rows; y++)
    for (let x = -1; x <= cols; x++) {
      const seed = ((x + cols) % cols) * 31 + y * 17,
        q = (((sin(seed * 12.9) * 43758) % 1) + 1) % 1,
        t = (q * 7) % 1;
      const at = `x="${((x + (y % 2) / 2) * w + 2.5).toFixed(1)}" y="${(y * h + 2.5).toFixed(1)}" width="${(w - 5).toFixed(1)}" height="${(h - 5).toFixed(1)}" rx="4"`;
      colour += `<rect ${at} fill="${q > 0.9 ? linearHsl(11, 0.16, 0.2) : linearHsl(11 + q * 10, 0.46 + q * 0.18, 0.16 + t * 0.1)}"/>`;
      const g = (165 + ((q * 13) % 1) * 70) | 0;
      height += `<rect ${at} fill="rgb(${g},${g},${g})"/>`;
    }
  return [
    colour + spots(r, 5000, 5, (v) => (v > 0.5 ? ink('40,24,18', 0.16) : ink('214,190,160', 0.1))),
    height + spots(r, 5000, 3, () => ink('60,60,60', 0.25)),
    3,
  ];
}

/** Weathered sandstone in blocks half a metre high (2 m across). */
function sandstone() {
  const r = random(47);
  let colour = `<rect width="100%" height="100%" fill="#9c8c72"/>`,
    height = `<rect width="100%" height="100%" fill="#c0c0c0"/>`,
    joints = '';
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 3; x++) {
      const l = ((r() - 0.5) * 26) | 0,
        left = ((x + (y % 2) / 2) * SIZE) / 3;
      for (const o of [0, -SIZE])
        colour += `<rect x="${left + o}" y="${y * 256}" width="${SIZE / 3}" height="256" ${ink(`${150 + l},${134 + l},${108 + l}`, 0.75)}/>`;
      joints += `<rect x="${(left % SIZE) - 2}" y="${y * 256}" width="4" height="256"/>`;
    }
  for (let y = 0; y < 4; y++) joints += `<rect x="0" y="${y * 256 - 2}" width="${SIZE}" height="4"/>`;
  colour +=
    spots(r, 900, 46, (v) => (v > 0.45 ? ink('62,52,42', 0.05) : ink('214,200,170', 0.05))) +
    spots(r, 9000, 2.6, (v) => (v > 0.5 ? ink('50,42,34', 0.2) : ink('225,212,185', 0.16)));
  height += spots(r, 9000, 3.4, (v) => (v > 0.5 ? ink('90,90,90', 0.3) : ink('255,255,255', 0.25)));
  return [`${colour}<g fill="#3a3026" fill-opacity=".55">${joints}</g>`, `${height}<g fill="#404040">${joints}</g>`, 2];
}

/** Slates, 14 rows of 10 (2.6 m across). */
function slate() {
  const r = random(13),
    rows = 14,
    cols = 10,
    h = SIZE / rows,
    w = SIZE / cols;
  let colour = '',
    height = `<defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#555"/><stop offset=".92" stop-color="#ddd"/><stop offset="1" stop-color="#222"/></linearGradient></defs>`;
  for (let y = 0; y < rows; y++) {
    const tone = Array.from({ length: cols }, () => (44 + r() * 26) | 0);
    for (let x = -1; x <= cols; x++) {
      const l = tone[(x + cols) % cols],
        px = ((x + (y % 2) / 2) * w).toFixed(1),
        py = (y * h).toFixed(1);
      colour += `<rect x="${px}" y="${py}" width="${w + 1}" height="${h + 1}" fill="rgb(${l},${l + 5},${l + 14})"/><path d="M${px} ${py}h3v${h}h-3zM${px} ${(y + 1) * h - 6}h${w}v6h-${w}z" fill="#080a10" fill-opacity=".8"/>`;
      height += `<rect x="${px}" y="${py}" width="${w + 1}" height="${h}" fill="url(#s)"/><rect x="${px}" y="${py}" width="3" height="${h}" fill="#333"/>`;
    }
  }
  return [colour, height, 2.2];
}

/** Draws a surface and turns its height picture into a normal map (OpenGL direction, like the others). */
async function surface(name, [colour, height, strength]) {
  await sharp(svg(colour))
    .jpeg({ quality: 74, mozjpeg: true })
    .toFile(join(OUT, `${name}.jpg`));
  const { data } = await sharp(svg(height)).flatten().greyscale().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] / 255;
  const out = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength,
        dy = (at(x, y + 1) - at(x, y - 1)) * strength,
        l = hypot(dx, dy, 1),
        i = (y * SIZE + x) * 3;
      out[i] = (dx / l) * 127 + 128;
      out[i + 1] = (dy / l) * 127 + 128;
      out[i + 2] = (1 / l) * 127 + 128;
    }
  await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .resize(768)
    .jpeg({ quality: 78, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(join(OUT, `${name}-normal.jpg`));
}

// ------------------------------------------------------------------ Build

const BODY = [[-0.52, -0.05, -0.4], [0.52, 2.8, 1.12], 0.0105];
const FIGURES = [
  // Seen from the street: the devil on the left, in the middle and on the right.
  ['devil-left', devil({ turn: 0.28, tash: 0.0, beard: 0.45, horn: HORN_UP }), BODY, 24_000],
  ['devil-middle', devil({ turn: 0.12, tash: 0.02, beard: 0, horn: HORN_SIDE }), BODY, 26_000],
  ['devil-right', devil({ turn: -0.22, tash: 0.03, beard: 0.95, horn: HORN_RAM }), BODY, 24_000],
  ['head-bearded', mask({ tash: 0.02, beard: 1, horn: HORN_RAM }), [[-0.34, -0.45, -0.26], [0.34, 0.34, 0.26], 0.009], 2_200],
  ['head-horned', mask({ tash: 0, beard: 0, horn: HORN_UP }), [[-0.34, -0.3, -0.26], [0.34, 0.36, 0.26], 0.012], 1_200],
  ['knight', knight, [[-0.55, -0.03, -0.28], [0.55, 1.88, 0.36], 0.014], 6_000],
];

if (!isMainThread) {
  // One figure per worker: sculpting is the slow part.
  const [, f, [lo, hi, h], triangles] = FIGURES[workerData];
  await MeshoptSimplifier.ready;
  parentPort.postMessage(reduce(mesh(f, lo, hi, h), triangles));
  process.exit(0);
}

mkdirSync(OUT, { recursive: true });
const meshes = await Promise.all(
  FIGURES.map(
    ([name], i) =>
      new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: i });
        worker.once('error', reject);
        worker.once('message', (m) => {
          console.log(name, m.I.length / 3, 'triangles');
          resolve([name, m]);
        });
      }),
  ),
);
const raw = join(OUT, 'figures.raw.glb');
writeGlb(raw, meshes);
execFileSync(join('node_modules', '.bin', 'gltf-transform'), ['meshopt', raw, join(OUT, 'figures.glb'), '--level', 'medium'], { stdio: 'inherit' });
rmSync(raw);
await Promise.all([surface('brick', brick()), surface('sandstone', sandstone()), surface('slate', slate())]);
for (const f of ['figures.glb', 'brick.jpg', 'brick-normal.jpg', 'sandstone.jpg', 'sandstone-normal.jpg', 'slate.jpg', 'slate-normal.jpg'])
  console.log(f, Math.round(statSync(join(OUT, f)).size / 1024), 'KB');
