import type { PlushColors, PlushToyKind } from './plushGeometry';
import { TREE_FLOOR_Y } from './treeFloor';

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

interface StuffiePlace {
  position: [number, number, number];
  /** Applied in YXZ order: facing, then leaning back, then tipping sideways */
  rotation: [number, number, number, 'YXZ'];
}

// Scattered by hand through the gaps between the toys in GiftPile, one for each charm a
// visitor can hang. Each is a different distance from the trunk and faces its own way.
const PLACES: StuffiePlace[] = [
  // Tucked in, slumped back against the gifts
  { angle: 1.12, radius: 0.92, turn: 0.42, back: 0.16, tip: -0.07 },
  // Furthest out, turned towards its neighbour
  { angle: 2.03, radius: 1.08, turn: -0.5, back: 0, tip: 0.1 },
  // Close to the trunk, flopping to one side
  { angle: 2.97, radius: 0.86, turn: 0.6, back: 0.06, tip: 0.2 },
].map(({ angle, radius, turn, back, tip }) => ({
  // Tipping turns one side into the ground, so lift it back out
  position: [
    Math.cos(angle) * radius,
    TREE_FLOOR_Y + Math.sin(Math.abs(tip)) * 0.07,
    Math.sin(angle) * radius,
  ],
  rotation: [-back, Math.PI / 2 - angle + turn, tip, 'YXZ'],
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
