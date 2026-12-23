export interface TreeAnchorSlot {
  index: number;
  position: [number, number, number];
  angle: number;
}

interface TierRim {
  y: number;
  radius: number;
  /** How many charms fit around this rim without touching */
  capacity: number;
}

// Outer bottom-rim anchor rings matching the 5 cardstock tiers in PaperTree.tsx
// Hooks are tucked slightly inside each paper rim so they never float in mid-air.
const TIER_RIMS: TierRim[] = [
  { y: 0.39, radius: 1.26, capacity: 17 },
  { y: 0.87, radius: 1.06, capacity: 15 },
  { y: 1.33, radius: 0.87, capacity: 12 },
  { y: 1.78, radius: 0.67, capacity: 9 },
  { y: 2.19, radius: 0.46, capacity: 7 },
];

// The first five charms go one per tier in this order, so even a few charms
// spread across the whole tree instead of filling the bottom tier first.
const TIER_ORDER = [2, 0, 3, 1, 4];

/** Number of charms the tree holds with every charm in its own clear spot. */
export const TREE_SLOT_CAPACITY = TIER_RIMS.reduce((sum, rim) => sum + rim.capacity, 0);

const GOLDEN_ANGLE = 2.399963;
const FULL_TURN = Math.PI * 2;

function angularGap(a: number, b: number): number {
  const diff = Math.abs(a - b) % FULL_TURN;
  return Math.min(diff, FULL_TURN - diff);
}

/** Tier for the next charm: whichever is emptiest relative to its size. */
function pickNextTier(filled: number[]): number {
  return TIER_ORDER.reduce((best, tier) =>
    filled[tier] / TIER_RIMS[tier].capacity < filled[best] / TIER_RIMS[best].capacity ? tier : best
  );
}

/**
 * Lays out every slot once. Each tier has equally spaced spots around its rim,
 * and each new charm takes the free spot furthest from the charms already on
 * that tier, so the tree looks balanced from every side at any count.
 *
 * Charms are stored by slot index, so changing this order moves hung charms.
 */
function buildSlots(): TreeAnchorSlot[] {
  const slots: TreeAnchorSlot[] = [];
  const takenAngles: number[][] = TIER_RIMS.map(() => []);

  for (let index = 0; index < TREE_SLOT_CAPACITY; index++) {
    const tier =
      index < TIER_ORDER.length ? TIER_ORDER[index] : pickNextTier(takenAngles.map((a) => a.length));
    const { y, radius, capacity } = TIER_RIMS[tier];
    const taken = takenAngles[tier];

    let angle = index * GOLDEN_ANGLE + 0.4;
    if (taken.length > 0) {
      let bestScore = -Infinity;
      for (let spot = 1; spot < capacity; spot++) {
        const candidate = taken[0] + (spot * FULL_TURN) / capacity;
        const tierGap = Math.min(...taken.map((a) => angularGap(a, candidate)));
        if (tierGap < 0.01) continue;

        // Between equally good spots, prefer the one furthest from other tiers' charms
        const treeGap = Math.min(
          ...slots.map(({ position: [sx, sy, sz] }) =>
            Math.hypot(Math.cos(candidate) * radius - sx, y - sy, Math.sin(candidate) * radius - sz)
          )
        );
        const score = tierGap + treeGap * 0.01;
        if (score > bestScore) {
          bestScore = score;
          angle = candidate;
        }
      }
    }

    taken.push(angle);
    slots.push({
      index,
      position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      angle,
    });
  }

  return slots;
}

const TREE_SLOTS = buildSlots();

/**
 * Fixed anchor spot tucked into the outer cardstock bough rims for a slot index.
 * Indexes past the tree's capacity reuse the same spots.
 */
export function getTreeSlot(index: number, _totalSlots = 8): TreeAnchorSlot {
  return { ...TREE_SLOTS[index % TREE_SLOT_CAPACITY], index };
}

export const INITIAL_PLACEHOLDER_SLOTS: TreeAnchorSlot[] = Array.from(
  { length: 8 },
  (_, index) => getTreeSlot(index, 8)
);
