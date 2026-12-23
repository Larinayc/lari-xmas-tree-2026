import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { LocateFixed, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import type * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { hideLoadingScreen } from '../lib/loadingScreen';
import { getMyCharmIds } from '../lib/visitorCharms';
import type { CharmData } from '../types/charm';
import { Backdrop } from './Backdrop';
import { TREE_FLOOR_Y } from '../utils/treeFloor';
import type { GiftedStuffie } from '../utils/giftedStuffies';
import { getTreeSlot } from '../utils/treeSlots';
import { PaperTree, TREE_GROUP_Y } from './PaperTree';
import { Snowfall } from './Snowfall';
import { SnowyGround } from './SnowyGround';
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

/** Reveals the page once the whole scene has been drawn for the first time. */
function RevealWhenDrawn() {
  const frameRef = useRef(0);

  // This runs before each frame is drawn, so the second call means the first frame is on screen
  useFrame(() => {
    frameRef.current += 1;
    if (frameRef.current === 2) hideLoadingScreen();
  });

  return null;
}

const GROUND_Y = TREE_FLOOR_Y - 0.055;

const stopPropagation = (e: { stopPropagation: () => void }) => e.stopPropagation();

const CONTROL_BUTTON_CLASS =
  'paper-button pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full active:scale-95';

// How far in front of a new charm and a new stuffie the view stops
const ARRIVAL_GAP = 2.5;
const LANDING_GAP = 2.4;
const LANDING_HOLD_MS = 4500;

interface TreeSceneProps {
  charms: CharmData[];
  onSelectCharm?: (charm: CharmData) => void;
  /** The visitor's new charm, while it is being hung */
  arrivingCharm?: CharmData | null;
  onCharmArrived?: () => void;
  stuffies: GiftedStuffie[];
  /** The visitor's new stuffie, once it is being put under the tree */
  landingStuffie?: GiftedStuffie | null;
}

export function TreeScene({
  charms,
  onSelectCharm,
  arrivingCharm,
  onCharmArrived,
  stuffies,
  landingStuffie,
}: TreeSceneProps) {
  const controlsRef = useRef<TreeControlsHandle>(null);
  const [maxDpr, setMaxDpr] = useState(2);
  const lastFoundIdRef = useRef<string | null>(null);

  const myCharms = useMemo(() => {
    const myIds = new Set(getMyCharmIds());
    return charms.filter((charm) => myIds.has(charm.id));
  }, [charms]);

  const arrivingSlot = arrivingCharm?.slot_index;
  useEffect(() => {
    if (arrivingSlot === undefined) return;
    const [x, y, z] = getTreeSlot(arrivingSlot).position;
    controlsRef.current?.visit([x, y + TREE_GROUP_Y - 0.15, z], ARRIVAL_GAP);
  }, [arrivingSlot]);

  const landingPosition = landingStuffie?.place.position;
  useEffect(() => {
    if (!landingPosition) return;
    const [x, y, z] = landingPosition;
    controlsRef.current?.visit([x, y + TREE_GROUP_Y, z], LANDING_GAP, LANDING_HOLD_MS);
  }, [landingPosition]);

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
        shadows="soft"
        flat
        dpr={[1, maxDpr]}
        camera={{ position: [0, 1.4, 7.05], fov: 38 }}
        gl={{ alpha: true, antialias: true }}
        className="h-full w-full"
      >
        {/* If a phone can't keep up, draw fewer pixels rather than dropping frames */}
        <PerformanceMonitor onDecline={() => setMaxDpr((dpr) => Math.max(1, dpr - 0.5))} />

        <RevealWhenDrawn />
        <Backdrop />
        <TreeControls ref={controlsRef} />

        <FollowCamera>
          {/* Dim evening light: bright enough to read the charms by */}
          <hemisphereLight args={[SCENE_PALETTE.light.sky, SCENE_PALETTE.light.ground, 1.9]} />
          <directionalLight
            position={[2.6, 4.5, 5]}
            intensity={1.5}
            color={SCENE_PALETTE.light.key}
            castShadow
            shadow-normalBias={0.02}
            shadow-intensity={0.45}
            shadow-radius={6}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={15}
            shadow-camera-left={-2.5}
            shadow-camera-right={2.5}
            shadow-camera-top={3.5}
            shadow-camera-bottom={-1}
          />
          <directionalLight position={[-3, 2.5, -2.5]} intensity={0.7} color={SCENE_PALETTE.light.rim} />

          <Snowfall floor={GROUND_Y} />
        </FollowCamera>

        <SnowyGround y={GROUND_Y} />

        {/* The paper blocks clicks, so charms hidden behind the tree can't be opened through it */}
        <group onClick={stopPropagation} onPointerOver={stopPropagation}>
          <PaperTree
            charms={charms}
            onSelectCharm={onSelectCharm}
            arrivingCharmId={arrivingCharm?.id}
            onCharmArrived={onCharmArrived}
            stuffies={stuffies}
            landingCharmId={landingStuffie?.charmId}
          />
        </group>
      </Canvas>

      {myCharms.length > 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-24 flex sm:inset-x-6 sm:bottom-7">
          <button
            type="button"
            onClick={handleFindMyCharm}
            className="paper-button pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm active:scale-95"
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
