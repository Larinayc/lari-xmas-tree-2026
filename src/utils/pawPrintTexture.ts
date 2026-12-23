import * as THREE from 'three';

/** A cat's paw print in snow, toes at the top: a shaded hollow with a lit lower rim. */
export function createPawPrintTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(size / 128, size / 128);
    const paw = () => {
      ctx.beginPath();
      // Main pad: a rounded triangle with three soft lobes at the heel
      ctx.moveTo(64, 58);
      ctx.bezierCurveTo(82, 58, 94, 78, 94, 92);
      ctx.bezierCurveTo(94, 108, 78, 108, 64, 102);
      ctx.bezierCurveTo(50, 108, 34, 108, 34, 92);
      ctx.bezierCurveTo(34, 78, 46, 58, 64, 58);
      ctx.closePath();
      for (const [x, y, tilt] of [
        [27, 58, -0.45],
        [48, 33, -0.15],
        [80, 33, 0.15],
        [101, 58, 0.45],
      ]) {
        ctx.moveTo(x + 11 * Math.cos(tilt), y + 11 * Math.sin(tilt));
        ctx.ellipse(x, y, 11, 15, tilt, 0, Math.PI * 2);
      }
    };

    ctx.filter = 'blur(2px)';
    ctx.translate(0, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    paw();
    ctx.fill();
    ctx.translate(0, -4);
    ctx.filter = 'blur(1px)';
    ctx.fillStyle = 'rgba(62, 78, 128, 0.85)';
    paw();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
