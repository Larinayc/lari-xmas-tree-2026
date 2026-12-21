export interface TreeAnchorSlot {
  index: number;
  position: [number, number, number];
  angle: number;
}

/**
 * Deterministic spiral anchor slots positioned along the outer paper-craft boughs.
 * Works for the initial 8 placeholder slots and scales smoothly as more charms are added.
 */
export function getTreeSlot(index: number, totalSlots = 8): TreeAnchorSlot {
  const safeTotal = Math.max(totalSlots, 8);
  const t = (index + 0.5) / safeTotal; // 0 (bottom) -> 1 (top)

  // Vertical span across the 5 paper tiers (from lower boughs to upper boughs)
  const y = 0.58 + t * 1.92;

  // Cone radius tapers as y rises, placing anchors just outside the deckle edge
  const radius = 1.24 - t * 0.78;

  // Golden-angle-inspired spiral so charms distribute evenly around the tree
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
