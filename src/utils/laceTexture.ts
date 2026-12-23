import * as THREE from 'three';

/**
 * One repeat of a narrow lace ribbon worked in red and white thread: twisted
 * candy-stripe strands down the middle, and a white looped edge with holes cut
 * right through.
 */
export function createThreadLaceTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const band = { top: size * 0.24, bottom: size * 0.76 };

    // Looped edges, alternating white and red thread
    ctx.lineWidth = 9;
    for (const y of [band.top, band.bottom]) {
      for (let i = 0; i <= 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#fffaf2' : '#b5162b';
        ctx.beginPath();
        ctx.arc((i * size) / 4, y, size * 0.17, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Twisted red and white strands
    ctx.fillStyle = '#fffaf2';
    ctx.fillRect(0, band.top, size, band.bottom - band.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, band.top, size, band.bottom - band.top);
    ctx.clip();
    ctx.strokeStyle = '#b5162b';
    ctx.lineWidth = size * 0.25;
    for (let x = -size; x <= size * 2; x += size / 2) {
      ctx.beginPath();
      ctx.moveTo(x, band.bottom + 10);
      ctx.lineTo(x + size / 2, band.top - 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
