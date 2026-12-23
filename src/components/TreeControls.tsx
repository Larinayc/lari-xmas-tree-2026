import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

type OrbitControlsImpl = React.ComponentRef<typeof OrbitControls>;

export interface TreeControlsHandle {
  zoomBy: (factor: number) => void;
  focusCharm: (charmId: string) => void;
  reset: () => void;
}

interface View {
  y: number;
  azimuth: number;
  polar: number;
  distance: number;
}

// Tree and gifts span y in [-0.39, 3.07]; the full view looks at this height
const CENTER_Y = 1.25;
const LOWEST_Y = 0;
const HIGHEST_Y = 2.9;

const MIN_DISTANCE = 2.2;
const FOCUS_GAP = 1.7;
const MIN_POLAR = Math.PI * 0.3;
const MAX_POLAR = Math.PI * 0.54;

const SPIN_SECONDS_PER_TURN = 60;
const SPIN_RESUME_MS = 4000;

export const charmObjectName = (charmId: string) => `charm:${charmId}`;

/**
 * Distance that frames the whole tree across desktop and mobile viewports:
 * - Tree bottom sits ~1/5 (20%) from the bottom of the viewport
 * - Leaves ~16% breathing room above the star topper
 * - Pulls back automatically on narrow/portrait screens so boughs never clip horizontally
 */
function getFitDistance(fov: number, aspect: number): number {
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  const visibleHeight = 5.3;
  const minVisibleWidth = 3.4;
  return Math.max(visibleHeight / 2 / tanHalfFov, minVisibleWidth / 2 / (tanHalfFov * aspect));
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Drag to turn, scroll or pinch to zoom, with a slow idle spin in the full view.
 * The camera orbits instead of the tree, so anything that should stay put relative
 * to the viewer (lights, snow) must follow the camera's azimuth.
 */
export function TreeControls({ ref }: { ref?: Ref<TreeControlsHandle> }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const fitDistanceRef = useRef<number | null>(null);
  const flightRef = useRef<View | null>(null);
  const isDraggingRef = useRef(false);
  const lastInputRef = useRef(-Infinity);

  const fitDistance = getFitDistance(camera.fov, size.width / Math.max(size.height, 1));

  const applyView = useCallback(
    ({ y, azimuth, polar, distance }: View) => {
      const controls = controlsRef.current;
      if (!controls) return;
      controls.target.set(0, y, 0);
      camera.position.setFromSphericalCoords(distance, polar, azimuth).add(controls.target);
      controls.update();
    },
    [camera]
  );

  const getView = useCallback((): View | null => {
    const controls = controlsRef.current;
    if (!controls) return null;
    return {
      y: controls.target.y,
      azimuth: controls.getAzimuthalAngle(),
      polar: controls.getPolarAngle(),
      distance: controls.getDistance(),
    };
  }, []);

  // Frame the tree on load; on resize keep the visitor's angle and relative zoom
  useEffect(() => {
    const view = getView();
    if (!view) return;
    const previousFit = fitDistanceRef.current;
    fitDistanceRef.current = fitDistance;
    if (previousFit === null) {
      applyView({ y: CENTER_Y, azimuth: 0, polar: Math.PI / 2, distance: fitDistance });
    } else if (previousFit !== fitDistance) {
      const distance = Math.max(MIN_DISTANCE, (view.distance / previousFit) * fitDistance);
      applyView({ ...view, distance });
    }
  }, [applyView, getView, fitDistance]);

  const flyTo = useCallback(
    (next: Partial<View>) => {
      const view = getView();
      if (!view) return;
      const target = { ...view, ...next };
      lastInputRef.current = performance.now();
      if (prefersReducedMotion()) {
        applyView(target);
      } else {
        flightRef.current = target;
      }
    },
    [applyView, getView]
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => {
        const from = flightRef.current ?? getView();
        if (!from) return;
        const distance = THREE.MathUtils.clamp(from.distance * factor, MIN_DISTANCE, fitDistance);
        flyTo({ ...from, distance });
      },
      focusCharm: (charmId) => {
        const charm = scene.getObjectByName(charmObjectName(charmId));
        if (!charm) return;
        const { x, y, z } = charm.getWorldPosition(new THREE.Vector3());
        flyTo({
          y,
          azimuth: Math.atan2(x, z),
          polar: Math.PI / 2,
          distance: THREE.MathUtils.clamp(Math.hypot(x, z) + FOCUS_GAP, MIN_DISTANCE, fitDistance),
        });
      },
      reset: () => flyTo({ y: CENTER_Y, polar: Math.PI / 2, distance: fitDistance }),
    }),
    [fitDistance, flyTo, getView, scene]
  );

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const view = getView();
    if (!controls || !view) return;

    const flight = flightRef.current;
    if (flight) {
      const t = 1 - Math.exp(-5 * delta);
      const turn = THREE.MathUtils.euclideanModulo(flight.azimuth - view.azimuth + Math.PI, Math.PI * 2) - Math.PI;
      const arrived =
        Math.abs(turn) < 0.002 &&
        Math.abs(flight.y - view.y) < 0.002 &&
        Math.abs(flight.polar - view.polar) < 0.002 &&
        Math.abs(flight.distance - view.distance) < 0.004;
      if (arrived) {
        flightRef.current = null;
        applyView(flight);
      } else {
        applyView({
          y: THREE.MathUtils.lerp(view.y, flight.y, t),
          azimuth: view.azimuth + turn * t,
          polar: THREE.MathUtils.lerp(view.polar, flight.polar, t),
          distance: THREE.MathUtils.lerp(view.distance, flight.distance, t),
        });
      }
    } else {
      // Keep the trunk centred, and let the view move up and down only as far as it is zoomed in
      const zoom = THREE.MathUtils.clamp(
        (fitDistance - view.distance) / (fitDistance - MIN_DISTANCE),
        0,
        1
      );
      const reach = Math.min(1, zoom * 2);
      const y = THREE.MathUtils.clamp(
        view.y,
        THREE.MathUtils.lerp(CENTER_Y, LOWEST_Y, reach),
        THREE.MathUtils.lerp(CENTER_Y, HIGHEST_Y, reach)
      );
      camera.position.x -= controls.target.x;
      camera.position.y += y - controls.target.y;
      camera.position.z -= controls.target.z;
      controls.target.set(0, y, 0);
    }

    // Idle spin only in the full view, so a zoomed-in charm never drifts away
    // OrbitControls turns a fixed step per frame (speed 1 = one turn per 3600 frames), so scale
    // by the frame time to keep the same pace on every screen
    controls.autoRotateSpeed = (3600 * Math.min(delta, 0.25)) / SPIN_SECONDS_PER_TURN;
    controls.autoRotate =
      !flightRef.current &&
      !isDraggingRef.current &&
      view.distance > fitDistance * 0.9 &&
      performance.now() - lastInputRef.current > SPIN_RESUME_MS &&
      !prefersReducedMotion();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      zoomToCursor
      minDistance={MIN_DISTANCE}
      maxDistance={fitDistance}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      onStart={() => {
        isDraggingRef.current = true;
        flightRef.current = null;
      }}
      onEnd={() => {
        isDraggingRef.current = false;
        lastInputRef.current = performance.now();
      }}
    />
  );
}
