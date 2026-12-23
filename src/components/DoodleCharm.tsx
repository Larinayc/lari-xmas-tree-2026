import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharmData, CharmShape } from '../types/charm';
import { createEmbroideredTexture, createFeltFabricTexture } from '../utils/feltTextures';
import { prefersReducedMotion } from '../utils/motion';
import { charmObjectName } from './TreeControls';

const MAX_CLICK_MOVE_PX = 8;

// Drawings give off a little of their own light, so they stay readable in the dim scene
const DOODLE_GLOW = 0.35;

// Drawings paint before the see-through snow and glows, so snow in front of a charm covers its drawing too
const DOODLE_RENDER_ORDER = -3;

// A new charm, in seconds: the view turns to its spot, the charm is held up to look at,
// floats over to its hook, then swings until it hangs still
const ARRIVE_DELAY = 0.5;
const SHOW_TIME = 0.6;
const FLOAT_TIME = 1.5;
const SETTLE_TIME = 1.3;
const CALM_ARRIVE_TIME = 1;

// Path to the hook, seen from the hook with +z pointing out of the tree
const ARRIVE_PATH = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(0, -0.12, 1.15),
  new THREE.Vector3(0, 0.3, 0.75),
  new THREE.Vector3(0, 0, 0)
);

interface DoodleCharmProps {
  charm: CharmData;
  position: [number, number, number];
  angle: number;
  onSelect?: (charm: CharmData) => void;
  /** Floats in and hangs itself up, then calls onArrived once */
  isArriving?: boolean;
  onArrived?: () => void;
}

