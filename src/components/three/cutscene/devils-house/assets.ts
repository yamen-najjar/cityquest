// The files made for this set by scripts/build-devils-house.mjs. Fetched once per page and shared, like the
// Poly Haven files in ../../assets.ts.
import * as THREE from 'three';
import { gltf, texture } from '../../assets';
import type { Devil, Head } from './building';

const BASE = '/assets/duivelshuis';

export type HouseSurface = 'brick' | 'sandstone' | 'slate';
/** How many metres one tile of each surface covers. */
const METRES: Record<HouseSurface, number> = { brick: 2.2, sandstone: 2, slate: 2.6 };
const SURFACES = Object.keys(METRES) as HouseSurface[];

/** The maps of a surface, for geometry whose UVs are in metres. */
export async function houseSurface(id: HouseSurface): Promise<{ map: THREE.Texture; normalMap: THREE.Texture }> {
  const [map, normalMap] = await Promise.all([texture(`${BASE}/${id}.jpg`, true), texture(`${BASE}/${id}-normal.jpg`, false)]);
  const sized = (t: THREE.Texture) => {
    const copy = t.clone();
    copy.repeat.setScalar(1 / METRES[id]);
    copy.needsUpdate = true;
    return copy;
  };
  return { map: sized(map), normalMap: sized(normalMap) };
}

export type Figure = Devil | Head | 'knight';

/** The sculpted figures by name; `matrix` undoes the compression of the file. */
export async function figures(): Promise<(name: Figure) => { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const file = await gltf(`${BASE}/figures.glb`);
  file.scene.updateMatrixWorld(true);
  return (name) => {
    let found: THREE.Mesh | undefined;
    file.scene.getObjectByName(name)?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
    if (!found) throw new Error(`figures.glb has no “${name}”`);
    return { geometry: found.geometry, matrix: found.matrixWorld };
  };
}

/** Fetches every file of the set ahead of time. */
export function loadHouseFiles(): Promise<unknown> {
  return Promise.all([gltf(`${BASE}/figures.glb`), ...SURFACES.map(houseSurface)]);
}
