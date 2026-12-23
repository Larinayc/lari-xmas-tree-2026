import * as THREE from 'three';
import { getTreeSlot, TREE_SLOT_CAPACITY } from './treeSlots';

/**
 * How wide bows and plush heads are. Charms are about 0.3 wide, so each
 * decoration covers roughly a fifth of a charm's area.
 */
export const TRIMMING_WIDTH = 0.13;

export interface TrimmingPlace {
  y: number;
  /** Angle around the trunk */
  angle: number;
}

/** Distance from the trunk to the paper's surface at a height and angle. */
export type SurfaceProbe = (y: number, angle: number) => number;

// One letter per gap between neighbouring charm spots, for each rim from the
// bottom up: b is a bow, h is a plush head, and a dot is left empty. The fourth
// rim is too close to the charms above it for heads.
const RIM_TRIMMINGS = ['b.h.b..h.bh..b.h.', '.h.b.h..b.h.b..', 'h.b..h.b.h.b', '.b..b..b.', 'h..b.h.'];

// The paper above the top row of charms has no spots to keep clear of
const TOP_TRIMMINGS: [kind: string, y: number, angle: number][] = [
  ['h', 2.42, 1.75],
  ['b', 2.5, 0.75],
  ['b', 2.4, 2.9],
  ['h', 2.5, 3.9],
  ['b', 2.43, 4.9],
  ['h', 2.4, 5.8],
];

function placeTrimmings(kind: string): TrimmingPlace[] {
  const rims = new Map<number, number[]>();
  for (let i = 0; i < TREE_SLOT_CAPACITY; i++) {
    const { position, angle } = getTreeSlot(i);
    const turned = THREE.MathUtils.euclideanModulo(angle, Math.PI * 2);
    rims.set(position[1], [...(rims.get(position[1]) ?? []), turned]);
  }

  const rows = [...rims.entries()].sort(([a], [b]) => a - b);
  const places = rows.flatMap(([rimY, unsorted], row) => {
    const angles = [...unsorted].sort((a, b) => a - b);
    return angles.flatMap((angle, gap) =>
      RIM_TRIMMINGS[row][gap] === kind
        ? [{ y: rimY + 0.07 + (gap % 3) * 0.008, angle: angle + Math.PI / angles.length }]
        : []
    );
  });
  return [
    ...places,
    ...TOP_TRIMMINGS.filter(([k]) => k === kind).map(([, y, angle]) => ({ y, angle })),
  ];
}

export const BOW_PLACES = placeTrimmings('b');
export const HEAD_PLACES = placeTrimmings('h');
