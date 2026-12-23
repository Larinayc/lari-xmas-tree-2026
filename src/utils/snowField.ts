import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';

/** Bare circle under the tree where the presents sit */
export const CLEARING_RADIUS = 1.4;

const { smoothstep } = THREE.MathUtils;

/** Uneven outline of the clearing at an angle around the trunk. */
export const clearingEdge = (angle: number) =>
  CLEARING_RADIUS + 0.03 + Math.sin(angle * 5 + 1) * 0.025 + Math.sin(angle * 9) * 0.015;

/** Snow depth: a plump lip around the clearing, then gentle drifts. */
export function snowHeight(x: number, z: number): number {
  const fromEdge = Math.hypot(x, z) - clearingEdge(Math.atan2(z, x));
  const lip = smoothstep(fromEdge, 0, 0.16) * 0.05;
  const drifts =
    (0.5 + 0.5 * Math.sin(x * 1.1 + z * 0.5 + 1) * Math.sin(z * 0.9 - x * 0.3)) * 0.07;
  return lip + drifts * smoothstep(fromEdge, 0.05, 0.8);
}

const LIT = new THREE.Color(SCENE_PALETTE.snowField.lit);
const SHADED = new THREE.Color(SCENE_PALETTE.snowField.shaded);
const FAR = new THREE.Color(SCENE_PALETTE.snowField.far);
const WARM = new THREE.Color(SCENE_PALETTE.cottonWarm);

/**
 * Colour of the snow at a spot, lighting included. The snow fills half the
 * screen, so working this out once keeps the scene smooth on phones.
 */
export function shadeSnow(x: number, z: number): THREE.Color {
  const step = 0.05;
  const slopeX = (snowHeight(x - step, z) - snowHeight(x + step, z)) / (2 * step);
  const slopeZ = (snowHeight(x, z - step) - snowHeight(x, z + step)) / (2 * step);
  const fromTree = Math.hypot(x, z);
  // Drifts are shallow, so exaggerate their slopes to make them show
  const light = THREE.MathUtils.clamp(0.62 + (slopeX * 0.6 + slopeZ * 0.5) * 3, 0, 1);
  return new THREE.Color()
    .lerpColors(SHADED, LIT, light)
    .lerp(WARM, 0.3 * (1 - smoothstep(fromTree, CLEARING_RADIUS, 2.6)))
    .lerp(FAR, smoothstep(fromTree, 1.8, 7));
}
