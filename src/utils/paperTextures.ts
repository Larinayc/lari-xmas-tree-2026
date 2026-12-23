import * as THREE from 'three';

/**
 * Generates a subtle, matte paper-fiber bump texture on an offscreen canvas.
 */
export function createPaperFiberTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Deterministic pseudo-random generator for consistent craft grain
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Subtle paper grain speckles
    for (let i = 0; i < 3500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = Math.floor(110 + rand() * 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    // Tiny organic paper fibers
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 4 + rand() * 10;
      const angle = rand() * Math.PI * 2;
      const v = rand() > 0.5 ? 148 : 104;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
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

/**
 * Generates a corrugated cardboard ridge bump texture.
 */
export function createCardboardTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const flutes = 24;
    for (let x = 0; x < size; x++) {
      const wave = Math.sin((x / size) * Math.PI * 2 * flutes);
      const v = Math.floor(128 + wave * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, size);
    }

    // Kraft paper speckles
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = rand() > 0.5 ? 160 : 95;
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, 2, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Pale card stock with visible pulp flecks and fibres. Multiplies the paper
 * colour, so the handmade look still shows in dim light where bumps are lost.
 */
export function createPaperGrainTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#ebebeb';
    ctx.fillRect(0, 0, size, size);

    let seed = 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(90,90,90,0.16)';
      ctx.fillRect(rand() * size, rand() * size, 1.6, 1.6);
    }

    for (let i = 0; i < 700; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 5 + rand() * 14;
      const angle = rand() * Math.PI * 2;
      const bend = (rand() - 0.5) * 8;
      ctx.lineWidth = 0.6 + rand() * 0.7;
      ctx.strokeStyle = rand() > 0.35 ? 'rgba(255,255,255,0.6)' : 'rgba(70,70,70,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (Math.cos(angle) * len) / 2 + bend,
        y + (Math.sin(angle) * len) / 2 - bend,
        x + Math.cos(angle) * len,
        y + Math.sin(angle) * len
      );
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 1);
  return texture;
}

/** Tiling noise for the backdrop: broad mottling in red, fine horizontal fibres in green. */
export function createWallNoiseTexture(size = 256): THREE.DataTexture {
  const lattice = (cellsX: number, cellsY: number) => {
    const values = Float32Array.from({ length: cellsX * cellsY }, () => Math.random());
    const at = (x: number, y: number) => values[(y % cellsY) * cellsX + (x % cellsX)];
    const ease = (t: number) => t * t * (3 - 2 * t);
    return (px: number, py: number) => {
      const x = (px / size) * cellsX;
      const y = (py / size) * cellsY;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = ease(x - x0);
      const ty = ease(y - y0);
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
      const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
      return top * (1 - ty) + bottom * ty;
    };
  };
  const broad = lattice(6, 6);
  const medium = lattice(16, 16);
  const fibre = lattice(40, size);

  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      data[i] = (broad(x, y) * 0.6 + medium(x, y) * 0.4) * 255;
      data[i + 1] = fibre(x, y) * 255;
      data[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
