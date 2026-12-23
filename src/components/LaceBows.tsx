import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createLaceBowGeometry } from '../utils/craftGeometry';
import { createLaceTexture } from '../utils/laceTexture';
import { BOW_PLACES, BOW_WIDTH, type SurfaceProbe } from '../utils/treeTrimmings';

// Shared by the bows on the tree and the ones the plush heads wear
let sharedLace: THREE.CanvasTexture | null = null;
function getSharedLace(): THREE.CanvasTexture {
  if (!sharedLace) {
    sharedLace = createLaceTexture();
  }
  return sharedLace;
}

export function LaceMaterial() {
  return (
    <meshStandardMaterial
      map={getSharedLace()}
      alphaTest={0.4}
      side={THREE.DoubleSide}
      roughness={0.85}
    />
  );
}

/** Dainty red and white lace bows tied between the charm spots. */
export function LaceBows({ getSurfaceRadius }: { getSurfaceRadius: SurfaceProbe }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => createLaceBowGeometry(BOW_WIDTH), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const bow = new THREE.Object3D();
    bow.rotation.order = 'YXZ';
    BOW_PLACES.forEach(({ y, angle, lean }, i) => {
      const radius = getSurfaceRadius(y, angle) + 0.075;
      bow.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      bow.rotation.set(-lean, Math.PI / 2 - angle, Math.sin(i * 2.4) * 0.2);
      bow.updateMatrix();
      mesh.setMatrixAt(i, bow.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [getSurfaceRadius]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, BOW_PLACES.length]}
      castShadow
      raycast={() => null}
    >
      <LaceMaterial />
    </instancedMesh>
  );
}
