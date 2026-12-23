import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Calendar, MessageCircle, User, X } from 'lucide-react';
import * as THREE from 'three';
import type { CharmData } from '../types/charm';
import { createEmbroideredTexture } from '../utils/feltTextures';
import { createPlushGeometry, getSharedFeltBump } from './DoodleCharm';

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
        <planeGeometry args={[0.25, 0.25]} />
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
        <planeGeometry args={[0.25, 0.25]} />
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="charm-detail-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-2xl flex-col rounded-3xl border border-stone-300/80 bg-[#fbf5e6] p-5 text-stone-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <div>
            <h2 id="charm-detail-title" className="text-lg font-semibold tracking-tight">
              Felt Charm by {charm.author_name}
            </h2>
            <p className="text-xs text-stone-600">
              Double-sided 3D plush preview &amp; original doodle
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 transition hover:bg-stone-200/70 hover:text-stone-800"
            aria-label="Close charm details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid min-h-0 grid-cols-1 gap-5 overflow-y-auto overscroll-contain sm:grid-cols-2">
          {/* Left: Enlarged spinning 3D double-sided charm */}
          <div className="flex flex-col items-center">
            <div
              className="aspect-square w-full overflow-hidden rounded-2xl border border-stone-300/70 shadow-inner"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, #fffaf0 0%, #f1dfb9 100%)',
              }}
            >
              <Canvas
                dpr={[1, 2]}
                camera={{ position: [0, 0.01, 0.68], fov: 36 }}
                gl={{ alpha: true, antialias: true }}
                className="h-full w-full"
              >
                <hemisphereLight args={['#fff9eb', '#d2b48c', 0.95]} />
                <directionalLight position={[2, 3, 3]} intensity={1.2} color="#fff4dc" />
                <directionalLight position={[-2, -1, -2]} intensity={0.65} color="#f5d5a7" />
                <SpinningCharmPreview charm={charm} />
              </Canvas>
            </div>
            <span className="mt-2 text-xs text-stone-500">3D Plush Ornament (spinning)</span>
          </div>

          {/* Right: Original 2D doodle + creation metadata */}
          <div className="flex flex-col justify-between gap-4">
            <div className="flex flex-col items-center">
              <div
                className="aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl border-4 border-dashed border-amber-100/80 p-3 shadow-inner"
                style={{ backgroundColor: charm.rim_color }}
              >
                {charm.image_data.startsWith('data:image/') ? (
                  <img
                    src={charm.image_data}
                    alt={`Doodle by ${charm.author_name}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-amber-50/80">
                    {charm.image_data}
                  </div>
                )}
              </div>
              <span className="mt-2 text-xs text-stone-500">Original 2D Doodle</span>
            </div>

            <div className="space-y-2 rounded-2xl border border-stone-300/70 bg-white/65 p-3.5 text-sm">
              <div className="flex items-center gap-2 text-stone-700">
                <User className="h-4 w-4 shrink-0 text-stone-500" />
                <span className="text-xs font-medium text-stone-500">Creator:</span>
                <span className="font-medium">{charm.author_name}</span>
              </div>
              <div className="flex items-center gap-2 text-stone-700">
                <Calendar className="h-4 w-4 shrink-0 text-stone-500" />
                <span className="text-xs font-medium text-stone-500">Created:</span>
                <span className="text-xs">{formatCreatedAt(charm.created_at)}</span>
              </div>
              {charm.message && (
                <div className="flex items-start gap-2 pt-0.5 text-stone-700">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                  <p className="text-xs italic leading-relaxed text-stone-700">
                    “{charm.message}”
                  </p>
                </div>
              )}
              <div className="flex items-center gap-2 pt-0.5 text-xs text-stone-600">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full border border-stone-400/60"
                  style={{ backgroundColor: charm.rim_color }}
                />
                <span className="capitalize">{charm.shape} felt</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
