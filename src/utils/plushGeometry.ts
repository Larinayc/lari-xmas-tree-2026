import * as THREE from 'three';
import { mergeParts } from './craftGeometry';

export type PlushToyKind = 'bunny' | 'bear' | 'lamb' | 'kitten' | 'panda' | 'pudding';
export type PlushHeadKind = 'bunny' | 'bear' | 'lamb' | 'panda' | 'kitten';

export interface PlushColors {
  fur: string;
  /** Ears' insides, muzzle, face and paw pads */
  soft: string;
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

const HEAD_FLATNESS = 0.45;

const EYE = '#2b1d1a';
const NOSE = '#d98a86';
const BLUSH = '#eeb0a6';
const DARK_FUR = '#6f5f5c';

const pair = (make: (side: number) => Ball): Ball[] => [make(-1), make(1)];

/** Floppy seated toy about 0.27 tall, facing +z, sitting on y = 0. */
function getToyBalls(kind: PlushToyKind, { fur, soft }: PlushColors): Ball[] {
  if (kind === 'pudding') return getPuddingBalls({ fur, soft });

  const pile = 0.013;
  const headY = 0.2;
  const limbs = kind === 'panda' ? DARK_FUR : fur;

  const balls: Ball[] = [
    // Slouchy, bottom-heavy body with long dangly arms and legs
    { at: [0, 0.066, -0.005], size: [0.074, 0.068, 0.066], color: fur, fur: pile },
    { at: [0, 0.115, -0.004], size: [0.052, 0.05, 0.047], color: fur, fur: pile },
    ...pair((s) => ({ at: [s * 0.056, 0.026, 0.078], size: [0.025, 0.024, 0.062], rotate: [0, s * 0.42, 0], color: limbs, fur: 0.009 })),
    ...pair((s) => ({ at: [s * 0.084, 0.036, 0.139], size: [0.017, 0.019, 0.006], rotate: [0, s * 0.42, 0], color: soft })),
    ...pair((s) => ({ at: [s * 0.075, 0.085, 0.022], size: [0.019, 0.06, 0.02], rotate: [-0.35, 0, s * 0.42], color: limbs, fur: 0.009 })),
    // Big soft head with small, wide-set eyes
    { at: [0, headY, 0.012], size: [0.074, 0.062, 0.062], color: fur, fur: pile },
    ...pair((s) => ({ at: [s * 0.036, headY - 0.002, 0.079], size: [0.0075, 0.0085, 0.006], color: EYE })),
    { at: [0, headY - 0.012, 0.09], size: [0.009, 0.0065, 0.006], color: kind === 'bear' ? EYE : NOSE },
  ];

  if (kind === 'bunny') {
    balls.push(
      // Long ears flopping down beside the face
      ...pair((s) => ({ at: [s * 0.05, headY + 0.056, 0], size: [0.028, 0.022, 0.017], rotate: [0, 0, -s * 0.5], color: fur, fur: 0.009 })),
      ...pair((s) => ({ at: [s * 0.088, headY - 0.018, 0.008], size: [0.024, 0.082, 0.014], rotate: [0, 0, s * 0.14], color: fur, fur: 0.009 })),
      ...pair((s) => ({ at: [s * 0.091, headY - 0.03, 0.026], size: [0.013, 0.055, 0.005], rotate: [0, 0, s * 0.14], color: soft })),
      { at: [0, headY - 0.02, 0.068], size: [0.026, 0.019, 0.017], color: fur, fur: 0.005 },
      { at: [0, 0.045, -0.076], size: [0.03, 0.03, 0.026], color: '#fffaf2', fur: 0.015 }
    );
  } else if (kind === 'lamb') {
    balls.push(
      { at: [0, headY + 0.045, 0.012], size: [0.05, 0.03, 0.044], color: fur, fur: 0.018 },
      ...pair((s) => ({ at: [s * 0.04, headY + 0.034, 0.006], size: [0.032, 0.028, 0.038], color: fur, fur: 0.018 })),
      ...pair((s) => ({ at: [s * 0.092, headY + 0.004, 0.008], size: [0.036, 0.015, 0.012], rotate: [0, 0, -s * 0.6], color: soft, fur: 0.005 })),
      { at: [0, headY - 0.01, 0.036], size: [0.052, 0.045, 0.046], color: soft, fur: 0.004 }
    );
  } else if (kind === 'kitten') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.054, headY + 0.055, 0.004], size: [0.027, 0.036, 0.015], rotate: [0, 0, -s * 0.55], color: fur, fur: 0.009 })),
      ...pair((s) => ({ at: [s * 0.053, headY + 0.053, 0.024], size: [0.014, 0.022, 0.005], rotate: [0, 0, -s * 0.55], color: BLUSH })),
      { at: [0, headY - 0.022, 0.071], size: [0.027, 0.018, 0.018], color: soft, fur: 0.004 },
      { at: [0, 0.075, 0.045], size: [0.044, 0.044, 0.028], color: soft, fur: 0.007 },
      // Tail curling round from behind
      { at: [0.085, 0.026, -0.03], size: [0.06, 0.018, 0.018], rotate: [0, 0.7, 0.15], color: fur, fur: 0.01 }
    );
  } else if (kind === 'panda') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.056, headY + 0.056, 0.002], size: [0.026, 0.026, 0.016], color: DARK_FUR, fur: 0.01 })),
      ...pair((s) => ({ at: [s * 0.036, headY - 0.003, 0.074], size: [0.019, 0.022, 0.011], rotate: [0, 0, s * 0.5], color: DARK_FUR })),
      // Eyes again, in front of the patches, with a glint so they show
      ...pair((s) => ({ at: [s * 0.036, headY - 0.002, 0.085], size: [0.0075, 0.0085, 0.005], color: EYE })),
      ...pair((s) => ({ at: [s * 0.036 + 0.0025, headY + 0.0015, 0.0895], size: [0.0026, 0.003, 0.0015], color: '#ffffff' })),
      { at: [0, headY - 0.02, 0.064], size: [0.024, 0.017, 0.02], color: soft, fur: 0.004 }
    );
  } else {
    balls.push(
      ...pair((s) => ({ at: [s * 0.056, headY + 0.056, 0.002], size: [0.026, 0.026, 0.016], color: fur, fur: 0.01 })),
      { at: [0, headY - 0.02, 0.064], size: [0.028, 0.021, 0.02], color: soft, fur: 0.005 },
      { at: [0, 0.075, 0.045], size: [0.046, 0.046, 0.028], color: soft, fur: 0.007 }
    );
  }
  return balls;
}

