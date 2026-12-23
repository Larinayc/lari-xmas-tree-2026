import { TREE_FLOOR_Y } from '../utils/treeFloor';
import { Gift, type GiftSpec } from './Gift';
import { PlushToy, type PlushToySpec } from './PlushToy';

const CREAM = '#fff1dc';
const ROSE = '#d9a19a';
const HONEY = '#f2b85c';
const BERRY = '#a03c4a';
const PINE = '#4f7a59';

interface Placement {
  /** Angle around the trunk and distance from it */
  angle: number;
  radius: number;
  /** Turn away from facing straight out */
  turn: number;
  /** Height of the gift it is stacked on */
  lift?: number;
}

// Packed by hand so nothing overlaps, touching the trunk's stand where possible
const GIFTS: (GiftSpec & Placement)[] = [
  { id: 'berry-dots', size: [0.34, 0.27, 0.3], pattern: 'dots', paper: BERRY, ink: CREAM, ribbon: CREAM, flatTop: true, angle: 0.91, radius: 0.56, turn: -0.13 },
  { id: 'pine-sprigs', size: [0.3, 0.36, 0.26], pattern: 'sprigs', paper: PINE, ink: CREAM, ribbon: HONEY, angle: 5.8, radius: 0.56, turn: -0.2 },
  { id: 'rose-gingham', size: [0.38, 0.17, 0.28], pattern: 'gingham', paper: CREAM, ink: BERRY, ribbon: PINE, flatTop: true, angle: 2.09, radius: 0.56, turn: 0.11 },
  { id: 'berry-stripes', size: [0.3, 0.31, 0.26], pattern: 'stripes', paper: CREAM, ink: BERRY, ribbon: PINE, angle: 0.17, radius: 0.58, turn: 0.39 },
  { id: 'honey-stars', size: [0.24, 0.26, 0.24], pattern: 'stars', paper: HONEY, ink: CREAM, ribbon: BERRY, angle: 3.41, radius: 0.56, turn: -0.28 },
  { id: 'cream-stars', size: [0.33, 0.22, 0.28], pattern: 'stars', paper: CREAM, ink: HONEY, ribbon: ROSE, angle: 1.24, radius: 0.87, turn: -0.26 },
  { id: 'pine-gingham', size: [0.26, 0.19, 0.26], pattern: 'gingham', paper: CREAM, ink: PINE, ribbon: BERRY, angle: 4.33, radius: 0.55, turn: 0.17 },
  { id: 'rose-dots', size: [0.28, 0.15, 0.28], pattern: 'dots', paper: ROSE, ink: CREAM, ribbon: CREAM, flatTop: true, angle: 2.8, radius: 0.61, turn: -0.5 },
  { id: 'cream-stripes', size: [0.24, 0.16, 0.24], pattern: 'stripes', paper: CREAM, ink: ROSE, ribbon: BERRY, angle: 5.07, radius: 0.55, turn: 0.11 },
  { id: 'honey-gingham', size: [0.2, 0.2, 0.2], pattern: 'gingham', paper: CREAM, ink: HONEY, ribbon: PINE, angle: 3.83, radius: 0.73, turn: 0.28 },
  { id: 'berry-sprigs', size: [0.36, 0.14, 0.22], pattern: 'sprigs', paper: BERRY, ink: CREAM, ribbon: HONEY, angle: 2.16, radius: 0.85, turn: 0.09 },
  // Knocked over
  { id: 'rose-stripes', size: [0.2, 0.21, 0.22], pattern: 'stripes', paper: ROSE, ink: CREAM, ribbon: BERRY, onSide: true, angle: 4.71, radius: 0.76, turn: 0.67 },
  // Stacked on others
  { id: 'honey-dots', size: [0.2, 0.15, 0.2], pattern: 'dots', paper: HONEY, ink: CREAM, ribbon: PINE, angle: 0.93, radius: 0.55, turn: 0.45, lift: 0.27 },
  { id: 'pine-stars', size: [0.21, 0.13, 0.19], pattern: 'stars', paper: PINE, ink: CREAM, ribbon: ROSE, angle: 2.02, radius: 0.55, turn: -0.4, lift: 0.17 },
  { id: 'berry-cube', size: [0.16, 0.15, 0.16], pattern: 'gingham', paper: CREAM, ink: BERRY, ribbon: BERRY, angle: 2.82, radius: 0.6, turn: 0.2, lift: 0.15 },
];

const TOYS: (PlushToySpec & Placement)[] = [
  { id: 'cream-bunny', kind: 'bunny', colors: { fur: '#fff3e2', soft: '#e9aea8' }, scale: 1.3, angle: 1.62, radius: 1.02, turn: 0.1 },
  { id: 'honey-bear', kind: 'bear', colors: { fur: '#c98d52', soft: '#f6dfbd' }, scale: 1.25, angle: 3.54, radius: 1.01, turn: -0.16 },
  { id: 'lamb', kind: 'lamb', colors: { fur: '#fff6e8', soft: '#e8c5a8' }, scale: 1.2, angle: 5.04, radius: 1.02, turn: 0.01 },
  { id: 'panda', kind: 'panda', colors: { fur: '#fffaf2', soft: '#fff1e4' }, scale: 1.2, angle: 6.08, radius: 1.02, turn: -0.26 },
  { id: 'rose-bunny', kind: 'bunny', colors: { fur: '#e6b3ab', soft: '#fff1dc' }, scale: 1.12, angle: 0.68, radius: 1.02, turn: 0.22 },
  { id: 'pudding', kind: 'pudding', colors: { fur: '#8a5a3c', soft: '#fff3e2' }, scale: 1.1, angle: 2.71, radius: 1.01, turn: -0.15 },
];

function getPose({ angle, radius, turn, lift = 0 }: Placement) {
  return {
    position: [Math.cos(angle) * radius, TREE_FLOOR_Y + lift, Math.sin(angle) * radius] as [
      number,
      number,
      number,
    ],
    rotationY: Math.PI / 2 - angle + turn,
  };
}

/** Gifts and stuffed toys heaped around the foot of the tree. */
export function GiftPile() {
  return (
    <>
      {GIFTS.map((gift) => (
        <Gift key={gift.id} gift={gift} {...getPose(gift)} />
      ))}
      {TOYS.map((toy) => (
        <PlushToy key={toy.id} toy={toy} {...getPose(toy)} />
      ))}
    </>
  );
}
