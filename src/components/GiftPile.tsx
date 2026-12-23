import { TREE_FLOOR_Y } from '../utils/treeFloor';
import { Gift, type GiftSpec } from './Gift';
import { PlushToy, type PlushToySpec } from './PlushToy';

// Soft, close colours, so the heap stays calm behind the charms
const CREAM = '#fbeedd';
const BLUSH = '#ecd0c6';
const ROSE = '#d9a19a';
const HONEY = '#ecc98f';
const BERRY = '#b0616a';
const SAGE = '#93a88f';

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
  { id: 'berry-dots', size: [0.34, 0.27, 0.3], pattern: 'dots', paper: BERRY, ink: BLUSH, ribbon: CREAM, flatTop: true, angle: 0.91, radius: 0.56, turn: -0.13 },
  { id: 'sage', size: [0.3, 0.36, 0.26], pattern: 'plain', paper: SAGE, ink: CREAM, ribbon: CREAM, angle: 5.8, radius: 0.56, turn: -0.2 },
  { id: 'rose', size: [0.38, 0.17, 0.28], pattern: 'plain', paper: ROSE, ink: CREAM, ribbon: CREAM, flatTop: true, angle: 4.5, radius: 0.58, turn: 0.13 },
  { id: 'honey-stars', size: [0.24, 0.26, 0.24], pattern: 'stars', paper: HONEY, ink: CREAM, ribbon: BERRY, angle: 0.13, radius: 0.57, turn: -0.41 },
  { id: 'cream-stars', size: [0.33, 0.22, 0.28], pattern: 'stars', paper: CREAM, ink: HONEY, ribbon: ROSE, angle: 5.79, radius: 0.87, turn: -0.31 },
  { id: 'blush-dots', size: [0.28, 0.15, 0.28], pattern: 'dots', paper: BLUSH, ink: CREAM, ribbon: BERRY, angle: 1.94, radius: 0.57, turn: 0.11 },
  { id: 'cream-stripes', size: [0.24, 0.16, 0.24], pattern: 'stripes', paper: CREAM, ink: BLUSH, ribbon: BERRY, angle: 5.31, radius: 0.66, turn: -0.78 },
  // Knocked over
  { id: 'rose-stripes', size: [0.2, 0.21, 0.22], pattern: 'stripes', paper: ROSE, ink: BLUSH, ribbon: CREAM, onSide: true, angle: 3.83, radius: 0.6, turn: 0.75 },
  // Stacked on others
  { id: 'cream', size: [0.2, 0.15, 0.2], pattern: 'plain', paper: CREAM, ink: ROSE, ribbon: SAGE, angle: 0.93, radius: 0.55, turn: 0.45, lift: 0.27 },
  { id: 'honey', size: [0.2, 0.13, 0.18], pattern: 'plain', paper: HONEY, ink: CREAM, ribbon: CREAM, angle: 4.44, radius: 0.56, turn: -0.35, lift: 0.17 },
];

const TOYS: (PlushToySpec & Placement)[] = [
  { id: 'cream-bunny', kind: 'bunny', colors: { fur: '#fff3e2', soft: '#ecbcb4' }, scale: 1.3, angle: 1.6, radius: 1.02, turn: 0.31 },
  { id: 'honey-bear', kind: 'bear', colors: { fur: '#d3a474', soft: '#f6dfbd' }, scale: 1.25, angle: 3.64, radius: 1.01, turn: -0.16 },
  { id: 'lamb', kind: 'lamb', colors: { fur: '#fff6e8', soft: '#ecccb2' }, scale: 1.2, angle: 5.19, radius: 1.02, turn: -0.03 },
  { id: 'rose-bunny', kind: 'bunny', colors: { fur: '#e8bcb4', soft: '#fff1dc' }, scale: 1.12, angle: 0.52, radius: 1.02, turn: 0.3 },
  { id: 'pudding', kind: 'pudding', colors: { fur: '#a87a5a', soft: '#fff3e2' }, scale: 1.1, angle: 2.39, radius: 1.03, turn: 0.12 },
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
