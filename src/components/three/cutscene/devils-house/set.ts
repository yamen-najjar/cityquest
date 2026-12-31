// The Devil's House at night: the house, the square around it, the sky and the light. The stone figures and
// the brick, sandstone and slate are our own files (scripts/build-devils-house.mjs); the paving, the door and
// the night light are the Poly Haven files the other street sets use too.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { model, surface, tiledPlane } from '../../assets';
import { figures, houseSurface } from './assets';
import { devilsHouse, type DevilsHouse, type Head } from './building';
import type { Part } from './kit';
import { panes, shutter } from './paint';

/** The street corner the first shot is taken from; the moon stands behind the knight, seen from here. */
const VIEWPOINT = new THREE.Vector3(-17, 1.75, 20.5);
const KNIGHT = new THREE.Vector3(0.28, 21.05, -0.35);
/** The sky, the furthest thing in this set, is this far away. */
const SKY = 170;

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...p });

async function materials(): Promise<Record<Part, THREE.Material>> {
  const [brick, stone, slate] = await Promise.all([houseSurface('brick'), houseSurface('sandstone'), houseSurface('slate')]);
  return {
    brick: std({ ...brick, roughness: 0.92 }),
    stone: std({ ...stone, color: 0xe9e0d0, roughness: 0.9 }),
    slate: std({ ...slate, roughness: 0.42, metalness: 0.15 }),
    copper: std({ color: 0x5fa48c, roughness: 0.62, metalness: 0.25 }),
    iron: std({ color: 0x14161a, roughness: 0.45, metalness: 0.7 }),
    frame: std({ color: 0xcfc4a8, roughness: 0.6 }),
    glassLit: std({ color: 0x120a04, emissive: 0xffffff, emissiveMap: panes(true), emissiveIntensity: 0.4, roughness: 0.45 }),
    glassDark: std({ map: panes(false), roughness: 0.16, metalness: 0.55 }),
    shutterX: std({ map: shutter('hourglass'), roughness: 0.55 }),
    shutterZ: std({ map: shutter('zigzag'), roughness: 0.55 }),
    gold: std({ color: 0xf0b545, metalness: 0.9, roughness: 0.3 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.5), side: THREE.DoubleSide }),
  };
}

function still<T extends THREE.Mesh>(mesh: T): T {
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// The geometry never changes, so it is built once per page and shared by the four scenes that use it.
let built: DevilsHouse | undefined;

async function house(): Promise<THREE.Group> {
  const group = new THREE.Group();
  const [mats, figure, door] = await Promise.all([materials(), figures(), model('large_castle_door')]);
  const { parts, heads, devils, door: doorAt } = (built ??= devilsHouse());
  for (const [part, geometry] of parts) group.add(still(new THREE.Mesh(geometry, mats[part])));

  const carved = std({ vertexColors: true, roughness: 0.86 });
  const put = (name: Parameters<typeof figure>[0], at: THREE.Vector3, turn: number, scale = 1) => {
    const { geometry, matrix } = figure(name);
    const mesh = still(new THREE.Mesh(geometry, carved));
    const place = new THREE.Matrix4().compose(
      at,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)),
      new THREE.Vector3(scale, scale, scale),
    );
    mesh.applyMatrix4(place.multiply(matrix));
    group.add(mesh);
  };
  // Each devil stands a little in front of its console.
  for (const d of devils) put(d.devil, new THREE.Vector3(d.x + Math.sin(d.turn) * 0.12, 0.93, d.z + Math.cos(d.turn) * 0.12), d.turn);
  put('knight', KNIGHT, -0.6, 1.45);
  for (const kind of ['head-bearded', 'head-horned'] satisfies Head[]) {
    const { geometry, matrix } = figure(kind);
    const list = heads.filter((h) => h.head === kind);
    const mesh = still(new THREE.InstancedMesh(geometry, carved, list.length));
    list.forEach((h, i) => mesh.setMatrixAt(i, h.matrix.clone().multiply(matrix)));
    group.add(mesh);
  }

  // The knight's lance.
  const pole = still(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.1, 6), mats.copper));
  pole.position.set(-0.05, 23.1, 0.28);
  pole.rotation.z = 0.12;
  const blade = still(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 4), mats.copper));
  blade.position.set(-0.32, 25.35, 0.28);
  blade.rotation.z = 0.12;
  blade.scale.z = 0.3;
  group.add(pole, blade);

  // The oak door under the bay, stretched to fill its stone frame.
  const box = new THREE.Box3().setFromObject(door);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  door.position.set(-centre.x, -box.min.y, -centre.z);
  const frame = new THREE.Group().add(door);
  frame.scale.set(2.05 / size.x, 3.12 / size.y, 0.9);
  frame.rotation.y = -Math.PI / 2;
  frame.position.copy(doorAt);
  group.add(frame);
  return group;
}

