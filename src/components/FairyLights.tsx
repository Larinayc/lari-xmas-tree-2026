import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { GlowPoints } from './GlowPoints';

interface FairyLightsProps {
  positions: THREE.Vector3[];
}

/** Warm bulbs with a gentle twinkling halo. */
export function FairyLights({ positions }: FairyLightsProps) {
  const bulbsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const bulbs = bulbsRef.current;
    if (!bulbs) return;
    const matrix = new THREE.Matrix4();
    positions.forEach((position, i) => bulbs.setMatrixAt(i, matrix.setPosition(position)));
    bulbs.instanceMatrix.needsUpdate = true;
    bulbs.computeBoundingSphere();
  }, [positions]);

  const glow = useMemo(
    () => ({
      positions: new Float32Array(positions.flatMap((p) => p.toArray())),
      sizes: new Float32Array(positions.length).fill(0.46),
      phases: Float32Array.from(positions, (_, i) => i * 2.4),
    }),
    [positions]
  );

  return (
    <>
      <instancedMesh
        ref={bulbsRef}
        args={[undefined, undefined, positions.length]}
        raycast={() => null}
      >
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshBasicMaterial color={SCENE_PALETTE.bulb} toneMapped={false} />
      </instancedMesh>
      <GlowPoints
        {...glow}
        color={SCENE_PALETTE.light.fairy}
        opacity={0.9}
        twinkle={0.45}
        lift={0.09}
      />
    </>
  );
}
