// The two things on the Devil's House that are painted: the leaded panes and the shutters. Drawn on a canvas,
// one picture per window or shutter.
import * as THREE from 'three';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function picture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Leaded panes, dark or lit. The light behind them is strongest low in the window, where the lamp stands. */
export function panes(lit: boolean): THREE.CanvasTexture {
  const [c, ctx] = canvas(256, 512);
  let seed = lit ? 5 : 8;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (lit) {
    const glow = ctx.createRadialGradient(140, 370, 20, 128, 300, 330);
    glow.addColorStop(0, '#ffd994');
    glow.addColorStop(0.45, '#ee9c40');
    glow.addColorStop(1, '#6e3410');
    ctx.fillStyle = glow;
  } else {
    ctx.fillStyle = '#121a26';
  }
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = lit ? `rgba(70,28,4,${random() * 0.34})` : `rgba(120,150,190,${random() * 0.2})`;
      ctx.fillRect(x, y, 32, 32);
    }
  }
  ctx.strokeStyle = lit ? 'rgba(38,18,6,.95)' : '#05070b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= 256; x += 32) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
  }
  ctx.stroke();
  return picture(c);
}

/** Red and cream shutters: hourglasses on the wing, zigzags on the bay. */
export function shutter(pattern: 'hourglass' | 'zigzag'): THREE.CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#e6dcc2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#8e2320';
  const fill = (points: [number, number][]) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fill();
  };
  if (pattern === 'zigzag') {
    const steps = Array.from({ length: 9 }, (_, i) => i);
    for (const y of [40, 128, 216]) {
      fill([
        ...steps.map((i): [number, number] => [i * 32, y + (i % 2 ? -18 : 18)]),
        ...[...steps].reverse().map((i): [number, number] => [i * 32, y + (i % 2 ? 6 : 42)]),
      ]);
    }
  } else {
    for (const x of [0, 128]) {
      fill([
        [x + 6, 0],
        [x + 6, 256],
        [x + 64, 128],
      ]);
      fill([
        [x + 122, 0],
        [x + 122, 256],
        [x + 64, 128],
      ]);
    }
  }
  // The gap between the two leaves, and the edge.
  ctx.fillStyle = 'rgba(30,18,12,.75)';
  ctx.fillRect(126, 0, 4, 256);
  ctx.strokeStyle = 'rgba(30,18,12,.6)';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 256, 256);
  return picture(c);
}
