import * as THREE from 'three';
import { getTreeSlot, TREE_SLOT_CAPACITY } from './treeSlots';

/** Charms are about 0.3 wide; these are kept tiny next to them. */
export const BOW_WIDTH = 0.13;
export const HEAD_WIDTH = 0.1;

export interface TrimmingPlace {
  /** Middle of a bow, or a point on the paper just above where a plush head hangs */
  y: number;
  /** Angle around the trunk */
  angle: number;
  /** How far it leans back to lie against the sloping paper */
  lean: number;
}

/** Distance from the trunk to the paper's surface at a height and angle. */
export type SurfaceProbe = (y: number, angle: number) => number;

// One letter per gap between neighbouring charm spots, for each rim from the
// bottom up. b is a bow lying just above the rim, h is a plush head hanging from
// the rim, and a dot is left empty: most are, to keep the tree calm. The top rim's gaps are too narrow for heads.
const RIM_TRIMMINGS = ['b...h....b.h...h.', '..h...b..h...b.', '..b..h....h.', '..h...b..', '..b....'];

// The paper above the top row of charms has no spots to keep clear of
const TOP_TRIMMINGS: [kind: string, y: number, angle: number][] = [
  ['h', 2.47, 1.75],
  ['b', 2.45, 4.4],
];

const BOW_LEAN = 0.85;
const TOP_LEAN = 0.62;

function getRims(): { y: number; angles: number[] }[] {
  const rims = new Map<number, number[]>();
  for (let i = 0; i < TREE_SLOT_CAPACITY; i++) {
    const { position, angle } = getTreeSlot(i);
    const turned = THREE.MathUtils.euclideanModulo(angle, Math.PI * 2);
    rims.set(position[1], [...(rims.get(position[1]) ?? []), turned]);
  }
  return [...rims.entries()]
    .map(([y, angles]) => ({ y, angles: angles.sort((a, b) => a - b) }))
    .sort((a, b) => a.y - b.y);
}

function placeTrimmings(kind: 'b' | 'h', aboveRim: number, lean: number): TrimmingPlace[] {
  const onRims = getRims().flatMap(({ y, angles }, row) =>
    angles.flatMap((angle, gap) =>
      RIM_TRIMMINGS[row][gap] === kind
        ? [{ y: y + aboveRim, angle: angle + Math.PI / angles.length, lean }]
        : []
    )
  );
  const onTop = TOP_TRIMMINGS.filter(([k]) => k === kind).map(([, y, angle]) => ({
    y,
    angle,
    lean: TOP_LEAN,
  }));
  return [...onRims, ...onTop];
}

export const BOW_PLACES = placeTrimmings('b', 0.08, BOW_LEAN);
export const HEAD_PLACES = placeTrimmings('h', 0.02, 0);
