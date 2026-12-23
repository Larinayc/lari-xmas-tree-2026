import * as THREE from 'three';
import type { CharmShape } from '../types/charm';
import { DRAWING_SIZE, getCharmFace } from './charmShape';

/**
 * Generates a soft, fuzzy wool/felt fiber bump texture for matte plush charms.
 */
export function createFeltFabricTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    let seed = 9001;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Soft felt nubs
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = Math.floor(102 + rand() * 52);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 1.8, 1.8);
    }

    // Short fuzzy wool fibers
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 450; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 7;
      const angle = rand() * Math.PI * 2;
      const v = rand() > 0.5 ? 165 : 92;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.4)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

function setStitchStyle(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = 'rgba(250, 242, 224, 0.85)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.setLineDash([12, 14]);
}

function drawBlanketStitchBorder(
  ctx: CanvasRenderingContext2D,
  size: number,
  shape: CharmShape
) {
  const cx = size / 2;
  const cy = size / 2;
  ctx.save();
  setStitchStyle(ctx);

  if (shape === 'circle' || shape === 'scalloped') {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
    ctx.stroke();
  } else if (shape === 'star') {
    ctx.beginPath();
    const spikes = 5;
    const outer = size * 0.41;
    const inner = size * 0.2;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (shape === 'heart') {
    ctx.beginPath();
    const s = size * 0.26;
    ctx.moveTo(cx, cy + s * 1.15);
    ctx.bezierCurveTo(cx - s * 1.6, cy + s * 0.2, cx - s * 1.35, cy - s * 1.05, cx, cy - s * 0.35);
    ctx.bezierCurveTo(cx + s * 1.35, cy - s * 1.05, cx + s * 1.6, cy + s * 0.2, cx, cy + s * 1.15);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSampleDoodle(ctx: CanvasRenderingContext2D, size: number, key: string) {
  const cx = size / 2;
  const cy = size / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(30, 20, 10, 0.28)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  if (key === 'sample:snowflake') {
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 14;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const r = size * 0.24;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
  } else if (key === 'sample:smile') {
    ctx.strokeStyle = '#fff6df';
    ctx.lineWidth = 14;
    ctx.fillStyle = '#fff6df';
    ctx.beginPath();
    ctx.arc(cx - 46, cy - 26, 12, 0, Math.PI * 2);
    ctx.arc(cx + 46, cy - 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 62, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (key === 'sample:heart') {
    ctx.strokeStyle = '#fff5ea';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 62);
    ctx.bezierCurveTo(cx - 95, cy + 10, cx - 78, cy - 68, cx, cy - 22);
    ctx.bezierCurveTo(cx + 78, cy - 68, cx + 95, cy + 10, cx, cy + 62);
    ctx.stroke();
  } else if (key === 'sample:candy') {
    ctx.strokeStyle = '#fff8ee';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx - 10, cy - 35, 36, Math.PI, 0);
    ctx.lineTo(cx + 26, cy + 75);
    ctx.stroke();
    ctx.strokeStyle = '#d9483b';
    ctx.lineWidth = 10;
    ctx.setLineDash([10, 16]);
    ctx.stroke();
  } else {
    // Default sample: little stitched pine tree
    ctx.strokeStyle = '#f8f2e4';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 75);
    ctx.lineTo(cx - 65, cy + 45);
    ctx.lineTo(cx + 65, cy + 45);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 45);
    ctx.lineTo(cx, cy + 82);
    ctx.stroke();
  }

  ctx.restore();
}

// Drawings made on the charm-shaped pad carry this after the PNG's end, where image readers
// ignore it. Older drawings, made on a square, keep their place in the middle of the charm.
const SHAPED_MARK = 'charm-shaped';
const SQUARE_DOODLE_SIZE = 0.25;

export function markAsShaped(pngDataUrl: string): string {
  const [prefix, data] = pngDataUrl.split(',');
  return `${prefix},${btoa(atob(data) + SHAPED_MARK)}`;
}

export function isShapedDrawing(imageData: string): boolean {
  if (!imageData.startsWith('data:image/png;base64,')) return false;
  try {
    return atob(imageData.slice(-24)).endsWith(SHAPED_MARK);
  } catch {
    return false; // The saved image is damaged
  }
}

/** Side of the square, in scene units, that createEmbroideredTexture's result covers. */
export function getDoodleSize(imageData: string, shape: CharmShape): number {
  return isShapedDrawing(imageData) ? getCharmFace(shape).size : SQUARE_DOODLE_SIZE;
}

/**
 * Creates a 512x512 transparent CanvasTexture with blanket-stitch border
 * and embroidered/doodled artwork.
 */
export function createEmbroideredTexture(
  imageData: string,
  shape: CharmShape
): THREE.CanvasTexture {
  const size = DRAWING_SIZE;
  const isShaped = isShapedDrawing(imageData);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    if (isShaped) {
      setStitchStyle(ctx);
      ctx.stroke(new Path2D(getCharmFace(shape).stitches));
      ctx.setLineDash([]);
    } else {
      drawBlanketStitchBorder(ctx, size, shape);
    }

    if (imageData.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        ctx.shadowColor = 'rgba(30, 20, 10, 0.28)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;
        // Square drawings sit slightly inside the blanket-stitch border
        const pad = isShaped ? 0 : size * 0.16;
        ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
        ctx.restore();
        texture.needsUpdate = true;
      };
      img.src = imageData;
    } else {
      drawSampleDoodle(ctx, size, imageData);
    }
  }

  texture.needsUpdate = true;
  return texture;
}
