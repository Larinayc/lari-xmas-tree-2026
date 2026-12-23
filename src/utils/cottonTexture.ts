import * as THREE from 'three';

/** One soft dab of cotton: white on top, faintly blue below, with no hard edge. */
export function createCottonTuftTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const tone = ctx.createLinearGradient(0, size * 0.25, 0, size * 0.85);
    tone.addColorStop(0, '#ffffff');
    tone.addColorStop(1, '#d5dcf2');
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, size, size);

    const fade = ctx.createRadialGradient(half, half, 0, half, half, half);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
    fade.addColorStop(0.45, 'rgba(0, 0, 0, 0.74)');
    fade.addColorStop(0.72, 'rgba(0, 0, 0, 0.22)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
