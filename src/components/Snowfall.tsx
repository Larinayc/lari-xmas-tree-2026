import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { GlowPoints } from './GlowPoints';

interface FlakeData {
  speed: number;
  freq: number;
  phase: number;
}

export function Snowfall({ floor, count = 65 }: { floor: number; count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, sizes, phases, flakes } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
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
        speed: 0.24 + rand() * 0.22,
        freq: 0.8 + rand() * 1.1,
        phase: rand() * Math.PI * 2,
      });
      // Mostly small flakes, with a few big soft ones
      size[i] = 0.14 + rand() ** 2 * 0.16;
      phase[i] = meta[i].phase;
    }

    return { positions: pos, sizes: size, phases: phase, flakes: meta };
  }, [count]);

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

      if (y < floor) {
        y = 3.95;
      }

      posAttr.setXYZ(i, x, y, z);
    }

    posAttr.needsUpdate = true;
  });

  return (
    <GlowPoints
      ref={pointsRef}
      positions={positions}
      sizes={sizes}
      phases={phases}
      color={SCENE_PALETTE.snow}
      opacity={0.9}
      floor={floor}
      twinkle={0.15}
      core={0.4}
    />
  );
}
