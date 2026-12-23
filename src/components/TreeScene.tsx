import { useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { LocateFixed, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import type * as THREE from 'three';
import { getMyCharmIds } from '../lib/visitorCharms';
import type { CharmData } from '../types/charm';
import { TREE_FLOOR_Y } from '../utils/treeFloor';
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

const stopPropagation = (e: { stopPropagation: () => void }) => e.stopPropagation();

const CONTROL_BUTTON_CLASS =
  'pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-400/40 bg-amber-50/85 text-stone-700 shadow-sm backdrop-blur-xs transition hover:bg-amber-50 active:scale-95';

interface TreeSceneProps {
  charms: CharmData[];
  onSelectCharm?: (charm: CharmData) => void;
}

export function TreeScene({ charms, onSelectCharm }: TreeSceneProps) {
  const controlsRef = useRef<TreeControlsHandle>(null);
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
        dpr={[1, 2]}
        camera={{ position: [0, 1.4, 7.05], fov: 38 }}
        gl={{ alpha: true, antialias: true }}
        className="h-full w-full"
      >
        <TreeControls ref={controlsRef} />

        <FollowCamera>
          {/* Soft natural craft lighting */}
          <hemisphereLight args={['#fff9eb', '#d2b48c', 0.85]} />
          <directionalLight
            position={[3.5, 5.5, 4]}
            intensity={1.25}
            color="#fff4dc"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={15}
            shadow-camera-left={-2.5}
            shadow-camera-right={2.5}
            shadow-camera-top={3.5}
            shadow-camera-bottom={-1}
          />
          <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#f5d5a7" />

          <Snowfall />
        </FollowCamera>

        {/* Ground shadow catcher */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TREE_FLOOR_Y - 0.055, 0]} receiveShadow>
          <circleGeometry args={[2.6, 36]} />
          <shadowMaterial transparent opacity={0.14} />
        </mesh>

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