/** A plush Christmas pudding with a smile and stubby legs. */
function getPuddingBalls({ fur, soft }: PlushColors): Ball[] {
  const smile: Ball[] = Array.from({ length: 7 }, (_, i) => {
    const a = ((i - 3) / 3) * 0.95;
    return {
      at: [Math.sin(a) * 0.017, 0.098 - Math.cos(a) * 0.013, 0.1115],
      size: [0.004, 0.003, 0.003],
      color: EYE,
    };
  });
  return [
    { at: [0, 0.115, 0], size: [0.1, 0.092, 0.098], color: fur, fur: 0.01 },
    // Icing dripping over the top
    { at: [0, 0.166, 0], size: [0.086, 0.05, 0.084], color: soft, fur: 0.01 },
    ...Array.from({ length: 7 }, (_, i): Ball => {
      const a = (i / 7) * Math.PI * 2 + 0.45;
      return { at: [Math.sin(a) * 0.082, 0.15 - (i % 2) * 0.012, Math.cos(a) * 0.08], size: [0.026, 0.03, 0.02], rotate: [0, a, 0], color: soft, fur: 0.008 };
    }),
    // Holly
    ...pair((s) => ({ at: [s * 0.032, 0.222, 0.006], size: [0.034, 0.01, 0.017], rotate: [0, s * 0.3, s * 0.25], color: '#4f7a59', fur: 0.004 })),
    { at: [0, 0.232, 0.012], size: [0.016, 0.016, 0.016], color: '#b23a48', fur: 0.004 },
    ...pair((s) => ({ at: [s * 0.034, 0.107, 0.106], size: [0.008, 0.009, 0.006], color: EYE })),
    ...pair((s) => ({ at: [s * 0.052, 0.09, 0.096], size: [0.011, 0.008, 0.006], color: BLUSH })),
    ...smile,
    ...pair((s) => ({ at: [s * 0.042, 0.03, 0.082], size: [0.018, 0.018, 0.042], rotate: [0, s * 0.3, 0], color: '#5b3b2c', fur: 0.005 })),
  ];
}

/**
 * Fluffy head about 0.2 wide, facing +z and centred on the origin: a big puff of
 * fur around a smooth little face, with wide-set eyes low down.
 */
