import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { X } from 'lucide-react';
import * as THREE from 'three';
import type { CharmData } from '../types/charm';
import { createEmbroideredTexture, getDoodleSize, isShapedDrawing } from '../utils/feltTextures';
import { CharmFelt } from './CharmFelt';
import { createPlushGeometry, getSharedFeltBump } from './DoodleCharm';
import { WashiTape } from './Scrapbook';

interface CharmDetailModalProps {
  charm: CharmData | null;
  onClose: () => void;
}

function SpinningCharmPreview({ charm }: { charm: CharmData }) {
  const groupRef = useRef<THREE.Group>(null);

  const plushGeometry = useMemo(() => createPlushGeometry(charm.shape), [charm.shape]);
  const feltBump = useMemo(() => getSharedFeltBump(), []);
  const doodleTexture = useMemo(
    () => createEmbroideredTexture(charm.image_data, charm.shape),
    [charm.image_data, charm.shape]
  );

  const doodleSize = getDoodleSize(charm.image_data, charm.shape);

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

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.85;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Thread loop at top */}
      <mesh position={[0, 0.165, 0]}>
        <torusGeometry args={[0.028, 0.0045, 8, 18]} />
        <meshStandardMaterial color="#efe4d1" roughness={0.95} metalness={0} />
      </mesh>
      <mesh position={[0, 0.135, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.035, 6]} />
        <meshStandardMaterial color="#efe4d1" roughness={0.95} />
      </mesh>

      {/* Double-sided plush felt badge */}
      <mesh geometry={plushGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={charm.rim_color}
          roughness={0.96}
          metalness={0}
          bumpMap={feltBump}
          bumpScale={0.016}
        />
      </mesh>

      {/* Front embroidered doodle */}
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[doodleSize, doodleSize]} />
        <meshStandardMaterial
          map={doodleTexture}
          transparent
          alphaTest={0.02}
          roughness={0.9}
          metalness={0}
          depthWrite={false}
        />
      </mesh>

      {/* Back embroidered doodle */}
      <mesh position={[0, 0, -0.04]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[doodleSize, doodleSize]} />
        <meshStandardMaterial
          map={doodleTexture}
          transparent
          alphaTest={0.02}
          roughness={0.9}
          metalness={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function formatCreatedAt(createdAt?: string): string {
  if (!createdAt) return 'Just now';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function CharmDetailModal({ charm, onClose }: CharmDetailModalProps) {
  if (!charm) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121a2e]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="charm-detail-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-full w-full max-w-2xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <WashiTape className="-top-3 left-1/2 z-10 w-28 -translate-x-1/2 -rotate-2" />

        <div className="paper-grain flex min-h-0 flex-col rounded-sm bg-page text-ink shadow-2xl">
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-6 pb-2 sm:px-7">
            <h2
              id="charm-detail-title"
              className="min-w-0 font-marker text-2xl leading-tight wrap-break-word sm:text-3xl"
            >
              A charm from {charm.author_name}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="paper-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              aria-label="Close charm details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid min-h-0 grid-cols-1 items-center gap-6 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-3 pb-7 sm:grid-cols-[1.15fr_1fr] sm:gap-8 sm:px-7">
            {/* The spinning 3D charm, as a big photo print */}
            <figure className="photo-print mx-auto w-full max-w-72 min-w-0 -rotate-1 p-3 pb-0 sm:max-w-none">
              <div
                className="aspect-square w-full overflow-hidden"
                style={{
                  background: 'radial-gradient(circle at 50% 45%, #fff1dc 0%, #e9c9a4 100%)',
                }}
              >
                <Canvas
                  dpr={[1, 2]}
                  camera={{ position: [0, 0.01, 0.68], fov: 36 }}
                  gl={{ alpha: true, antialias: true }}
                  // Measure without the photo's tilt: the tilted size is larger, so the canvas and
                  // the photo would keep stretching each other
                  resize={{ offsetSize: true }}
                  className="h-full w-full"
                >
                  <hemisphereLight args={['#fff9eb', '#d2b48c', 0.95]} />
                  <directionalLight position={[2, 3, 3]} intensity={1.2} color="#fff4dc" />
                  <directionalLight position={[-2, -1, -2]} intensity={0.65} color="#f5d5a7" />
                  <SpinningCharmPreview charm={charm} />
                </Canvas>
              </div>
              <figcaption className="py-3 text-center text-sm text-ink-soft">
                {formatCreatedAt(charm.created_at)}
              </figcaption>
            </figure>

            {/* The note and the original drawing */}
            <div className="flex flex-row-reverse items-center gap-5 sm:flex-col sm:gap-6">
              {charm.message && (
                <div className="paper-shadow relative min-w-0 flex-1 rotate-1 sm:w-full sm:flex-none">
                  <p className="note-paper px-4 pt-4 pb-3 font-marker text-lg wrap-break-word">
                    {charm.message}
                  </p>
                  <WashiTape
                    color="var(--color-pine)"
                    className="-top-3 left-1/2 w-16 -translate-x-1/2 -rotate-3"
                  />
                </div>
              )}

              <figure className="photo-print mx-auto w-32 shrink-0 rotate-2 p-2 pb-0 sm:w-44">
                {isShapedDrawing(charm.image_data) ? (
                  <CharmFelt shape={charm.shape} color={charm.rim_color}>
                    <img
                      src={charm.image_data}
                      alt={`Doodle by ${charm.author_name}`}
                      className="h-full w-full"
                    />
                  </CharmFelt>
                ) : (
                  <div className="aspect-square p-2" style={{ backgroundColor: charm.rim_color }}>
                    {charm.image_data.startsWith('data:image/') ? (
                      <img
                        src={charm.image_data}
                        alt={`Doodle by ${charm.author_name}`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-paper">
                        {charm.image_data}
                      </div>
                    )}
                  </div>
                )}
                <figcaption className="py-2 text-center text-sm text-ink-soft">
                  The doodle
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
