import { getHeapPose, type HeapPlacement } from '../utils/heapPlacement';
import { Gift, type GiftSpec } from './Gift';
import { PlushToy, type PlushToySpec } from './PlushToy';

// Soft, close colours, so the heap stays calm behind the charms
const CREAM = '#fbeedd';
const BLUSH = '#ecd0c6';
const ROSE = '#d9a19a';
const HONEY = '#ecc98f';
const BERRY = '#b0616a';
const SAGE = '#93a88f';

// Packed by hand so nothing overlaps, touching the trunk's stand where possible
const GIFTS: (GiftSpec & HeapPlacement)[] = [
  { id: 'berry-dots', size: [0.34, 0.27, 0.3], pattern: 'dots', paper: BERRY, ink: BLUSH, ribbon: CREAM, flatTop: true, angle: 0.91, radius: 0.56, turn: -0.13 },
  { id: 'sage', size: [0.3, 0.36, 0.26], pattern: 'plain', paper: SAGE, ink: CREAM, ribbon: CREAM, angle: 5.8, radius: 0.56, turn: -0.2 },
  { id: 'rose', size: [0.38, 0.17, 0.28], pattern: 'plain', paper: ROSE, ink: CREAM, ribbon: CREAM, flatTop: true, angle: 4.5, radius: 0.58, turn: 0.13 },
  { id: 'honey-stars', size: [0.24, 0.26, 0.24], pattern: 'stars', paper: HONEY, ink: CREAM, ribbon: BERRY, angle: 0.13, radius: 0.57, turn: -0.41 },
  { id: 'cream-stars', size: [0.33, 0.22, 0.28], pattern: 'stars', paper: CREAM, ink: HONEY, ribbon: ROSE, flatTop: true, angle: 5.79, radius: 0.87, turn: -0.31 },
  { id: 'blush-dots', size: [0.28, 0.15, 0.28], pattern: 'dots', paper: BLUSH, ink: CREAM, ribbon: BERRY, flatTop: true, angle: 1.94, radius: 0.57, turn: 0.11 },
  { id: 'cream-stripes', size: [0.24, 0.16, 0.24], pattern: 'stripes', paper: CREAM, ink: BLUSH, ribbon: BERRY, flatTop: true, angle: 5.31, radius: 0.66, turn: -0.78 },
  // Knocked over
  { id: 'rose-stripes', size: [0.2, 0.21, 0.22], pattern: 'stripes', paper: ROSE, ink: BLUSH, ribbon: CREAM, onSide: true, angle: 3.83, radius: 0.6, turn: 0.75 },
  // Stacked on others
  { id: 'cream', size: [0.2, 0.15, 0.2], pattern: 'plain', paper: CREAM, ink: ROSE, ribbon: SAGE, angle: 0.93, radius: 0.55, turn: 0.45, lift: 0.27 },
  { id: 'honey', size: [0.2, 0.13, 0.18], pattern: 'plain', paper: HONEY, ink: CREAM, ribbon: CREAM, angle: 4.44, radius: 0.56, turn: -0.35, lift: 0.17 },
];

// Different sizes, heights and directions, and never a row at one distance from the trunk:
// an even ring of toys facing outwards looks creepy
const TOYS: (PlushToySpec & HeapPlacement)[] = [
  // The big one, slouched against the trunk
  { id: 'cream-bunny', kind: 'bunny', colors: { fur: '#fff3e2', soft: '#ecbcb4' }, scale: 1.7, angle: 2.75, radius: 0.6, turn: 0.35, back: 0.16 },
  // Looking off to the side
  { id: 'honey-bear', kind: 'bear', colors: { fur: '#d3a474', soft: '#f6dfbd' }, scale: 1.4, angle: 4.1, radius: 0.95, turn: 1.0, tip: -0.08 },
  // On top of cream-stars
  { id: 'lamb', kind: 'lamb', colors: { fur: '#fff6e8', soft: '#ecccb2' }, scale: 0.85, angle: 5.79, radius: 0.86, turn: -0.6, lift: 0.22 },
  // Side-on, leaning back on honey-stars
  { id: 'rose-bunny', kind: 'bunny', colors: { fur: '#e8bcb4', soft: '#fff1dc' }, scale: 1.05, angle: 0.36, radius: 0.88, turn: -1.1, back: 0.12, tip: 0.12 },
  // On top of blush-dots
  { id: 'pudding', kind: 'pudding', colors: { fur: '#a87a5a', soft: '#fff3e2' }, scale: 0.8, angle: 1.94, radius: 0.57, turn: -0.35, lift: 0.15 },
];

/** Gifts and stuffed toys heaped around the foot of the tree. */
export function GiftPile() {
  return (
    <>
      {GIFTS.map((gift) => (
        <Gift key={gift.id} gift={gift} {...getHeapPose(gift)} />
      ))}
      {TOYS.map((toy) => (
        <PlushToy key={toy.id} toy={toy} {...getHeapPose(toy)} />
      ))}
    </>
  );
}
