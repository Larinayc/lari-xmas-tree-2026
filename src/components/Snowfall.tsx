import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createSnowflakeTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 252, 245, 1)');
    grad.addColorStop(0.55, 'rgba(255, 250, 240, 0.7)');
    grad.addColorStop(1, 'rgba(255, 250, 240, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

interface FlakeData {
  speed: number;
  freq: number;
  phase: number;
}

export function Snowfall({ count = 95 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const sprite = useMemo(() => createSnowflakeTexture(64), []);

  const { positions, flakes } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const meta: FlakeData[] = [];

    let seed = 2026;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 6.5;
      pos[i * 3 + 1] = -0.3 + rand() * 4.3;
      pos[i * 3 + 2] = (rand() - 0.5) * 4.5;

      meta.push({
        speed: 0.22 + rand() * 0.26,
        freq: 0.8 + rand() * 1.1,
        phase: rand() * Math.PI * 2,
      });
    }

    return { positions: pos, flakes: meta };
  }, [count]);

  useEffect(() => {
    return () => {
      sprite.dispose();
    };
  }, [sprite]);

  useFrame(({ clock }, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      const flake = flakes[i];
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);

      y -= flake.speed * delta;
      x += Math.sin(t * flake.freq + flake.phase) * 0.16 * delta;
      z += Math.cos(t * flake.freq * 0.8 + flake.phase) * 0.1 * delta;

      if (y < -0.4) {
        y = 3.95;
      }

      posAttr.setXYZ(i, x, y, z);
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.075}
        color="#fffaf0"
        transparent
        opacity={0.82}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
