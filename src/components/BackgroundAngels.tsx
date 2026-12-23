import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createAngelBodyTexture, createAngelWingTexture } from '../utils/glowTextures';
import { prefersReducedMotion } from './TreeControls';

interface AngelSpec {
  /** Resting place as a share of the visible width, from -0.5 (left) to 0.5 (right) */
  across: number;
  y: number;
  size: number;
  opacity: number;
  /** 1 faces right, -1 faces left */
  facing: 1 | -1;
  phase: number;
}

const DISTANCE_BEHIND_TREE = 3;

const ANGELS: AngelSpec[] = [
  { across: -0.33, y: 2.75, size: 1.3, opacity: 0.2, facing: 1, phase: 0 },
  { across: 0.34, y: 2.2, size: 1.1, opacity: 0.16, facing: -1, phase: 2.1 },
  { across: -0.37, y: 0.95, size: 0.85, opacity: 0.11, facing: 1, phase: 4.2 },
];

/** Faint paper angels drifting behind the tree. Must sit in a group that follows the camera. */
export function BackgroundAngels() {
  const groupRef = useRef<THREE.Group>(null);
  const isStill = useMemo(prefersReducedMotion, []);
  const bodyTexture = useMemo(() => createAngelBodyTexture(), []);
  const wingTexture = useMemo(() => createAngelWingTexture(), []);

  // Hinge the wing on the bottom-right corner of its picture, where the feathers meet
  const wingGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(0.72, 0.72);
    geometry.translate(-0.275, 0.242, 0);
    return geometry;
  }, []);

  useEffect(() => {
    return () => {
      bodyTexture.dispose();
      wingTexture.dispose();
      wingGeometry.dispose();
    };
  }, [bodyTexture, wingTexture, wingGeometry]);

  useFrame(({ clock, camera, size }) => {
    if (!groupRef.current) return;
    const t = isStill ? 0 : clock.getElapsedTime();
    const distance = Math.hypot(camera.position.x, camera.position.z) + DISTANCE_BEHIND_TREE;
    const visibleWidth =
      (2 * distance * (size.width / Math.max(size.height, 1))) / camera.projectionMatrix.elements[5];
    // Wide screens keep the angels near the tree, and narrow ones shrink them to fit
    const spread = Math.min(visibleWidth, 9);
    const scale = THREE.MathUtils.clamp(visibleWidth / 6.5, 0.7, 1);

    groupRef.current.children.forEach((angel, i) => {
      const { across, y, size: angelSize, facing, phase } = ANGELS[i];
      angel.position.set(
        across * spread + Math.sin(t * 0.13 + phase) * 0.3 * scale,
        y + Math.sin(t * 0.4 + phase) * 0.12,
        -DISTANCE_BEHIND_TREE
      );
      angel.rotation.z = Math.sin(t * 0.3 + phase) * 0.06;
      angel.scale.set(angelSize * scale * facing, angelSize * scale, 1);

      const flap = Math.sin(t * 1.1 + phase);
      angel.children[0].rotation.z = -0.34 + flap * 0.1;
      angel.children[1].rotation.z = flap * 0.13;
    });
  });

  return (
    <group ref={groupRef}>
      {ANGELS.map(({ opacity, phase }) => {
        const material = (map: THREE.Texture, strength: number) => (
          <meshBasicMaterial
            map={map}
            color={SCENE_PALETTE.angel}
            transparent
            opacity={opacity * strength}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        );
        return (
          <group key={phase}>
            <mesh geometry={wingGeometry} position={[0.03, 0.1, 0]} renderOrder={-5} raycast={() => null}>
              {material(wingTexture, 0.55)}
            </mesh>
            <mesh geometry={wingGeometry} position={[0.03, 0.08, 0]} renderOrder={-4} raycast={() => null}>
              {material(wingTexture, 0.85)}
            </mesh>
            <mesh renderOrder={-3} raycast={() => null}>
              <planeGeometry args={[1, 1]} />
              {material(bodyTexture, 1)}
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
