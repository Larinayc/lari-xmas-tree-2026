export interface TreeAnchorSlot {
  index: number;
  position: [number, number, number];
  angle: number;
}

interface TierRim {
  y: number;
  radius: number;
}

// Outer bottom-rim anchor rings matching the 5 cardstock tiers in PaperTree.tsx
// Hooks are tucked slightly inside each paper rim so they never float in mid-air.
const TIER_RIMS: TierRim[] = [
  { y: 0.39, radius: 1.26 },
  { y: 0.87, radius: 1.06 },
  { y: 1.33, radius: 0.87 },
  { y: 1.78, radius: 0.67 },
  { y: 2.19, radius: 0.46 },
];

// Interleaved tier order so even 2-5 charms spread fairly across the whole tree
// instead of filling the bottom tier first.
const TIER_ORDER = [2, 0, 3, 1, 4];

/**
 * Deterministic spiral anchor slots tucked into the outer cardstock bough rims,
 * distributed evenly across all 5 tiers from the very first charm.
 */
export function getTreeSlot(index: number, _totalSlots = 8): TreeAnchorSlot {
  const tierIdx = TIER_ORDER[index % TIER_ORDER.length];
  const round = Math.floor(index / TIER_ORDER.length);
  const rim = TIER_RIMS[tierIdx];

  // Slight vertical variation on subsequent rounds around the same tier
  const subOffset = (round % 2) * 0.04;
  const y = rim.y + subOffset;
  const radius = rim.radius - subOffset * 0.6;

  // Golden-angle spiral so charms distribute evenly around the tree
  const angle = index * 2.399963 + 0.4;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  return {
    index,
    position: [x, y, z],
    angle,
  };
}

export const INITIAL_PLACEHOLDER_SLOTS: TreeAnchorSlot[] = Array.from(
  { length: 8 },
  (_, index) => getTreeSlot(index, 8)
);
