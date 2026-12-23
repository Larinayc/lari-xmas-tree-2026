import { useMemo } from 'react';
import type * as THREE from 'three';
import {
  createPileTexture,
  createPlushToyGeometries,
  type PlushColors,
  type PlushKind,
} from '../utils/plushGeometry';
import { TREE_FLOOR_Y } from '../utils/treeFloor';

interface PlushToySpec {
  id: string;
  kind: PlushKind;
  colors: PlushColors;
  /** Angle around the trunk */
  angle: number;
  radius: number;
  y: number;
  scale: number;
}

const CREAM_BUNNY: PlushColors = { fur: '#fff3e2', soft: '#e9aea8', ribbon: '#a8404f' };
const ROSE_BUNNY: PlushColors = { fur: '#e6b3ab', soft: '#fff1dc', ribbon: '#fff1dc' };
const HONEY_BEAR: PlushColors = { fur: '#c98d52', soft: '#f6dfbd', ribbon: '#a8404f' };
const LAMB: PlushColors = { fur: '#fff6e8', soft: '#e2bd9c', ribbon: '#d9a19a' };

// The paper above the top row of charms is the one part of the tree with room for toys
const TREE_TOYS: PlushToySpec[] = [
  { id: 'tree-bunny', kind: 'bunny', colors: CREAM_BUNNY, angle: 1.45, radius: 0.36, y: 2.26, scale: 1.1 },
  { id: 'tree-bear', kind: 'bear', colors: HONEY_BEAR, angle: 3.55, radius: 0.36, y: 2.26, scale: 1.1 },
  { id: 'tree-lamb', kind: 'lamb', colors: LAMB, angle: 5.65, radius: 0.36, y: 2.26, scale: 1.1 },
];

const FLOOR_TOYS: PlushToySpec[] = [
  { id: 'floor-bunny', kind: 'bunny', colors: ROSE_BUNNY, angle: 0.95, radius: 1.3, y: TREE_FLOOR_Y, scale: 1.02 },
  { id: 'floor-bear', kind: 'bear', colors: HONEY_BEAR, angle: 2.75, radius: 1.28, y: TREE_FLOOR_Y, scale: 1.3 },
  { id: 'floor-cream-bunny', kind: 'bunny', colors: CREAM_BUNNY, angle: 4.9, radius: 1.3, y: TREE_FLOOR_Y, scale: 1.02 },
];

function PlushToy({ toy, pileTexture }: { toy: PlushToySpec; pileTexture: THREE.Texture }) {
  const { body, pile } = useMemo(() => createPlushToyGeometries(toy.kind, toy.colors), [toy]);

  return (
    <group
      name={`plush:${toy.id}`}
      position={[Math.cos(toy.angle) * toy.radius, toy.y, Math.sin(toy.angle) * toy.radius]}
      rotation={[0, Math.PI / 2 - toy.angle, 0]}
      scale={toy.scale}
    >
      {/* Only the body casts a shadow, which keeps the many-layered pile cheap to draw */}
      <mesh geometry={body} castShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={pile}>
        <meshStandardMaterial
          map={pileTexture}
          vertexColors
          alphaTest={0.5}
          alphaToCoverage
          roughness={1}
        />
      </mesh>
    </group>
  );
}

/** Fluffy stuffed animals, sitting at the top of the tree and among the gifts. */
export function PlushToys() {
  const pileTexture = useMemo(() => createPileTexture(), []);

  return [...TREE_TOYS, ...FLOOR_TOYS].map((toy) => (
    <PlushToy key={toy.id} toy={toy} pileTexture={pileTexture} />
  ));
}
