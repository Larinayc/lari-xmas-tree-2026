import * as THREE from 'three';
import { createRandom } from './random';

/** Pulled cotton wool: soft cloudy lumps under a tangle of fine curly fibres. */
export function createCottonTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rand = createRandom(314);
    ctx.fillStyle = '#e4e4e4';
    ctx.fillRect(0, 0, size, size);

    // Draw across the edges too, so the texture tiles without seams
    const tiled = (x: number, y: number, reach: number, draw: () => void) => {
      for (const dx of [-size, 0, size]) {
        for (const dy of [-size, 0, size]) {
          if (x + dx < -reach || x + dx > size + reach || y + dy < -reach || y + dy > size + reach) continue;
          ctx.save();
          ctx.translate(x + dx, y + dy);
          draw();
          ctx.restore();
        }
      }
    };

    for (let i = 0; i < 260; i++) {
      const radius = 14 + rand() * 38;
      const lump = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      const shade = rand() > 0.45 ? '255,255,255' : '176,176,176';
      lump.addColorStop(0, `rgba(${shade},0.4)`);
      lump.addColorStop(1, `rgba(${shade},0)`);
      tiled(rand() * size, rand() * size, radius, () => {
        ctx.fillStyle = lump;
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      });
    }

    for (let i = 0; i < 2600; i++) {
      const length = 10 + rand() * 26;
      const angle = rand() * Math.PI * 2;
      const curl = (rand() - 0.5) * 24;
      const isLight = rand() > 0.3;
      const width = 0.5 + rand() * 0.8;
      tiled(rand() * size, rand() * size, 40, () => {
        ctx.rotate(angle);
        ctx.lineWidth = width;
        ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.55)' : 'rgba(150,150,150,0.3)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(length * 0.3, curl, length * 0.7, -curl, length, curl * 0.4);
        ctx.stroke();
      });
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export const COTTON_TUFT_VARIANTS = 4;

/** A row of fluffy cotton tufts, lit from above and wispy around the edges. */
export function createCottonTuftTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size * COTTON_TUFT_VARIANTS;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rand = createRandom(512);
    ctx.lineCap = 'round';

    for (let variant = 0; variant < COTTON_TUFT_VARIANTS; variant++) {
      ctx.save();
      ctx.translate(size * (variant + 0.5), size / 2);
      // Leave a margin so no wisp is cut off square
      ctx.scale((size / 256) * 0.8, (size / 256) * 0.8);

      const lobes = Array.from({ length: 9 }, (_, i) => {
        const angle = (i / 9) * Math.PI * 2 + rand() * 0.5;
        const reach = i === 0 ? 0 : 26 + rand() * 24;
        return { x: Math.cos(angle) * reach * 1.15, y: Math.sin(angle) * reach * 0.85, r: 36 + rand() * 16 };
      }).sort((a, b) => b.y - a.y);

      // Wisps reaching out past the body
      for (let i = 0; i < 420; i++) {
        const lobe = lobes[Math.floor(rand() * lobes.length)];
        const angle = rand() * Math.PI * 2;
        const start = lobe.r * (0.3 + rand() * 0.4);
        const end = lobe.r * (0.9 + rand() * 0.45);
        const curl = angle + (rand() - 0.5) * 1.3;
        ctx.lineWidth = 0.8 + rand() * 1.2;
        ctx.strokeStyle = `rgba(240, 244, 255, ${0.12 + rand() * 0.25})`;
        ctx.beginPath();
        ctx.moveTo(lobe.x + Math.cos(angle) * start, lobe.y + Math.sin(angle) * start);
        ctx.quadraticCurveTo(
          lobe.x + Math.cos(angle) * end,
          lobe.y + Math.sin(angle) * end,
          lobe.x + Math.cos(curl) * end,
          lobe.y + Math.sin(curl) * end
        );
        ctx.stroke();
      }

      // Soft lobes, lower ones first, each with a bright top and a cool underside
      for (const { x, y, r } of lobes) {
        const shade = ctx.createRadialGradient(x, y, 0, x, y, r);
        shade.addColorStop(0, 'rgba(203, 212, 238, 0.95)');
        shade.addColorStop(0.55, 'rgba(208, 216, 240, 0.7)');
        shade.addColorStop(1, 'rgba(214, 222, 244, 0)');
        ctx.fillStyle = shade;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);

        const top = y - r * 0.24;
        const light = ctx.createRadialGradient(x, top, 0, x, top, r * 0.8);
        light.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        light.addColorStop(0.5, 'rgba(255, 255, 255, 0.55)');
        light.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = light;
        ctx.fillRect(x - r, top - r, r * 2, r * 2);
      }

      // Fibres catching the light on the surface
      for (let i = 0; i < 160; i++) {
        const lobe = lobes[Math.floor(rand() * lobes.length)];
        const angle = rand() * Math.PI * 2;
        const reach = rand() * lobe.r * 0.7;
        const x = lobe.x + Math.cos(angle) * reach;
        const y = lobe.y + Math.sin(angle) * reach;
        ctx.lineWidth = 0.7 + rand() * 0.6;
        ctx.strokeStyle = rand() > 0.35 ? 'rgba(255, 255, 255, 0.6)' : 'rgba(160, 174, 214, 0.3)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + (rand() - 0.5) * 26,
          y + (rand() - 0.5) * 26,
          x + (rand() - 0.5) * 30,
          y + (rand() - 0.5) * 30
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
