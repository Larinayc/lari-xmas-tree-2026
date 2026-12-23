import { useMemo } from 'react';
import * as THREE from 'three';
import { createBowGeometry, mergeParts, paint, pinUv } from '../utils/craftGeometry';
import { createWrapTexture, PLAIN_WRAP_UV, WRAP_V_MAX, type WrapPattern } from '../utils/giftWrap';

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

/** A box standing on y = 0, wrapped without stretching the pattern. */
function createWrappedBox(width: number, height: number, depth: number): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, height, depth);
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
  for (let i = 0; i < uv.count; i++) {
    const [across, up] = faces[Math.floor(i / 4)];
    uv.setXY(
      i,
      Math.min(1, across / PAPER_SPAN) * uv.getX(i),
      Math.min(WRAP_V_MAX, up / PAPER_SPAN) * uv.getY(i)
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
    const proud = 0.006;
    return [
      new THREE.BoxGeometry(band, h + proud, d + proud * 2),
      new THREE.BoxGeometry(w + proud * 2, h + proud, band),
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
  rotationY: number;
}

/**
 * One wrapped gift. The box and the lid (with its bow) are separate meshes in a
 * group named `gift:<id>`, so a gift can later be made clickable and opened.
 */
export function Gift({ gift, position, rotationY }: GiftProps) {
  const [width, height] = gift.size;
  const { box, lid, boxHeight } = useMemo(() => createGiftGeometries(gift), [gift]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: createWrapTexture(gift.pattern, gift.paper, gift.ink),
        vertexColors: true,
        roughness: 0.85,
        side: THREE.DoubleSide,
        shadowSide: THREE.BackSide,
      }),
    [gift]
  );

  return (
    <group name={`gift:${gift.id}`} position={position} rotation={[0, rotationY, 0]}>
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
