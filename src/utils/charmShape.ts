import * as THREE from 'three';
import type { CharmShape } from '../types/charm';

/** Drawings are saved at this size. The database accepts no other. */
export const DRAWING_SIZE = 512;

/** How far the plush charm's rounded edge reaches past its outline */
export const CHARM_BEVEL = 0.016;

export function createCharmShape(shapeType: CharmShape): THREE.Shape {
  const shape = new THREE.Shape();

  if (shapeType === 'circle') {
    shape.absarc(0, 0, 0.135, 0, Math.PI * 2, false);
    return shape;
  }

  if (shapeType === 'scalloped') {
    const lobes = 10;
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = 0.128 + Math.abs(Math.sin((a * lobes) / 2)) * 0.016;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  if (shapeType === 'star') {
    const spikes = 5;
    const outer = 0.15;
    const inner = 0.075;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes + Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  // Heart silhouette
  const s = 0.095;
  shape.moveTo(0, -s * 1.15);
  shape.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 1.35, s * 1.05, 0, s * 0.35);
  shape.bezierCurveTo(s * 1.35, s * 1.05, s * 1.6, -s * 0.2, 0, -s * 1.15);
  return shape;
}

export interface CharmFace {
  /** Side of the square, in scene units, that the drawing covers on the charm */
  size: number;
  /** Outline as an SVG path, in drawing pixels */
  outline: string;
  /** Width of a line along the outline that adds the charm's rounded edge */
  edgeWidth: number;
  /** Where the stitching runs */
  stitches: string;
  /** Ink outside this would hang in the air beside the charm */
  inkArea: string;
}

const faces = new Map<CharmShape, CharmFace>();

/** The front of a charm, laid out on the drawing. The drawing pad and the 3D charm share it so they match. */
export function getCharmFace(shapeType: CharmShape): CharmFace {
  const known = faces.get(shapeType);
  if (known) return known;

  const points = createCharmShape(shapeType).getPoints(24);
  const box = new THREE.Box2().setFromPoints(points);
  const center = box.getCenter(new THREE.Vector2());
  const extent = box.getSize(new THREE.Vector2());
  // Room for the rounded edge, which reaches furthest at the star's sharp points
  const size = Math.max(extent.x, extent.y) + CHARM_BEVEL * (shapeType === 'star' ? 4 : 2.6);

  const pixels = DRAWING_SIZE / size;
  const toPath = (scale: number) =>
    points
      .map(({ x, y }, i) => {
        const px = DRAWING_SIZE / 2 + (x - center.x) * scale * pixels;
        const py = DRAWING_SIZE / 2 - (y - center.y) * scale * pixels;
        return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join('') + 'Z';

  const face = {
    size,
    outline: toPath(1),
    edgeWidth: CHARM_BEVEL * 2 * pixels,
    stitches: toPath(0.9),
    inkArea: toPath(1.04),
  };
  faces.set(shapeType, face);
  return face;
}
