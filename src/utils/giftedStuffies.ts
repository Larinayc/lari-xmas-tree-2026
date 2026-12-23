import type { PlushColors, PlushToyKind } from './plushGeometry';
import { getHeapPose, type HeapPlacement, type HeapPose } from './heapPlacement';

export interface StuffieDesign {
  id: string;
  name: string;
  kind: PlushToyKind;
  colors: PlushColors;
}

// None of these match the toys that are always in the heap, so a gift is easy to spot
const DESIGNS: StuffieDesign[] = [
  { id: 'mochi', name: 'Mochi the kitten', kind: 'kitten', colors: { fur: '#c6c2cf', soft: '#fff6ea' } },
  { id: 'blueberry', name: 'Blueberry the bunny', kind: 'bunny', colors: { fur: '#bccbe6', soft: '#fff1dc' } },
  { id: 'dumpling', name: 'Dumpling the panda', kind: 'panda', colors: { fur: '#fffaf2', soft: '#fff3e8' } },
  { id: 'snowball', name: 'Snowball the bear', kind: 'bear', colors: { fur: '#fff8ee', soft: '#f3d9cf' } },
  { id: 'cocoa', name: 'Cocoa the bunny', kind: 'bunny', colors: { fur: '#b58a6b', soft: '#f6dfbd' } },
  { id: 'rosie', name: 'Rosie the lamb', kind: 'lamb', colors: { fur: '#f0c9c4', soft: '#fff1e4' } },
];

interface StuffiePlace extends HeapPose {
  scale: number;
}

// One for each charm a visitor can hang, fitted by hand around the toys in GiftPile
const PLACEMENTS: (HeapPlacement & { scale: number })[] = [
  // In front, resting against the berry-dots gift
  { scale: 1.3, angle: 1.38, radius: 0.88, turn: 0.4, back: 0.08, tip: -0.12 },
  // Small, cuddled up to the big bunny by the trunk
  { scale: 0.95, angle: 3.1, radius: 0.78, turn: -0.35, tip: -0.2 },
  // Up on top of the cream-stripes gift
  { scale: 1.05, angle: 5.31, radius: 0.66, turn: 0.35, lift: 0.16, tip: 0.05 },
];
const PLACES: StuffiePlace[] = PLACEMENTS.map((placement) => ({
  scale: placement.scale,
  ...getHeapPose(placement),
}));

export interface GiftedStuffie {
  /** The charm it was given for */
  charmId: string;
  design: StuffieDesign;
  place: StuffiePlace;
}

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) {
    h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * The stuffies a visitor has been given, one per charm in the order they hung them.
 * Worked out from the charm ids alone, so they come back on every visit without
 * being saved anywhere, and one visitor never gets the same stuffie twice.
 */
export function getGiftedStuffies(myCharmIds: string[]): GiftedStuffie[] {
  const start = myCharmIds.length > 0 ? hash(myCharmIds[0]) : 0;
  return myCharmIds.slice(0, PLACES.length).map((charmId, i) => ({
    charmId,
    design: DESIGNS[(start + i) % DESIGNS.length],
    place: PLACES[i],
  }));
}
