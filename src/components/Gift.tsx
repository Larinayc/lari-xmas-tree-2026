import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createBowGeometry, mergeParts, paint, pinUv } from '../utils/craftGeometry';
import { createWrapTexture, PLAIN_WRAP_UV, WRAP_V_MAX, type WrapPattern } from '../utils/giftWrap';
import type { HeapPose } from '../utils/heapPlacement';
import { getSharedFeltBump } from './DoodleCharm';

export interface GiftSpec {
  id: string;
  /** Width, height (without the bow) and depth */
  size: [number, number, number];
  pattern: WrapPattern;
  paper: string;
  ink: string;
  ribbon: string;
  /** Leaves the bow off, for a gift with another one stacked on it */
  flatTop?: boolean;
  /** Tipped over onto its side */
  onSide?: boolean;
}

/** Side of the square of wrapping paper that the texture covers */
const PAPER_SPAN = 0.42;
const BOW_HEIGHT = 0.085;

/** Soft, padded-looking corners */
const CORNER = 0.028;

/** A box standing on y = 0, wrapped without stretching the pattern. */
function createWrappedBox(width: number, height: number, depth: number): THREE.BufferGeometry {
  const geom = new RoundedBoxGeometry(width, height, depth, 3, Math.min(CORNER, height / 2.2));
  geom.translate(0, height / 2, 0);
  const uv = geom.attributes.uv;
  const faces = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ];
  const perFace = uv.count / faces.length;
  for (let i = 0; i < uv.count; i++) {
    const [across, up] = faces[Math.floor(i / perFace)];
    uv.setXY(
      i,
      Math.min(1, across / PAPER_SPAN) * THREE.MathUtils.clamp(uv.getX(i), 0, 1),
      Math.min(WRAP_V_MAX, up / PAPER_SPAN) * THREE.MathUtils.clamp(uv.getY(i), 0, 1)
    );
  }
  return paint(geom, '#ffffff');
}

function createGiftGeometries({ size: [width, height, depth], ribbon, flatTop }: GiftSpec) {
  const lidHeight = height * 0.24;
  const boxHeight = height - lidHeight;
  const band = 0.045;
  const lip = 0.012;
  const plain = (geom: THREE.BufferGeometry) => paint(pinUv(geom, ...PLAIN_WRAP_UV), ribbon);

  /** Ribbon crossing over a box both ways, standing slightly proud of the paper */
  const bands = (w: number, h: number, d: number) => {
    const proud = 0.007;
    const round = Math.min(0.02, h / 2.2);
    return [
      new RoundedBoxGeometry(band, h + proud, d + proud * 2, 2, round),
      new RoundedBoxGeometry(w + proud * 2, h + proud, band, 2, round),
    ].map((geom) => plain(geom.translate(0, (h + proud) / 2, 0)));
  };

  const bowSpec = { width: 0.19, height: BOW_HEIGHT, tailLength: 0.075, tailWidth: 0.032 };
  const bows = (flatTop ? [] : [0.5, 0.5 + Math.PI / 2]).map((turn) => {
    const bow = createBowGeometry(bowSpec);
    return plain(bow.rotateY(turn).translate(0, lidHeight + BOW_HEIGHT / 2, 0));
  });

  return {
    box: mergeParts([createWrappedBox(width, boxHeight, depth), ...bands(width, boxHeight, depth)]),
    lid: mergeParts([
      createWrappedBox(width + lip * 2, lidHeight, depth + lip * 2),
      ...bands(width + lip * 2, lidHeight, depth + lip * 2),
      ...bows,
    ]),
    boxHeight,
  };
}

interface GiftProps {
  gift: GiftSpec;
  position: [number, number, number];
  rotation: HeapPose['rotation'];
}

/**
 * One wrapped gift. The box and the lid (with its bow) are separate meshes in a
 * group named `gift:<id>`, so a gift can later be made clickable and opened.
 */
export function Gift({ gift, position, rotation }: GiftProps) {
  const [width, height] = gift.size;
  const { box, lid, boxHeight } = useMemo(() => createGiftGeometries(gift), [gift]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: createWrapTexture(gift.pattern, gift.paper, gift.ink),
        vertexColors: true,
        roughness: 1,
        bumpMap: getSharedFeltBump(),
        bumpScale: 0.4,
        side: THREE.DoubleSide,
        shadowSide: THREE.BackSide,
      }),
    [gift]
  );

  return (
    <group name={`gift:${gift.id}`} position={position} rotation={rotation}>
      <group
        position={gift.onSide ? [-height / 2, width / 2, 0] : [0, 0, 0]}
        rotation={[0, 0, gift.onSide ? -Math.PI / 2 : 0]}
      >
        <mesh name="box" geometry={box} material={material} castShadow receiveShadow />
        <mesh
          name="lid"
          geometry={lid}
          material={material}
          position={[0, boxHeight, 0]}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
}
