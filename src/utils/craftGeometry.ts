import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Merges parts that share the same attributes into one geometry, so they draw in one call. */
export function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // Rounded boxes come without an index, and merging needs all parts to match
  const matching = parts.every((part) => part.index)
    ? parts
    : parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(matching);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error('Decoration parts have mismatched attributes');
  return merged;
}

/** Gives every vertex the same colour. */
export function paint(geom: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const { r, g, b } = new THREE.Color(color);
  const colors = new Float32Array(geom.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) {
    colors.set([r, g, b], i);
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geom;
}

/** Points every vertex at one spot of the texture. */
export function pinUv(geom: THREE.BufferGeometry, u: number, v: number): THREE.BufferGeometry {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u, v);
  }
  return geom;
}

/**
 * A ribbon laid along a path. `at` returns the ribbon's two edges at `t` (0 to 1).
 * u runs along the ribbon (`repeat` times) and v runs across it.
 */
export function createRibbonStrip(
  at: (t: number) => [THREE.Vector3, THREE.Vector3],
  segments: number,
  repeat = 1
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rows = 4;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const [a, b] = at(t);
    for (let j = 0; j <= rows; j++) {
      const p = a.clone().lerp(b, j / rows);
      positions.push(p.x, p.y, p.z);
      uvs.push(t * repeat, j / rows);
      if (i < segments && j < rows) {
        const k = i * (rows + 1) + j;
        indices.push(k, k + rows + 1, k + 1, k + 1, k + rows + 1, k + rows + 2);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

interface BowSpec {
  width: number;
  height: number;
  tailLength: number;
  tailWidth: number;
}

/** A tied ribbon bow facing +z, with its knot at the origin. */
export function createBowGeometry({
  width,
  height,
  tailLength,
  tailWidth,
}: BowSpec): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const reach = width / 2;
  const depth = height * 0.42;

  for (const side of [-1, 1]) {
    // Each loop goes out along the front, folds over, and returns along the back
    parts.push(
      createRibbonStrip(
        (t) => {
          const turn = t * Math.PI * 2;
          const out = (1 - Math.cos(turn)) / 2;
          const x = side * reach * Math.pow(out, 0.8);
          const z = Math.sin(turn) * depth * (0.35 + 0.65 * out) + depth * 0.2;
          const half = (height / 2) * (0.3 + 0.7 * Math.pow(out, 0.7));
          const lift = height * 0.1 * out;
          return [new THREE.Vector3(x, lift - half, z), new THREE.Vector3(x, lift + half, z)];
        },
        22,
        5
      )
    );

    parts.push(
      createRibbonStrip(
        (t) => {
          const y = -t * tailLength;
          const z = Math.sin(t * Math.PI * 2) * tailWidth * 0.15;
          const x = side * tailWidth * (0.2 + 0.7 * t);
          const half = (tailWidth / 2) * (0.55 + 0.45 * Math.min(1, t * 2.5));
          // The outer corner hangs lower, like a slanted scissor cut
          const slant = side * tailWidth * 0.3 * t;
          return [
            new THREE.Vector3(x - half, y + slant, z),
            new THREE.Vector3(x + half, y - slant, z),
          ];
        },
        12,
        4
      )
    );
  }

  const knot = new THREE.SphereGeometry(height * 0.2, 12, 8);
  knot.scale(0.85, 1.05, 0.8);
  knot.translate(0, 0, depth * 0.45);
  parts.push(pinUv(knot, 0.5, 0.5));

  return mergeParts(parts);
}

/**
 * A dainty bow tied from narrow ribbon, facing +z with its knot at the origin:
 * two open loops and two long thin tails. Made for `createThreadLaceTexture()`.
 */
export function createThreadBowGeometry(width: number): THREE.BufferGeometry {
  const ribbon = width * 0.17;
  const parts: THREE.BufferGeometry[] = [];

  /** Ribbon lying flat along a path, thinning towards the knot */
  const lay = (path: (t: number) => THREE.Vector3, segments: number, repeat: number) =>
    createRibbonStrip(
      (t) => {
        const p = path(t);
        const ahead = path(Math.min(1, t + 0.01));
        const behind = path(Math.max(0, t - 0.01));
        const across = new THREE.Vector3(behind.y - ahead.y, ahead.x - behind.x, 0)
          .normalize()
          .multiplyScalar(ribbon / 2);
        return [p.clone().sub(across), p.clone().add(across)];
      },
      segments,
      repeat
    );

  for (const side of [-1, 1]) {
    // Teardrop loop, drooping a little at its outer end
    parts.push(
      lay(
        (t) => {
          const turn = t * Math.PI * 2;
          const out = (1 - Math.cos(turn)) / 2;
          return new THREE.Vector3(
            side * width * 0.45 * out,
            width * (0.2 * Math.sin(turn) * Math.sqrt(out) + 0.08 * out),
            width * 0.05 * (1 + Math.sin(turn))
          );
        },
        28,
        6
      )
    );
    parts.push(
      lay(
        (t) =>
          new THREE.Vector3(
            side * width * (0.26 * t + 0.05 * Math.sin(t * Math.PI * 2)),
            -width * (side > 0 ? 0.52 : 0.6) * t,
            width * 0.05
          ),
        12,
        4
      )
    );
  }

  const knot = new THREE.SphereGeometry(width * 0.075, 10, 8);
  knot.translate(0, 0, width * 0.07);
  parts.push(knot);

  return mergeParts(parts);
}
