import { useMemo } from 'react';
import { createPlushToy, type PlushColors, type PlushToyKind } from '../utils/plushGeometry';
import type { HeapPose } from '../utils/heapPlacement';
import { PlushBodyMaterial, PlushPileMaterial } from './PlushMaterials';

export interface PlushToySpec {
  id: string;
  kind: PlushToyKind;
  colors: PlushColors;
  scale: number;
}

interface PlushToyProps {
  toy: PlushToySpec;
  position?: HeapPose['position'];
  rotation?: HeapPose['rotation'];
}

/** One floppy stuffed toy, sitting on its position (the origin if none is given). */
export function PlushToy({ toy, position, rotation }: PlushToyProps) {
  const { body, pile } = useMemo(() => createPlushToy(toy.kind, toy.colors), [toy]);

  return (
    <group
      name={`plush:${toy.id}`}
      position={position}
      rotation={rotation}
      scale={toy.scale}
    >
      {/* Only the body casts a shadow, which keeps the many-layered pile cheap to draw */}
      <mesh geometry={body} castShadow>
        <PlushBodyMaterial />
      </mesh>
      <mesh geometry={pile}>
        <PlushPileMaterial />
      </mesh>
    </group>
  );
}
