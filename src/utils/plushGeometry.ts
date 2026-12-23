import * as THREE from 'three';
import { mergeParts } from './craftGeometry';

export type PlushKind = 'bunny' | 'bear' | 'lamb';

export interface PlushColors {
  fur: string;
  /** Inner ears, muzzle and paw pads */
  soft: string;
  ribbon: string;
}

type Vec3 = [number, number, number];

interface Ball {
  at: Vec3;
  size: Vec3;
  rotate?: Vec3;
  color: string;
  /** Pile length; smooth parts such as eyes have none */
  fur?: number;
}

const FUR_LAYERS = 5;
/** Width of toy surface that one repeat of the pile texture covers */
const PILE_SPAN = 0.2;

/**
 * Specks that fade outward, stored as alpha. Layers further out only keep the
 * middle of each speck, so together they read as tapering tufts of pile.
 */
export function createPileTexture(size = 128): THREE.DataTexture {
  const heights = new Float32Array(size * size);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let n = 0; n < 900; n++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const reach = 2.6 + rand() * 1.6;
    const tall = 0.65 + rand() * 0.35;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const px = Math.floor(cx) + dx;
        const py = Math.floor(cy) + dy;
        const d = Math.hypot(px - cx, py - cy) / reach;
        if (d >= 1) continue;
        const k = ((py + size) % size) * size + ((px + size) % size);
        heights[k] = Math.max(heights[k], tall * (1 - d));
      }
    }
  }

  const data = new Uint8Array(size * size * 4).fill(255);
  heights.forEach((h, i) => {
    data[i * 4 + 3] = Math.round(h * 255);
  });
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** One ball of the toy, puffed out by `grow`. The colour's alpha sets how much pile survives. */
function createBall(ball: Ball, grow: number, shade: number, alpha: number): THREE.BufferGeometry {
  const { at, size, rotate = [0, 0, 0], color } = ball;
  const detail = Math.max(...size) > 0.05 ? 16 : 10;
  const geom = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7));
  geom.scale(size[0] + grow, size[1] + grow, size[2] + grow);
  geom.rotateX(rotate[0]).rotateY(rotate[1]).rotateZ(rotate[2]);
  // Pile droops slightly
  geom.translate(at[0], at[1] - grow * 0.25, at[2]);

  // Keep the pile the same scale on big and small parts
  const uv = geom.attributes.uv;
  const across = Math.max(1, Math.round((Math.PI * 2 * Math.max(size[0], size[2])) / PILE_SPAN));
  const down = (Math.PI * size[1]) / PILE_SPAN;
  const rgba = new Float32Array(uv.count * 4);
  const { r, g, b } = new THREE.Color(color);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * across, uv.getY(i) * down);
    rgba.set([r * shade, g * shade, b * shade, alpha], i * 4);
  }
  geom.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  return geom;
}

const EYE = '#2b1d1a';

