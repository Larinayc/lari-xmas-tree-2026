import * as THREE from 'three';

/** Ground that fades out at its rim, so it melts into the backdrop. */
export function createSoftDiscTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#e6e6e6');
    grad.addColorStop(0.8, '#555555');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  return new THREE.CanvasTexture(canvas);
}

const ANGEL_SIZE = 256;

function createAngelCanvas(draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ANGEL_SIZE;
  canvas.height = ANGEL_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    draw(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A paper-cut angel in profile, facing right: halo, bun, praying hands, flowing gown. */
export function createAngelBodyTexture(): THREE.CanvasTexture {
  return createAngelCanvas((ctx) => {
    // Halo
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(146, 34, 23, 7, -0.12, 0, Math.PI * 2);
    ctx.stroke();

    // Head and hair bun
    ctx.beginPath();
    ctx.arc(147, 66, 18, 0, Math.PI * 2);
    ctx.arc(127, 61, 10, 0, Math.PI * 2);
    ctx.fill();

    // Gown, trailing behind
    ctx.beginPath();
    ctx.moveTo(140, 84);
    ctx.bezierCurveTo(158, 88, 164, 108, 157, 132);
    ctx.bezierCurveTo(160, 168, 164, 198, 152, 226);
    ctx.bezierCurveTo(136, 218, 128, 236, 110, 228);
    ctx.bezierCurveTo(94, 222, 82, 238, 56, 230);
    ctx.bezierCurveTo(92, 204, 112, 166, 122, 128);
    ctx.bezierCurveTo(124, 106, 126, 90, 140, 84);
    ctx.fill();

    // Sleeve and praying hands
    ctx.beginPath();
    ctx.moveTo(142, 98);
    ctx.bezierCurveTo(158, 118, 172, 116, 190, 90);
    ctx.bezierCurveTo(192, 84, 187, 82, 183, 87);
    ctx.bezierCurveTo(174, 98, 166, 100, 156, 92);
    ctx.fill();
  });
}

/** One feathered wing, hinged at the bottom right of the canvas. */
export function createAngelWingTexture(): THREE.CanvasTexture {
  return createAngelCanvas((ctx) => {
    const feathers = [
      { angle: -2.12, length: 205, width: 25 },
      { angle: -2.33, length: 212, width: 25 },
      { angle: -2.54, length: 196, width: 24 },
      { angle: -2.76, length: 168, width: 22 },
      { angle: -2.98, length: 134, width: 20 },
      { angle: -3.2, length: 98, width: 17 },
    ];
    for (const { angle, length, width } of feathers) {
      ctx.save();
      ctx.translate(226, 214);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(length * 0.35, -width, length * 0.85, -width, length, 0);
      ctx.bezierCurveTo(length * 0.85, width * 0.7, length * 0.35, width * 0.7, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  });
}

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
