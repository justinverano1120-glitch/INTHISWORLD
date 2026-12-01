import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _rootInvMatrix = new THREE.Matrix4();
const _relMatrix = new THREE.Matrix4();

/**
 * Merges static child Mesh geometries inside a Group/Object3D into one Mesh per
 * unique (material, castShadow, receiveShadow) bucket, drastically reducing WebGL draw calls.
 */
export function mergeStaticGroupByMaterial(
  root: THREE.Object3D,
  options: { skipPredicate?: (mesh: THREE.Mesh) => boolean } = {}
): void {
  root.updateMatrixWorld(true);
  _rootInvMatrix.copy(root.matrixWorld).invert();

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geos: THREE.BufferGeometry[];
  }

  const buckets = new Map<string, Bucket>();
  const matIds = new WeakMap<THREE.Material, number>();
  let nextMatId = 1;
  const getMatId = (mat: THREE.Material) => {
    let id = matIds.get(mat);
    if (!id) {
      id = nextMatId++;
      matIds.set(mat, id);
    }
    return id;
  };

  const toRemove: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) return;
    if (options.skipPredicate?.(obj)) return;
    const geom = obj.geometry;
    if (!geom || !geom.attributes.position) return;

    const cloned = geom.clone();
    // Ensure consistent indexed/non-indexed or attributes cleanly match within bucket
    _relMatrix.multiplyMatrices(_rootInvMatrix, obj.matrixWorld);
    cloned.applyMatrix4(_relMatrix);

    const hasUv = Boolean(cloned.attributes.uv);
    const hasNormal = Boolean(cloned.attributes.normal);
    const key = `${getMatId(obj.material)}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${
      hasUv ? 1 : 0
    }|${hasNormal ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: obj.material,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        geos: [],
      };
      buckets.set(key, bucket);
    }
    bucket.geos.push(cloned);
    toRemove.push(obj);
  });

  if (toRemove.length <= 1) {
    // Cleanup temporary clones if nothing to merge
    buckets.forEach((b) => b.geos.forEach((g) => g.dispose()));
    return;
  }

  const mergedMeshes: THREE.Mesh[] = [];
  let allMergedOk = true;

  buckets.forEach((bucket) => {
    if (bucket.geos.length === 1) {
      const mesh = new THREE.Mesh(bucket.geos[0], bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mergedMeshes.push(mesh);
      return;
    }

    // Normalize non-indexed if mixed indexed/non-indexed exists in same bucket
    const firstIndexed = bucket.geos[0].index !== null;
    const normalized = bucket.geos.map((g) => {
      const needsUnindex = (g.index !== null) !== firstIndexed;
      const target = needsUnindex ? g.toNonIndexed() : g;
      // Strip tangent or extra attributes that only some geometries might have
      for (const attrName of Object.keys(target.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
          target.deleteAttribute(attrName);
        }
      }
      if (target !== g) g.dispose();
      return target;
    });

    const merged = mergeGeometries(normalized, false);
    normalized.forEach((g) => g.dispose());
    if (!merged) {
      allMergedOk = false;
      return;
    }
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mergedMeshes.push(mesh);
  });

  if (!allMergedOk) {
    mergedMeshes.forEach((m) => m.geometry.dispose());
    return;
  }

  for (const oldMesh of toRemove) {
    oldMesh.parent?.remove(oldMesh);
    oldMesh.geometry.dispose();
  }
  for (const m of mergedMeshes) {
    root.add(m);
  }
}

/**
 * Merges an array of simple static BufferGeometries placed with matrices into a single Mesh.
 */
export function mergePlacedGeometries(
  geos: THREE.BufferGeometry[],
  material: THREE.Material,
  options: { castShadow?: boolean; receiveShadow?: boolean } = {}
): THREE.Mesh | null {
  if (geos.length === 0) return null;
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  if (!merged) return null;
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = Boolean(options.castShadow);
  mesh.receiveShadow = Boolean(options.receiveShadow);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}