/** Drifting cloud, a few stars, and the moon with its halo behind the knight. */
function sky(root: THREE.Object3D) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(SKY, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec3 d;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float noise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }
        float clouds(vec3 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.26 + noise(p * 4.3) * 0.14 + noise(p * 8.7) * 0.1; }
        void main() {
          vec3 v = normalize(d);
          float y = max(v.y, 0.0);
          vec3 c = mix(vec3(0.030, 0.058, 0.125), vec3(0.0035, 0.007, 0.02), smoothstep(0.0, 0.75, y));
          vec3 q = v / (y + 0.28) * 2.1;
          q.x *= 0.55;
          float cloud = smoothstep(0.42, 0.78, clouds(q + clouds(q * 1.7) * 0.9)) * smoothstep(0.0, 0.2, y);
          c += vec3(0.030, 0.043, 0.075) * cloud;
          vec3 g = v * 230.0, id = floor(g);
          float star = step(0.9988, hash(id)) * smoothstep(0.22, 0.05, length(fract(g) - 0.5));
          c += vec3(0.75, 0.82, 1.0) * star * hash(id + 7.0) * (1.0 - cloud) * step(0.12, y);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  dome.position.set(VIEWPOINT.x, 0, VIEWPOINT.z);

  const towards = KNIGHT.clone().setY(23.6).sub(VIEWPOINT).normalize();
  const at = VIEWPOINT.clone()
    .addScaledVector(towards, 150)
    .add(new THREE.Vector3(3, 1.5, 0));
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 40, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.86, 0.79, 0.64), fog: false }),
  );
  moon.position.copy(at);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const glow = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
  for (let i = 0; i <= 20; i++) {
    const r = i / 20;
    glow.addColorStop(r, `rgba(170,185,220,${(0.5 * Math.exp(-(r ** 1.3) * 4.2) * (1 - r)).toFixed(4)})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  halo.scale.setScalar(75);
  halo.position.copy(at).addScaledVector(towards, 6);
  root.add(dome, moon, halo);
}

/** Two rows of gabled silhouettes all around, with here and there a lit window. */
function skyline(root: THREE.Object3D) {
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const windows: THREE.BufferGeometry[] = [];
  for (const [color, distance, taller] of [
    [0x17243f, 98, 1.5],
    [0x0e182c, 72, 1],
  ] as const) {
    const houses: THREE.BufferGeometry[] = [];
    for (let angle = -Math.PI; angle < Math.PI;) {
      const w = 6 + random() * 5,
        h = (6 + random() * 4) * taller,
        half = w / 2 + 0.05,
        gable = random();
      const outline: [number, number][] = [
        [half, 0],
        [half, h],
      ];
      if (gable < 0.35) for (let i = 0; i < 4; i++) outline.push([half * (1 - (i + 1) / 5), h + i], [half * (1 - (i + 1) / 5), h + i + 1]);
      else if (gable < 0.75) outline.push([0, h + w * 0.55]);
      else outline.push([half * 0.7, h + 2.4]);
      const mirrored = [...outline]
        .reverse()
        .filter(([x]) => x > 0)
        .map(([x, y]): [number, number] => [-x, y]);
      const at = angle + w / distance / 2;
      const place = new THREE.Matrix4()
        .makeRotationY(-at)
        .setPosition(VIEWPOINT.x + Math.sin(at) * distance, 0, VIEWPOINT.z - Math.cos(at) * distance);
      houses.push(new THREE.ShapeGeometry(new THREE.Shape([...outline, ...mirrored].map(([x, y]) => new THREE.Vector2(x, y)))).applyMatrix4(place));
      if (taller === 1) {
        for (let i = 0; i < 6; i++) {
          if (random() > 0.6)
            windows.push(
              new THREE.PlaneGeometry(0.5, 0.85).translate((random() - 0.5) * w * 0.7, 1.8 + Math.floor(random() * 3) * 2.2, 0.2).applyMatrix4(place),
            );
        }
      }
      angle += w / distance;
    }
    root.add(new THREE.Mesh(mergeGeometries(houses), new THREE.MeshBasicMaterial({ color, fog: false })));
  }
  root.add(new THREE.Mesh(mergeGeometries(windows), new THREE.MeshBasicMaterial({ color: 0x8a5a2a, fog: false })));
}

function light(root: THREE.Object3D) {
  const moon = new THREE.DirectionalLight(0xb0c3ee, 1.25);
  moon.position.set(-14, 30, 26);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -22, near: 1, far: 90 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.05;
  root.add(moon, new THREE.HemisphereLight(0x7d93c4, 0x33241a, 0.5));

  const point = (color: number, intensity: number, at: [number, number, number], distance: number) => {
    const l = new THREE.PointLight(color, intensity, distance, 1.8);
    l.position.set(...at);
    root.add(l);
  };
  const spot = (color: number, intensity: number, at: [number, number, number], to: [number, number, number], angle: number, distance: number) => {
    const l = new THREE.SpotLight(color, intensity, distance, angle, 0.8, 1.5);
    l.position.set(...at);
    l.target.position.set(...to);
    root.add(l, l.target);
    return l;
  };
  spot(0xffab58, 60, [6.5, 4.2, 1.9], [6.5, 0, 0.6], 1.2, 14); // in the arcade, under its roof
  point(0xffa347, 8, [0.1, 3.25, -5.9], 9); // under the bay
  // The three devils: a warm lamp low on their left, moonlight from high on the other side.
  const lamp = spot(0xffb468, 46, [-2.9, 0.9, -1.7], [-0.95, 2.55, -4.75], 0.62, 12);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0008;
  spot(0x7fa4f2, 42, [-4.2, 4.6, -8.8], [-0.95, 2.5, -4.75], 0.55, 16);
  // Up the bay and along the wing.
  spot(0xffcf9c, 88, [-9, 0.4, 5], [-0.8, 12, -3.5], 0.55, 40);
  spot(0xffcf9c, 34, [-10, 0.4, -13], [0, 8.5, -16], 0.85, 40);
  point(0xffb060, 50, [-13, 4.6, 4], 22); // a street lamp out of the picture
}

/** Builds the whole set into `root`. */
export async function buildDevilsHouse(scene: THREE.Scene, root: THREE.Object3D): Promise<{ far: number }> {
  scene.fog = new THREE.Fog(0x1a2946, 40, 150);
  const [building, paving] = await Promise.all([house(), surface('cobblestone_floor_001')]);
  paving.color.setRGB(2, 1.75, 1.6);
  paving.roughness = 0.6;
  const ground = new THREE.Mesh(tiledPlane(260, 260, 2.6), paving);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  sky(root);
  skyline(root);
  light(root);
  root.add(building, ground);
  return { far: SKY + 70 };
}
