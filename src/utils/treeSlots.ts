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

/**
 * Deterministic spiral anchor slots tucked into the outer cardstock bough rims.
 */
export function getTreeSlot(index: number, totalSlots = 8): TreeAnchorSlot {
  const safeTotal = Math.max(totalSlots, 8);
  // Distribute slots across the 5 tier rims from bottom to top
  const tierPos = (index / safeTotal) * (TIER_RIMS.length - 0.15);
  const tierIdx = Math.min(TIER_RIMS.length - 1, Math.floor(tierPos));
  const rim = TIER_RIMS[tierIdx];

  // Slight vertical variation within the lower bough rim
  const subOffset = (tierPos - tierIdx) * 0.08;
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
