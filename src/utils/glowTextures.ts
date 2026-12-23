import * as THREE from 'three';

/** A bright middle fading smoothly to nothing. */
export function createHaloTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (let i = 0; i <= 10; i++) {
      const d = i / 10;
      grad.addColorStop(d, `rgba(255, 255, 255, ${(1 - d) ** 2.6})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  return new THREE.CanvasTexture(canvas);
}
