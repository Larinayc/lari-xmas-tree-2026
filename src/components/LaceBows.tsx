import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createBowGeometry } from '../utils/craftGeometry';
import { createLaceRibbonTexture } from '../utils/laceTexture';
import { BOW_PLACES, TRIMMING_WIDTH, type SurfaceProbe } from '../utils/treeTrimmings';

const BOW_COLORS = ['#fff1dc', '#e3aaa3', '#fff1dc'];

/** Bows lean back to rest on the sloping paper. */
const LEAN = 0.85;

/** Tiny lace-edged ribbon bows tied between the charm spots. */
export function LaceBows({ getSurfaceRadius }: { getSurfaceRadius: SurfaceProbe }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    () =>
      createBowGeometry({
        width: TRIMMING_WIDTH,
        height: TRIMMING_WIDTH * 0.56,
        tailLength: TRIMMING_WIDTH * 0.52,
        tailWidth: TRIMMING_WIDTH * 0.2,
      }),
    []
  );
  const lace = useMemo(() => createLaceRibbonTexture(), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const bow = new THREE.Object3D();
    bow.rotation.order = 'YXZ';
    BOW_PLACES.forEach(({ y, angle }, i) => {
      const radius = getSurfaceRadius(y, angle) + 0.03;
      bow.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      bow.rotation.set(-LEAN, Math.PI / 2 - angle, Math.sin(i * 2.4) * 0.2);
      bow.updateMatrix();
      mesh.setMatrixAt(i, bow.matrix);
      mesh.setColorAt(i, new THREE.Color(BOW_COLORS[i % BOW_COLORS.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [getSurfaceRadius]);

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, BOW_PLACES.length]} castShadow>
      <meshStandardMaterial map={lace} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.75} />
    </instancedMesh>
  );
}
