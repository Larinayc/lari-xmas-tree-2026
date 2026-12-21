export interface TreeAnchorSlot {
  index: number;
  position: [number, number, number];
  angle: number;
  /** Extra outward drape distance so the charm rests outside lower boughs */
  outwardDrape: number;
}

interface TierCone {
  yBottom: number;
  yTop: number;
  rBottom: number;
  rTop: number;
}

// Mirrors TIER_SPECS in PaperTree.tsx so slot placement matches actual paper boughs
const TIER_CONES: TierCone[] = [
  { yBottom: 0.36, yTop: 1.08, rBottom: 1.32, rTop: 0.42 },
  { yBottom: 0.84, yTop: 1.52, rBottom: 1.12, rTop: 0.34 },
  { yBottom: 1.3, yTop: 1.94, rBottom: 0.92, rTop: 0.27 },
  { yBottom: 1.75, yTop: 2.33, rBottom: 0.72, rTop: 0.2 },
  { yBottom: 2.16, yTop: 2.72, rBottom: 0.5, rTop: 0.05 },
];

function getTreeSurfaceRadius(y: number): number {
  let maxR = 0.22;
  for (const tier of TIER_CONES) {
    if (y >= tier.yBottom && y <= tier.yTop) {
      const t = (y - tier.yBottom) / (tier.yTop - tier.yBottom);
      const r = tier.rBottom + (tier.rTop - tier.rBottom) * t;
      if (r > maxR) maxR = r;
    }
  }
  return maxR;
}

/**
 * Deterministic spiral anchor slots evenly distributed vertically along the tree.
 * The hook tucks right into the paper bough at `y`, while `outwardDrape` ensures
 * the hanging felt charm rests cleanly in front of the lower boughs.
 */
export function getTreeSlot(index: number, totalSlots = 8): TreeAnchorSlot {
  const safeTotal = Math.max(totalSlots, 8);
  const t = (index + 0.5) / safeTotal; // Evenly spaced 0 -> 1

  // Even vertical distribution from lower bough to upper bough
  const y = 0.56 + t * 1.92;

  // Anchor hook right at the paper surface at height y
  const hookRadius = getTreeSurfaceRadius(y) - 0.01;

  // Ensure the hanging charm (0.16 units below) clears the wider bough beneath it
  const lowerSurfaceRadius = Math.max(
    getTreeSurfaceRadius(y - 0.08),
    getTreeSurfaceRadius(y - 0.16)
  );
  const outwardDrape = Math.max(0.06, lowerSurfaceRadius - hookRadius + 0.07);

  // Golden-angle spiral for even horizontal distribution
  const angle = index * 2.399963 + 0.4;
  const x = Math.cos(angle) * hookRadius;
  const z = Math.sin(angle) * hookRadius;

  return {
    index,
    position: [x, y, z],
    angle,
    outwardDrape,
  };
}

export const INITIAL_PLACEHOLDER_SLOTS: TreeAnchorSlot[] = Array.from(
  { length: 8 },
  (_, index) => getTreeSlot(index, 8)
);
