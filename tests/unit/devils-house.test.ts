import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { devilsHouse, NICHE } from '@/components/three/cutscene/devils-house/building';
import { preloadScene } from '@/components/three/cutscene/preload';
import { adventures, getAdventure } from '@/content/adventures';
import type { Scene } from '@/content/types';

// The preloader only needs to say which files it wants: nothing is fetched or decoded here.
const net = vi.hoisted(() => ({ asked: new Set<string>(), broken: '' }));
vi.mock('@/components/three/assets', async () => {
  const { Texture } = await import('three');
  const ask = async <T>(url: string, value: T) => {
    net.asked.add(url);
    if (url === net.broken) throw new Error(`${url}: failed`);
    return value;
  };
  return {
    texture: (url: string) => ask(url, new Texture()),
    gltf: (url: string) => ask(url, {}),
    surface: (id: string) => ask(`surface:${id}`, {}),
    hdri: (id: string) => ask(`hdri:${id}`, {}),
    model: (id: string) => ask(`model:${id}`, {}),
  };
});

const FOLDER = '/assets/duivelshuis';
const onDisk = (url: string) => join(process.cwd(), 'public', url);
const arnhem = getAdventure('het-duivelshuis')!;
const scenesOf = (id: string) => arnhem.chapters.find((c) => c.id === id)!.scenes!;

afterEach(() => {
  net.asked.clear();
  net.broken = '';
});

describe('the Devil’s House set', () => {
  it('is where the scenes at the real house play', () => {
    for (const id of ['duivels', 'aanklacht']) {
      expect(scenesOf(id).intro?.set, id).toBe('devils-house');
      expect(scenesOf(id).success?.set, id).toBe('devils-house');
    }
  });

  it('preloads every one of its own files, and each of them exists', async () => {
    await preloadScene(scenesOf('duivels').intro, true);
    const own = [...net.asked].filter((url) => url.startsWith(FOLDER));
    expect(own.sort()).toEqual(readdirSync(onDisk(FOLDER)).filter((f) => !f.startsWith('.') && !f.endsWith('.md')).map((f) => `${FOLDER}/${f}`).sort());
    for (const url of own) expect(existsSync(onDisk(url)), url).toBe(true);
  });

  it('a file that fails makes the offline download fail, but not the quiet preloading', async () => {
    net.broken = `${FOLDER}/figures.glb`;
    await expect(preloadScene(scenesOf('duivels').intro, true)).rejects.toThrow('figures.glb');
    await expect(preloadScene(scenesOf('duivels').intro)).resolves.toBeDefined();
  });

  it('has all sculpted figures in one file, small enough for a phone', () => {
    const file = readFileSync(onDisk(`${FOLDER}/figures.glb`));
    const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString()) as { nodes: { name?: string }[] };
    expect(json.nodes.map((n) => n.name)).toEqual(expect.arrayContaining(['devil-left', 'devil-middle', 'devil-right', 'head-bearded', 'head-horned', 'knight']));
    expect(file.length).toBeLessThan(800 * 1024);
  });
});

describe('the building', () => {
  const house = devilsHouse();

  it('is a handful of sound meshes, light enough for a phone', () => {
    expect(house.parts.size).toBeLessThanOrEqual(12);
    let triangles = 0;
    for (const [part, geometry] of house.parts) {
      const position = geometry.attributes.position!;
      triangles += position.count / 3;
      expect((position.array as Float32Array).every(Number.isFinite), part).toBe(true);
    }
    expect(triangles).toBeLessThan(50_000);
  });

  it('stands the devils left, middle and right as seen from the street', () => {
    expect(house.devils.map((d) => d.devil)).toEqual(['devil-left', 'devil-middle', 'devil-right']);
    // From the street you look along +x, so left to right is -z to +z.
    const z = house.devils.map((d) => d.z);
    expect([...z].sort((a, b) => a - b)).toEqual(z);
  });

  it('has a real niche under the middle devil, right behind the loose stone of the scenes', () => {
    const middle = house.devils[1]!;
    const stone = house.parts.get('stone')!;
    const mesh = new THREE.Mesh(stone, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const outward = new THREE.Vector3(Math.sin(middle.turn), 0, Math.cos(middle.turn));
    const depthAt = (y: number) => {
      const from = new THREE.Vector3(middle.x, y, middle.z).addScaledVector(outward, 2);
      return new THREE.Raycaster(from, outward.clone().negate()).intersectObject(mesh)[0]!.distance;
    };
    expect(depthAt(NICHE.middle) - depthAt(NICHE.middle + NICHE.height / 2 + 0.05)).toBeCloseTo(NICHE.depth, 2);

    for (const scene of [scenesOf('duivels').intro!, scenesOf('duivels').success!]) {
      const actor = scene.actors.find((a) => a.kind === 'loose-stone')!;
      const local = new THREE.Vector3(...actor.at).sub(new THREE.Vector3(middle.x, 0, middle.z)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -middle.turn);
      expect(local.x).toBeCloseTo(0, 1);
      expect(local.y).toBe(NICHE.middle);
      expect(Math.abs(local.z - 0.26)).toBeLessThan(0.02); // the front of the base
      expect(Math.abs(actor.turn! - middle.turn)).toBeLessThan(0.01);
    }
  });
});

describe('every cutscene', () => {
  const all: [string, Scene][] = [];
  for (const a of adventures) {
    for (const c of a.chapters) {
      if (c.scenes?.intro) all.push([`${a.slug}: ${c.id}, intro`, c.scenes.intro]);
      if (c.scenes?.success) all.push([`${a.slug}: ${c.id}, success`, c.scenes.success]);
    }
  }

  it.each(all)('%s only moves actors it has, within its own length', (_name, scene) => {
    const ids = scene.actors.map((a) => a.id);
    for (const action of scene.actions) {
      expect(ids).toContain(action.id);
      expect(action.t + action.d).toBeLessThanOrEqual(scene.duration + 0.001);
    }
    for (const shot of scene.shots) expect(shot.t).toBeLessThanOrEqual(scene.duration);
    for (const line of scene.lines ?? []) expect(line.t + line.d).toBeLessThanOrEqual(scene.duration + 0.5);
  });
});
