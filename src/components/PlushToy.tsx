import { useMemo } from 'react';
import { createPlushToy, type PlushColors, type PlushToyKind } from '../utils/plushGeometry';
import { PlushBodyMaterial, PlushPileMaterial } from './PlushMaterials';

export interface PlushToySpec {
  id: string;
  kind: PlushToyKind;
  colors: PlushColors;
  scale: number;
}

interface PlushToyProps {
  toy: PlushToySpec;
  position: [number, number, number];
  rotationY: number;
}

/** One floppy stuffed toy, sitting on its position. */
export function PlushToy({ toy, position, rotationY }: PlushToyProps) {
  const { body, pile } = useMemo(() => createPlushToy(toy.kind, toy.colors), [toy]);

  return (
    <group
      name={`plush:${toy.id}`}
      position={position}
      rotation={[0, rotationY, 0]}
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
