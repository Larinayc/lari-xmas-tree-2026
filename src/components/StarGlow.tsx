import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createHaloTexture } from '../utils/glowTextures';

const NEAR_GLOW = 0.4;
const WIDE_GLOW = 0.4;

/** Halo around the star topper that slowly brightens and dims. */
export function StarGlow({ position }: { position: [number, number, number] }) {
  const nearRef = useRef<THREE.SpriteMaterial>(null);
  const wideRef = useRef<THREE.SpriteMaterial>(null);
  const halo = useMemo(() => createHaloTexture(), []);

  useEffect(() => () => halo.dispose(), [halo]);

  useFrame(({ clock }) => {
    const breath = 0.9 + Math.sin(clock.getElapsedTime() * 0.9) * 0.1;
    if (nearRef.current) nearRef.current.opacity = NEAR_GLOW * breath;
    if (wideRef.current) wideRef.current.opacity = WIDE_GLOW * breath;
  });

  const material = {
    map: halo,
    color: SCENE_PALETTE.light.star,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  };

  return (
    <group position={position}>
      <sprite scale={1} raycast={() => null}>
        <spriteMaterial ref={nearRef} {...material} />
      </sprite>
      <sprite scale={2.6} raycast={() => null}>
        <spriteMaterial ref={wideRef} {...material} />
      </sprite>
    </group>
  );
}
