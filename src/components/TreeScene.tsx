import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharmData } from '../types/charm';
import { PaperTree } from './PaperTree';
import { Snowfall } from './Snowfall';

/**
 * Keeps the tree framed across desktop and mobile viewports:
 * - Tree bottom sits ~1/5 (20%) from the bottom of the viewport
 * - Leaves ~16% breathing room above the star topper
 * - Pulls back automatically on narrow/portrait screens so boughs never clip horizontally
 */
function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(size.height, 1);
    const fovRad = THREE.MathUtils.degToRad(persp.fov);
    const tanHalfFov = Math.tan(fovRad / 2);

    // Tree spans y in [-0.05, 3.07] (height ~3.12)
    // Target visible height = 4.85 -> 20% below (-1.02) and 16% above (3.83)
    const targetCenterY = 1.4;
    const visibleHeight = 4.85;
    const zForHeight = visibleHeight / 2 / tanHalfFov;

    // Ensure bottom tier (diameter ~2.64) fits comfortably on narrow screens
    const minVisibleWidth = 3.4;
    const zForWidth = minVisibleWidth / 2 / (tanHalfFov * aspect);

    const z = Math.max(zForHeight, zForWidth);
    persp.position.set(0, targetCenterY, z);
    persp.lookAt(0, targetCenterY, 0);
    persp.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

interface TreeSceneProps {
  charms: CharmData[];
  onSelectCharm?: (charm: CharmData) => void;
}

export function TreeScene({ charms, onSelectCharm }: TreeSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.4, 7.05], fov: 38 }}
      gl={{ alpha: true, antialias: true }}
      className="h-full w-full"
    >
      <ResponsiveCamera />

      {/* Soft natural craft lighting */}
      <hemisphereLight args={['#fff9eb', '#d2b48c', 0.85]} />
      <directionalLight
        position={[3.5, 5.5, 4]}
        intensity={1.25}
        color="#fff4dc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={15}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#f5d5a7" />

      {/* Ground shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.055, 0]} receiveShadow>
        <circleGeometry args={[2.6, 36]} />
        <shadowMaterial transparent opacity={0.14} />
      </mesh>

      <Snowfall />
      <PaperTree charms={charms} onSelectCharm={onSelectCharm} />
    </Canvas>
  );
}
