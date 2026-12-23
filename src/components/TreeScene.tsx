import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { LocateFixed, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import type * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createSoftDiscTexture } from '../utils/glowTextures';
import { getMyCharmIds } from '../lib/visitorCharms';
import type { CharmData } from '../types/charm';
import { Backdrop } from './Backdrop';
import { BackgroundAngels } from './BackgroundAngels';
import { PaperTree } from './PaperTree';
import { Snowfall } from './Snowfall';
import { TreeControls, type TreeControlsHandle } from './TreeControls';

/** Keeps its children fixed relative to the viewer while the camera orbits the tree. */
function FollowCamera({ children }: { children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

const GROUND_Y = -0.055;

/** Pale snow under the tree, fading into the dark. Catches the tree's shadow. */
function SnowBlanket() {
  const softEdge = useMemo(() => createSoftDiscTexture(), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow>
      <circleGeometry args={[2.4, 48]} />
      <meshStandardMaterial
        color={SCENE_PALETTE.snowBlanket}
        alphaMap={softEdge}
        transparent
        depthWrite={false}
        roughness={1}
      />
    </mesh>
  );
}

const stopPropagation = (e: { stopPropagation: () => void }) => e.stopPropagation();

const CONTROL_BUTTON_CLASS =
  'pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-400/40 bg-amber-50/85 text-stone-700 shadow-sm backdrop-blur-xs transition hover:bg-amber-50 active:scale-95';

interface TreeSceneProps {
  charms: CharmData[];
  onSelectCharm?: (charm: CharmData) => void;
}

export function TreeScene({ charms, onSelectCharm }: TreeSceneProps) {
  const controlsRef = useRef<TreeControlsHandle>(null);
  const [maxDpr, setMaxDpr] = useState(2);
  const lastFoundIdRef = useRef<string | null>(null);

  const myCharms = useMemo(() => {
    const myIds = new Set(getMyCharmIds());
    return charms.filter((charm) => myIds.has(charm.id));
  }, [charms]);

  // Newest first, then step through the visitor's other charms
  const handleFindMyCharm = () => {
    const lastIdx = myCharms.findIndex((charm) => charm.id === lastFoundIdRef.current);
    const next = myCharms[lastIdx > 0 ? lastIdx - 1 : myCharms.length - 1];
    lastFoundIdRef.current = next.id;
    controlsRef.current?.focusCharm(next.id);
  };

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, maxDpr]}
        camera={{ position: [0, 1.4, 7.05], fov: 38 }}
        gl={{ alpha: true, antialias: true }}
        className="h-full w-full"
      >
        {/* If a phone can't keep up, draw fewer pixels rather than dropping frames */}
        <PerformanceMonitor onDecline={() => setMaxDpr((dpr) => Math.max(1, dpr - 0.5))} />

        <Backdrop />
        <TreeControls ref={controlsRef} />

        <FollowCamera>
          {/* Dim, warm evening light: bright enough to read the charms by */}
          <hemisphereLight args={[SCENE_PALETTE.light.sky, SCENE_PALETTE.light.ground, 0.8]} />
          <directionalLight
            position={[2.6, 4.5, 5]}
            intensity={1.15}
            color={SCENE_PALETTE.light.key}
            castShadow
            shadow-normalBias={0.02}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={15}
            shadow-camera-left={-2.5}
            shadow-camera-right={2.5}
            shadow-camera-top={3.5}
            shadow-camera-bottom={-1}
          />
          <directionalLight position={[-3, 2.5, -2.5]} intensity={0.8} color={SCENE_PALETTE.light.rim} />

          <BackgroundAngels />

          <Snowfall />
        </FollowCamera>

        <SnowBlanket />

        {/* The paper blocks clicks, so charms hidden behind the tree can't be opened through it */}
        <group onClick={stopPropagation} onPointerOver={stopPropagation}>
          <PaperTree charms={charms} onSelectCharm={onSelectCharm} />
        </group>
      </Canvas>

      {myCharms.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-22 flex justify-center sm:inset-x-6 sm:bottom-7 sm:justify-start">
          <button
            type="button"
            onClick={handleFindMyCharm}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-stone-400/40 bg-amber-50/85 px-3.5 py-2 text-xs font-medium text-stone-700 shadow-sm backdrop-blur-xs transition hover:bg-amber-50 active:scale-95"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {myCharms.length > 1 ? 'Find my charms' : 'Find my charm'}
          </button>
        </div>
      )}

      <div className="pointer-events-none absolute right-4 bottom-7 flex flex-col gap-2 sm:right-6">
        <button
          type="button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => controlsRef.current?.zoomBy(0.75)}
          className={CONTROL_BUTTON_CLASS}
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => controlsRef.current?.zoomBy(1 / 0.75)}
          className={CONTROL_BUTTON_CLASS}
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Show the whole tree"
          title="Show the whole tree"
          onClick={() => controlsRef.current?.reset()}
          className={CONTROL_BUTTON_CLASS}
        >
          <Maximize className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
