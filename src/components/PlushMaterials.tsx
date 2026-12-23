import type * as THREE from 'three';
import { createPileTexture } from '../utils/plushGeometry';

// Shared by every plush, in the same way as the felt texture on charms
let sharedPileTexture: THREE.DataTexture | null = null;
function getSharedPileTexture(): THREE.DataTexture {
  if (!sharedPileTexture) {
    sharedPileTexture = createPileTexture();
  }
  return sharedPileTexture;
}

export function PlushBodyMaterial() {
  return <meshStandardMaterial vertexColors roughness={1} />;
}

export function PlushPileMaterial() {
  return (
    <meshStandardMaterial
      map={getSharedPileTexture()}
      vertexColors
      alphaTest={0.5}
      alphaToCoverage
      roughness={1}
    />
  );
}
