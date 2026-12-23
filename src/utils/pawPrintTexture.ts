import * as THREE from 'three';
import { createRandom } from './random';

/** Toes that show in each kind of print, from left to right. The last two are just dents. */
const PRINTS = [
  { toes: [0, 1, 2, 3], stretch: 1 },
  { toes: [0, 1, 2], stretch: 1.05 },
  { toes: [1, 2, 3], stretch: 1.15 },
  { toes: [1, 2], stretch: 1.1 },
  { toes: [], stretch: 1.3 },
  { toes: [2], stretch: 1.45 },
];

export const PAW_PRINT_VARIANTS = PRINTS.length;

const TOE_SPOTS = [
  { x: 29, y: 60, tilt: -0.45 },
  { x: 49, y: 38, tilt: -0.15 },
  { x: 79, y: 38, tilt: 0.15 },
  { x: 99, y: 60, tilt: 0.45 },
];

/**
 * A row of cat paw prints in snow, toes at the top, each pressed in a little
 * differently. Shading makes them look sunken: a dark near wall, a pale far
 * wall, and soft snow pushed up around the outside.
 */
export function createPawPrintTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size * PAW_PRINT_VARIANTS;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createRandom(907);

  /** The outline of one print, in soft-edged white. Blur comes from shadows, which every browser has. */
  const stamp = ({ toes, stretch }: (typeof PRINTS)[number]): HTMLCanvasElement => {
    const print = document.createElement('canvas');
    print.width = size;
    print.height = size;
    const c = print.getContext('2d');
    if (!c) return print;
    c.scale(size / 128, size / 128);
    c.shadowColor = '#fff';
    c.shadowBlur = (4 * size) / 128;
    // Draw out of view, so only the soft shadow lands on the canvas
    c.shadowOffsetX = size * 4;
    c.translate(-512, 0);
    c.fillStyle = '#fff';

    // Uneven pad, dragged longer when the paw slid
    c.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const angle = ((i % steps) / steps) * Math.PI * 2;
      const wobble = 1 + Math.sin(angle * 3 + toes.length) * 0.1 + Math.sin(angle * 5 + stretch * 9) * 0.05;
      const x = 64 + Math.cos(angle) * 25 * wobble;
      const y = 80 + Math.sin(angle) * 19 * wobble * stretch;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.fill();

    for (const toe of toes) {
      const { x, y, tilt } = TOE_SPOTS[toe];
      const scale = 0.75 + rand() * 0.4;
      c.beginPath();
      c.ellipse(x + (rand() - 0.5) * 7, y + (rand() - 0.5) * 8, 9 * scale, 12 * scale, tilt + (rand() - 0.5) * 0.4, 0, Math.PI * 2);
      c.fill();
    }
    return print;
  };

  /** The same outline filled with a colour. */
  const tint = (print: HTMLCanvasElement, color: string): HTMLCanvasElement => {
    const layer = document.createElement('canvas');
    layer.width = size;
    layer.height = size;
    const c = layer.getContext('2d');
    if (!c) return layer;
    c.drawImage(print, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, size, size);
    return layer;
  };

  if (ctx) {
    const px = size / 128;
    PRINTS.forEach((kind, i) => {
      const print = stamp(kind);
      const left = i * size;

      // Snow pushed up around the print
      ctx.globalAlpha = 0.8;
      const lip = tint(print, '#ffffff');
      ctx.drawImage(lip, left - 5 * px, -5 * px, size + 10 * px, size + 10 * px);

      // The hollow: shadowed floor, then walls that catch or lose the light
      const hollow = document.createElement('canvas');
      hollow.width = size;
      hollow.height = size;
      const h = hollow.getContext('2d');
      if (!h) return;
      h.drawImage(tint(print, '#7686bb'), 0, 0);
      h.globalCompositeOperation = 'source-atop';
      h.fillStyle = '#3f4e88';
      h.fillRect(0, 0, size, size);
      h.drawImage(tint(print, '#7686bb'), 3 * px, -7 * px);
      h.drawImage(tint(print, '#a3b1da'), 5 * px, -15 * px);
      ctx.globalAlpha = 0.95;
      ctx.drawImage(hollow, left, 0);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
