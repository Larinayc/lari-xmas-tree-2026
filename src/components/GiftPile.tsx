import { TREE_FLOOR_Y } from '../utils/treeFloor';
import { Gift, type GiftSpec } from './Gift';

const CREAM = '#fff1dc';
const ROSE = '#d9a19a';
const HONEY = '#f2b85c';
const BERRY = '#a03c4a';
const PINE = '#4f7a59';

interface PlacedGift extends GiftSpec {
  /** Angle around the trunk and distance from it */
  angle: number;
  radius: number;
  /** Extra turn, so the gifts look casually placed */
  turn: number;
}

// With its bow, a gift on the ground may be up to 0.4 tall before it hides charms
const GIFTS: PlacedGift[] = [
  { id: 'berry-dots', size: [0.34, 0.27, 0.3], pattern: 'dots', paper: BERRY, ink: CREAM, ribbon: CREAM, angle: 1.32, radius: 1.2, turn: 0.2 },
  { id: 'cream-stripes', size: [0.27, 0.19, 0.27], pattern: 'stripes', paper: CREAM, ink: ROSE, ribbon: BERRY, angle: 1.72, radius: 1.3, turn: -0.3 },
  { id: 'pine-sprigs', size: [0.32, 0.3, 0.26], pattern: 'sprigs', paper: PINE, ink: CREAM, ribbon: HONEY, angle: 2.15, radius: 1.2, turn: 0.15 },
  { id: 'rose-gingham', size: [0.36, 0.2, 0.28], pattern: 'gingham', paper: CREAM, ink: BERRY, ribbon: PINE, angle: 3.25, radius: 1.24, turn: -0.15 },
  { id: 'honey-stars', size: [0.26, 0.28, 0.26], pattern: 'stars', paper: HONEY, ink: CREAM, ribbon: BERRY, angle: 3.68, radius: 1.24, turn: 0.35 },
  { id: 'rose-dots', size: [0.3, 0.17, 0.3], pattern: 'dots', paper: ROSE, ink: CREAM, ribbon: CREAM, angle: 4.45, radius: 1.26, turn: 0.1 },
  { id: 'berry-stripes', size: [0.3, 0.3, 0.26], pattern: 'stripes', paper: CREAM, ink: BERRY, ribbon: PINE, angle: 5.35, radius: 1.2, turn: -0.25 },
  { id: 'pine-gingham', size: [0.28, 0.2, 0.28], pattern: 'gingham', paper: CREAM, ink: PINE, ribbon: BERRY, angle: 5.78, radius: 1.28, turn: 0.3 },
  { id: 'cream-stars', size: [0.33, 0.26, 0.28], pattern: 'stars', paper: CREAM, ink: HONEY, ribbon: ROSE, angle: 0.4, radius: 1.22, turn: -0.1 },
];

/** Wrapped gifts around the foot of the tree. */
export function GiftPile() {
  return GIFTS.map(({ angle, radius, turn, ...gift }) => (
    <Gift
      key={gift.id}
      gift={gift}
      position={[Math.cos(angle) * radius, TREE_FLOOR_Y, Math.sin(angle) * radius]}
      rotationY={Math.PI / 2 - angle + turn}
    />
  ));
}