/** Seated toy about 0.36 tall, facing +z, sitting on y = 0. */
function getBalls(kind: PlushKind, { fur, soft, ribbon }: PlushColors): Ball[] {
  const pair = (make: (side: number) => Ball) => [make(-1), make(1)];
  const pile = 0.012;
  const headY = 0.205;

  const balls: Ball[] = [
    { at: [0, 0.075, 0], size: [0.07, 0.078, 0.062], color: fur, fur: pile },
    { at: [0, headY, 0.01], size: [0.07, 0.062, 0.06], color: fur, fur: pile },
    ...pair((s) => ({ at: [s * 0.045, 0.024, 0.06], size: [0.026, 0.024, 0.04], rotate: [0, s * 0.35, 0], color: fur, fur: 0.008 })),
    ...pair((s) => ({ at: [s * 0.05, 0.026, 0.103], size: [0.014, 0.014, 0.005], rotate: [0, s * 0.35, 0], color: soft })),
    ...pair((s) => ({ at: [s * 0.064, 0.105, 0.032], size: [0.02, 0.042, 0.022], rotate: [-0.7, 0, s * 0.35], color: fur, fur: 0.008 })),
    ...pair((s) => ({ at: [s * 0.029, headY + 0.008, 0.073], size: [0.0085, 0.01, 0.006], color: EYE })),
    ...pair((s) => ({ at: [s * 0.029 + 0.003, headY + 0.012, 0.0785], size: [0.0025, 0.0025, 0.002], color: '#ffffff' })),
    // Ribbon tied at the neck
    ...pair((s) => ({ at: [s * 0.03, 0.143, 0.075], size: [0.027, 0.018, 0.01], rotate: [0, 0, s * 0.25], color: ribbon })),
    { at: [0, 0.143, 0.082], size: [0.01, 0.011, 0.009], color: ribbon },
  ];

  if (kind === 'bunny') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.032, 0.312, -0.002], size: [0.02, 0.066, 0.013], rotate: [-0.08, 0, -s * 0.16], color: fur, fur: 0.007 })),
      ...pair((s) => ({ at: [s * 0.032, 0.31, 0.017], size: [0.0105, 0.048, 0.005], rotate: [-0.08, 0, -s * 0.16], color: soft })),
      ...pair((s) => ({ at: [s * 0.012, headY - 0.02, 0.07], size: [0.016, 0.013, 0.011], color: fur, fur: 0.004 })),
      ...pair((s) => ({ at: [s * 0.05, headY - 0.013, 0.064], size: [0.011, 0.008, 0.007], color: soft })),
      { at: [0, headY - 0.008, 0.086], size: [0.0075, 0.0055, 0.005], color: '#d98a86' },
      { at: [0, 0.045, -0.072], size: [0.028, 0.028, 0.026], color: '#fffaf2', fur: 0.014 }
    );
  } else if (kind === 'bear') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.052, 0.262, 0.004], size: [0.026, 0.026, 0.015], color: fur, fur: 0.008 })),
      ...pair((s) => ({ at: [s * 0.052, 0.262, 0.022], size: [0.014, 0.014, 0.006], color: soft })),
      { at: [0, headY - 0.02, 0.066], size: [0.028, 0.022, 0.02], color: soft, fur: 0.004 },
      { at: [0, headY - 0.01, 0.089], size: [0.01, 0.0075, 0.006], color: EYE },
      { at: [0, 0.072, 0.045], size: [0.044, 0.048, 0.03], color: soft, fur: 0.006 }
    );
  } else {
    balls.push(
      // Fluffy curls on top, bare face, ears out to the sides
      { at: [0, 0.255, 0.012], size: [0.046, 0.03, 0.04], color: fur, fur: 0.016 },
      ...pair((s) => ({ at: [s * 0.036, 0.247, 0.008], size: [0.03, 0.026, 0.034], color: fur, fur: 0.016 })),
      ...pair((s) => ({ at: [s * 0.086, 0.212, 0.01], size: [0.032, 0.014, 0.011], rotate: [0, 0, -s * 0.45], color: soft, fur: 0.004 })),
      { at: [0, headY - 0.008, 0.03], size: [0.048, 0.046, 0.047], color: soft, fur: 0.003 },
      { at: [0, headY - 0.02, 0.079], size: [0.008, 0.006, 0.005], color: '#b9726b' }
    );
  }
  return balls;
}

/**
 * Builds a toy as two geometries: the solid body, and thin layers of pile around
 * it. The pile needs `createPileTexture()` as its map and an alphaTest.
 */
export function createPlushToyGeometries(kind: PlushKind, colors: PlushColors) {
  const body: THREE.BufferGeometry[] = [];
  const pile: THREE.BufferGeometry[] = [];
  for (const ball of getBalls(kind, colors)) {
    body.push(createBall(ball, 0, ball.fur ? 0.9 : 1, 1));
    if (!ball.fur) continue;
    for (let layer = 1; layer <= FUR_LAYERS; layer++) {
      const t = layer / FUR_LAYERS;
      pile.push(createBall(ball, ball.fur * t, 0.91 + 0.11 * t, 2.6 - 1.7 * t));
    }
  }
  return { body: mergeParts(body), pile: mergeParts(pile) };
}