function createCharmShape(shapeType: CharmShape): THREE.Shape {
  const shape = new THREE.Shape();

  if (shapeType === 'circle') {
    shape.absarc(0, 0, 0.135, 0, Math.PI * 2, false);
    return shape;
  }

  if (shapeType === 'scalloped') {
    const lobes = 10;
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = 0.128 + Math.abs(Math.sin((a * lobes) / 2)) * 0.016;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  if (shapeType === 'star') {
    const spikes = 5;
    const outer = 0.15;
    const inner = 0.075;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes + Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  // Heart silhouette
  const s = 0.095;
  shape.moveTo(0, -s * 1.15);
  shape.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 1.35, s * 1.05, 0, s * 0.35);
  shape.bezierCurveTo(s * 1.35, s * 1.05, s * 1.6, -s * 0.2, 0, -s * 1.15);
  return shape;
}

export function createPlushGeometry(shapeType: CharmShape): THREE.ExtrudeGeometry {
  const shape = createCharmShape(shapeType);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.016,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geom.center();
  return geom;
}

// Shared felt bump texture across all charms
let sharedFeltBump: THREE.CanvasTexture | null = null;
export function getSharedFeltBump(): THREE.CanvasTexture {
  if (!sharedFeltBump) {
    sharedFeltBump = createFeltFabricTexture(256);
  }
  return sharedFeltBump;
}

export function DoodleCharm({
  charm,
  position,
  angle,
  onSelect,
  isArriving = false,
  onArrived,
}: DoodleCharmProps) {
  const arrivalRef = useRef<THREE.Group>(null);
  const arrivalTimeRef = useRef(0);
  const hasArrivedRef = useRef(false);
  const pendulumRef = useRef<THREE.Group>(null);

  const plushGeometry = useMemo(() => createPlushGeometry(charm.shape), [charm.shape]);
  const feltBump = useMemo(() => getSharedFeltBump(), []);
  const doodleTexture = useMemo(
    () => createEmbroideredTexture(charm.image_data, charm.shape),
    [charm.image_data, charm.shape]
  );

  useEffect(() => {
    return () => {
      plushGeometry.dispose();
    };
  }, [plushGeometry]);

  useEffect(() => {
    return () => {
      doodleTexture.dispose();
    };
  }, [doodleTexture]);

  // Gentle pendulum sway with per-slot phase lag (never call setState here)
  useFrame(({ clock }, delta) => {
    if (!pendulumRef.current || !arrivalRef.current) return;
    const t = clock.getElapsedTime();
    const phase = charm.slot_index * 1.15;
    pendulumRef.current.rotation.z = Math.sin(t * 1.55 + phase) * 0.13;
    pendulumRef.current.rotation.x = Math.cos(t * 1.2 + phase) * 0.085;
    pendulumRef.current.rotation.y = Math.sin(t * 0.9 + phase) * 0.08;

    if (!isArriving || hasArrivedRef.current) return;
    // Capped, so a slow frame while the tree makes room for the charm doesn't skip ahead
    arrivalTimeRef.current += Math.min(delta, 0.1);
    const time = arrivalTimeRef.current;
    let isDone: boolean;

    if (prefersReducedMotion()) {
      isDone = time > CALM_ARRIVE_TIME;
    } else {
      const { smootherstep } = THREE.MathUtils;
      const shown = smootherstep(time, ARRIVE_DELAY, ARRIVE_DELAY + SHOW_TIME);
      const floatStart = ARRIVE_DELAY + SHOW_TIME;
      const floated = smootherstep(time, floatStart, floatStart + FLOAT_TIME);
      const settling = time - floatStart - FLOAT_TIME;
      isDone = settling > SETTLE_TIME;

      arrivalRef.current.visible = shown > 0;
      arrivalRef.current.scale.setScalar(Math.max(shown, 0.001));
      ARRIVE_PATH.getPoint(floated, arrivalRef.current.position);
      arrivalRef.current.rotation.y = (1 - shown) * -2;
      if (settling > 0) {
        const fade = Math.max(0, 1 - settling / SETTLE_TIME) ** 2;
        pendulumRef.current.rotation.z += Math.sin(settling * 8) * 0.4 * fade;
      }
    }

    if (isDone) {
      hasArrivedRef.current = true;
      onArrived?.();
    }
  });

  return (
    <group position={position} rotation={[0, -angle + Math.PI / 2, 0]}>
      <group ref={arrivalRef}>
        {/* Branch anchor & thin thread loop */}
        <mesh position={[0, 0.035, 0]}>
          <torusGeometry args={[0.028, 0.004, 8, 18]} />
          <meshStandardMaterial color="#efe4d1" roughness={0.95} metalness={0} />
        </mesh>

        {/* Swinging pendulum group */}
        <group ref={pendulumRef} position={[0, 0.01, 0]}>
          {/* Vertical thread stem connecting loop to charm */}
          <mesh position={[0, -0.022, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.045, 6]} />
            <meshStandardMaterial color="#efe4d1" roughness={0.95} />
          </mesh>

          {/* Plush felt badge (clickable) */}
          <group
            name={charmObjectName(charm.id)}
            position={[0, -0.155, 0]}
            onClick={(e) => {
              e.stopPropagation();
              // Turning the tree with a drag that starts on a charm is not a click
              if (e.delta > MAX_CLICK_MOVE_PX) return;
              onSelect?.(charm);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (onSelect) document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <mesh geometry={plushGeometry} castShadow receiveShadow>
              <meshStandardMaterial
                color={charm.rim_color}
                roughness={0.96}
                metalness={0}
                bumpMap={feltBump}
                bumpScale={1.5}
              />
            </mesh>

            {/* Front 512x512 embroidered doodle + blanket stitch */}
            <mesh position={[0, 0, 0.04]} renderOrder={DOODLE_RENDER_ORDER}>
              <planeGeometry args={[0.25, 0.25]} />
              <meshStandardMaterial
                map={doodleTexture}
                emissive="#ffffff"
                emissiveMap={doodleTexture}
                emissiveIntensity={DOODLE_GLOW}
                transparent
                alphaTest={0.02}
                roughness={0.9}
                metalness={0}
                depthWrite={false}
              />
            </mesh>

            {/* Back 512x512 embroidered doodle so 360° spin looks finished */}
            <mesh position={[0, 0, -0.04]} rotation={[0, Math.PI, 0]} renderOrder={DOODLE_RENDER_ORDER}>
              <planeGeometry args={[0.25, 0.25]} />
              <meshStandardMaterial
                map={doodleTexture}
                emissive="#ffffff"
                emissiveMap={doodleTexture}
                emissiveIntensity={DOODLE_GLOW}
                transparent
                alphaTest={0.02}
                roughness={0.9}
                metalness={0}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
