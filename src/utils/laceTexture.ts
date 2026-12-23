import * as THREE from 'three';

const LACE_WHITE = '#fffaf3';
const LACE_RED = '#b5162b';

/**
 * One repeat of a red and white lace ribbon: a red band dotted with little white
 * flowers, edged on both sides with white scallops. The eyelets in the scallops
 * are cut right through.
 */
export function createLaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const scallops = 2;
  const pitch = size / scallops;
  const bandTop = size * 0.31;
  const bandBottom = size - bandTop;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const dot = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const edges = [
      { y: bandTop, out: -1 },
      { y: bandBottom, out: 1 },
    ];

    // White scallops with a fine red picot thread around them
    for (const { y } of edges) {
      for (const [color, radius] of [[LACE_RED, 0.58], [LACE_WHITE, 0.52]] as const) {
        ctx.fillStyle = color;
        for (let i = 0; i <= scallops; i++) dot(i * pitch, y, pitch * radius);
      }
    }

    // Eyelets: a fan of small holes around a larger one in every scallop
    ctx.globalCompositeOperation = 'destination-out';
    for (const { y, out } of edges) {
      for (let i = 0; i <= scallops; i++) {
        dot(i * pitch, y + out * pitch * 0.17, pitch * 0.1);
        for (const a of [-1.05, -0.36, 0.36, 1.05]) {
          dot(i * pitch + Math.sin(a) * pitch * 0.38, y + out * Math.cos(a) * pitch * 0.38, pitch * 0.062);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // Red band, trimmed in white, with a row of tiny flowers
    ctx.fillStyle = LACE_WHITE;
    ctx.fillRect(0, bandTop - 5, size, bandBottom - bandTop + 10);
    ctx.fillStyle = LACE_RED;
    ctx.fillRect(0, bandTop + 5, size, bandBottom - bandTop - 10);
    ctx.fillStyle = LACE_WHITE;
    for (let i = 0; i < scallops; i++) {
      const x = (i + 0.5) * pitch;
      for (let petal = 0; petal < 5; petal++) {
        const a = (petal / 5) * Math.PI * 2;
        dot(x + Math.sin(a) * 13, size / 2 + Math.cos(a) * 13, 7.5);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
