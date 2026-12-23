import * as THREE from 'three';

export type WrapPattern = 'dots' | 'stripes' | 'gingham' | 'stars' | 'sprigs';

/** The pattern fills v from 0 to here; above it the texture is plain white, for ribbons. */
export const WRAP_V_MAX = 0.875;
export const PLAIN_WRAP_UV: [number, number] = [0.5, 0.96];

/** Wrapping paper with a plain white strip along the top edge. */
export function createWrapTexture(
  pattern: WrapPattern,
  paper: string,
  ink: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    const cell = 32;

    if (pattern === 'stripes') {
      for (let x = 0; x < size; x += cell) ctx.fillRect(x, 0, cell * 0.4, size);
    } else if (pattern === 'gingham') {
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < size; i += cell) {
        ctx.fillRect(i, 0, cell / 2, size);
        ctx.fillRect(0, i, size, cell / 2);
      }
      ctx.globalAlpha = 1;
    } else {
      for (let row = 0; row * cell < size; row++) {
        for (let col = 0; col <= size / cell; col += 2) {
          ctx.save();
          ctx.translate((col + (row % 2)) * cell, (row + 0.5) * cell);
          ctx.beginPath();
          if (pattern === 'dots') {
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
          } else if (pattern === 'stars') {
            for (let i = 0; i < 10; i++) {
              const a = (i * Math.PI) / 5 - Math.PI / 2;
              const r = i % 2 === 0 ? 13 : 5.5;
              ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.fill();
          } else {
            ctx.rotate(row % 2 === 0 ? 0.5 : -0.5);
            ctx.lineWidth = 3;
            ctx.moveTo(0, 14);
            ctx.lineTo(0, -14);
            for (const y of [-8, 0, 8]) {
              ctx.moveTo(-8, y - 6);
              ctx.lineTo(0, y);
              ctx.lineTo(8, y - 6);
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size * (1 - WRAP_V_MAX));
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
