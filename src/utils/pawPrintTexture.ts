import * as THREE from 'three';
import { createRandom } from './random';

interface PrintKind {
  /** Which toes pushed through, from left to right */
  toes: number[];
  /** How far the paw slid as it landed or lifted */
  drag: number;
  /** A back paw landing almost in the front paw's print */
  double?: boolean;
}

const PRINTS: PrintKind[] = [
  { toes: [0, 1, 2, 3], drag: 0 },
  { toes: [0, 1, 3], drag: 14 },
  { toes: [1, 2], drag: 26 },
  { toes: [], drag: 10 },
  { toes: [2, 3], drag: 0, double: true },
  { toes: [], drag: 34 },
  { toes: [0, 1, 2], drag: 6 },
  { toes: [1], drag: 18, double: true },
];

export const PAW_PRINT_VARIANTS = PRINTS.length;
/** Pixels per print. Keep it a power of two, so smaller copies stay lined up. */
export const PAW_PRINT_SIZE = 128;

const TOE_SPOTS = [
  { x: 34, y: 59 },
  { x: 52, y: 40 },
  { x: 77, y: 39 },
  { x: 94, y: 58 },
];

/**
 * A row of cat paw prints as a height map, toes at the top. Red is how deep the
 * snow is pressed in, and green is a wider blur used for the snow pushed up around it.
 */
export function createPawPrintTexture(size = PAW_PRINT_SIZE): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size * PAW_PRINT_VARIANTS;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighten';
    ctx.scale(size / 128, size / 128);

    const press = (color: string, blur: number) => {
      // The same seed both times, so the two channels line up
      const rand = createRandom(4242);
      const farAway = 4000;
      ctx.shadowColor = color;
      ctx.shadowBlur = (blur * size) / 128;
      // Draw out of view, so only the soft shadow lands on the canvas. Unlike
      // canvas blur filters, shadows work in every browser.
      ctx.shadowOffsetX = (farAway * size) / 128;
      ctx.fillStyle = '#fff';

      /** A crumbly dent rather than a clean oval */
      const dent = (x: number, y: number, rx: number, ry: number) => {
        const corners = 11;
        const lean = rand() * Math.PI * 2;
        ctx.beginPath();
        for (let i = 0; i < corners; i++) {
          const angle = (i / corners) * Math.PI * 2;
          const crumble = 0.8 + rand() * 0.32 + Math.sin(angle * 2 + lean) * 0.1;
          ctx.lineTo(x - farAway + Math.cos(angle) * rx * crumble, y + Math.sin(angle) * ry * crumble);
        }
        ctx.closePath();
        ctx.fill();
      };

      PRINTS.forEach(({ toes, drag, double }, i) => {
        const left = i * 128;
        const pad = { x: left + 64 + (rand() - 0.5) * 6, y: 78 + (rand() - 0.5) * 4 };
        dent(pad.x, pad.y, 18 + rand() * 4, 14 + rand() * 4);
        for (const toe of toes) {
          const { x, y } = TOE_SPOTS[toe];
          const width = 5.5 + rand() * 3.5;
          dent(left + x + (rand() - 0.5) * 7, y + (rand() - 0.5) * 7, width, width * (1 + rand() * 0.5));
        }
        // A trail behind the paw, thinning out
        for (let slid = 5; slid < drag; slid += 5) {
          const thin = 1 - slid / (drag + 8);
          dent(pad.x + (rand() - 0.5) * 4, pad.y + 8 + slid * 0.7, 12 * thin, 8 * thin);
        }
        if (double) dent(pad.x + 9, pad.y - 17, 14, 12);
      });
    };

    press('#f00', 3);
    press('#0f0', 15);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}
