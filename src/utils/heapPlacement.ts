import { TREE_FLOOR_Y } from './treeFloor';

/** Where something sits in the heap under the tree. */
export interface HeapPlacement {
  /** Angle around the trunk and distance from it */
  angle: number;
  radius: number;
  /** Turn away from facing straight out */
  turn: number;
  /** Height of what it is sitting on */
  lift?: number;
  /** Leans backwards */
  back?: number;
  /** Tips over sideways; positive is towards its own right */
  tip?: number;
}

export interface HeapPose {
  position: [number, number, number];
  rotation: [number, number, number, 'YXZ'];
}

export function getHeapPose({ angle, radius, turn, lift = 0, back = 0, tip = 0 }: HeapPlacement): HeapPose {
  // Leaning turns one edge into the ground, so lift it back out
  const sunk = (Math.sin(Math.abs(tip)) + Math.sin(Math.abs(back)) * 0.5) * 0.07;
  return {
    position: [Math.cos(angle) * radius, TREE_FLOOR_Y + lift + sunk, Math.sin(angle) * radius],
    rotation: [-back, Math.PI / 2 - angle + turn, tip, 'YXZ'],
  };
}