function getHeadBalls(kind: PlushHeadKind, { fur, soft }: PlushColors): Ball[] {
  const pile = 0.014;
  const balls: Ball[] = [
    { at: [0, 0, -0.014], size: [0.088, 0.074, 0.06], color: fur, fur: pile },
    { at: [0, -0.012, 0.03], size: [0.07, 0.053, 0.056], color: soft },
    ...pair((s) => ({ at: [s * 0.036, -0.016, 0.077], size: [0.0095, 0.012, 0.007], color: EYE })),
    ...pair((s) => ({ at: [s * 0.036 + 0.003, -0.011, 0.0835], size: [0.0034, 0.004, 0.002], color: '#ffffff' })),
    ...pair((s) => ({ at: [s * 0.047, -0.034, 0.066], size: [0.0125, 0.008, 0.006], color: BLUSH })),
    { at: [0, -0.026, 0.0855], size: [0.0075, 0.0055, 0.004], color: NOSE },
  ];

  if (kind === 'bunny') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.036, 0.115, -0.004], size: [0.023, 0.06, 0.016], rotate: [0, 0, -s * 0.12], color: fur, fur: 0.012 })),
      ...pair((s) => ({ at: [s * 0.036, 0.11, 0.022], size: [0.012, 0.042, 0.006], rotate: [0, 0, -s * 0.12], color: BLUSH }))
    );
  } else if (kind === 'lamb') {
    balls.push(
      ...[-1, 0, 1].map((k): Ball => ({ at: [k * 0.042, 0.062 - Math.abs(k) * 0.012, 0.014], size: [0.034, 0.03, 0.036], color: fur, fur: pile })),
      ...pair((s) => ({ at: [s * 0.108, 0.008, 0.004], size: [0.034, 0.016, 0.013], rotate: [0, 0, -s * 0.5], color: soft, fur: 0.006 }))
    );
  } else if (kind === 'kitten') {
    balls.push(
      ...pair((s) => ({ at: [s * 0.058, 0.07, 0], size: [0.022, 0.042, 0.015], rotate: [0, 0, -s * 0.5], color: fur, fur: 0.01 })),
      ...pair((s) => ({ at: [s * 0.056, 0.064, 0.022], size: [0.011, 0.026, 0.005], rotate: [0, 0, -s * 0.5], color: BLUSH }))
    );
  } else {
    const ear = kind === 'panda' ? DARK_FUR : fur;
    balls.push(
      ...pair((s) => ({ at: [s * 0.068, 0.07, 0], size: [0.03, 0.03, 0.018], color: ear, fur: 0.012 }))
    );
    if (kind === 'panda') {
      balls.push(
        ...pair((s) => ({ at: [s * 0.037, -0.015, 0.067], size: [0.022, 0.025, 0.0135], rotate: [0, 0, s * 0.5], color: DARK_FUR }))
      );
    } else {
      balls.push(...pair((s) => ({ at: [s * 0.068, 0.07, 0.02], size: [0.016, 0.016, 0.006], color: soft })));
    }
  }
  return balls;
}

export interface PlushGeometries {
  /** The solid shape */
  body: THREE.BufferGeometry;
  /** Thin layers of pile around it: needs `createPileTexture()` as its map and an alphaTest */
  pile: THREE.BufferGeometry;
}

function buildPlush(balls: Ball[], layers: number): PlushGeometries {
  const body: THREE.BufferGeometry[] = [];
  const pile: THREE.BufferGeometry[] = [];
  for (const ball of balls) {
    body.push(createBall(ball, 0, ball.fur ? 0.96 : 1, 1));
    if (!ball.fur) continue;
    for (let layer = 1; layer <= layers; layer++) {
      const t = layer / layers;
      pile.push(createBall(ball, ball.fur * t, 0.95 + 0.07 * t, 2.6 - 1.7 * t));
    }
  }
  return { body: mergeParts(body), pile: mergeParts(pile) };
}

export function createPlushToy(kind: PlushToyKind, colors: PlushColors): PlushGeometries {
  return buildPlush(getToyBalls(kind, colors), 5);
}

/** Heads are pressed fairly flat, like ornaments, and get fewer layers of pile as they are tiny. */
export function createPlushHead(kind: PlushHeadKind, colors: PlushColors): PlushGeometries {
  const { body, pile } = buildPlush(getHeadBalls(kind, colors), 4);
  body.scale(1, 1, HEAD_FLATNESS);
  pile.scale(1, 1, HEAD_FLATNESS);
  return { body, pile };
}
