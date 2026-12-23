import * as THREE from 'three';

/**
 * One repeat of a satin ribbon edged with lace: scalloped borders with eyelets
 * cut right through. Drawn near-white so the bow's own colour tints it.
 */
export function createLaceRibbonTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const border = size * 0.2;

    // Lace borders: two scallops per repeat on each edge
    ctx.fillStyle = '#ffffff';
    for (const edgeY of [border, size - border]) {
      for (let i = 0; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc((i * size) / 2, edgeY, size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Satin centre with soft folds
    const satin = ctx.createLinearGradient(0, border, 0, size - border);
    satin.addColorStop(0, '#e9dcd2');
    satin.addColorStop(0.3, '#ffffff');
    satin.addColorStop(0.7, '#fbf4ee');
    satin.addColorStop(1, '#e4d5ca');
    ctx.fillStyle = satin;
    ctx.fillRect(0, border + 6, size, size - border * 2 - 12);

    // Eyelets punched through the lace
    ctx.globalCompositeOperation = 'destination-out';
    for (const edgeY of [border * 0.62, size - border * 0.62]) {
      for (let i = 0; i <= 2; i++) {
        for (const [dx, r] of [[0, 7], [-17, 4.5], [17, 4.5]]) {
          ctx.beginPath();
          ctx.arc((i * size) / 2 + dx, edgeY + (dx === 0 ? 0 : (edgeY < size / 2 ? 7 : -7)), r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // Running stitch where the lace meets the satin
    ctx.strokeStyle = '#cdb6a8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    for (const y of [border + 8, size - border - 8]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
