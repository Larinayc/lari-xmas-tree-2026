import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLaceBowGeometry, mergeParts } from '../utils/craftGeometry';
import { createPlushHead, type PlushColors, type PlushHeadKind } from '../utils/plushGeometry';
import { HEAD_PLACES, HEAD_WIDTH, type SurfaceProbe } from '../utils/treeTrimmings';
import { LaceMaterial } from './LaceBows';
import { PlushBodyMaterial, PlushPileMaterial } from './PlushMaterials';

const HEADS: { kind: PlushHeadKind; colors: PlushColors }[] = [
  { kind: 'bunny', colors: { fur: '#fff6ea', soft: '#fff0e2' } },
  { kind: 'bear', colors: { fur: '#c98d52', soft: '#f8e3c6' } },
  { kind: 'lamb', colors: { fur: '#fff6ea', soft: '#eccbb0' } },
  { kind: 'panda', colors: { fur: '#fffaf2', soft: '#fff3e8' } },
  { kind: 'kitten', colors: { fur: '#e6b3ab', soft: '#fff0e2' } },
];

/** Width the heads are modelled at */
const MODEL_WIDTH = 0.2;
const HEAD_SCALE = HEAD_WIDTH / MODEL_WIDTH;
/** From the hook down to the middle of the head */
const DROP = 0.052;

// Every third head wears a bow, by turns beside an ear and at the neck
const WORN_BOW_WIDTH = 0.115;
const WORN_BOWS = [
  { x: 0.066, y: 0.066, z: 0.032, tilt: -0.5 },
  { x: 0, y: -0.082, z: 0.03, tilt: 0 },
];

interface HungHead {
  hook: THREE.Matrix4;
  phase: number;
  /** Which animal it is, and which copy of that animal */
  animal: number;
  copy: number;
  /** The bow it wears, placed relative to the head */
  bow: THREE.Matrix4 | null;
}

function createHookGeometry(): THREE.BufferGeometry {
  const ring = new THREE.TorusGeometry(0.011, 0.0018, 6, 14);
  ring.translate(0, 0.011, 0);
  const thread = new THREE.CylinderGeometry(0.0014, 0.0014, 0.03, 5);
  thread.translate(0, -0.015, 0);
  return mergeParts([ring, thread]);
}

/** Follows the paper down to its cut edge, so a head hangs clear of it. */
function findPaperEdge(getSurfaceRadius: SurfaceProbe, startY: number, angle: number) {
  const step = 0.006;
  let y = startY;
  let radius = getSurfaceRadius(y, angle);
  for (let i = 0; i < 20; i++) {
    const below = getSurfaceRadius(y - step, angle);
    // Past the edge, the probe reaches the layer underneath or the trunk
    if (below < radius - 0.05) break;
    y -= step;
    radius = below;
  }
  return { y, radius };
}

function hangHeads(getSurfaceRadius: SurfaceProbe): HungHead[] {
  return HEAD_PLACES.map((place, i) => {
    const { angle, lean } = place;
    // Leaning heads rest on the paper instead of hanging from its edge
    const { y, radius: paperRadius } =
      lean > 0
        ? { y: place.y, radius: getSurfaceRadius(place.y, angle) }
        : findPaperEdge(getSurfaceRadius, place.y, angle);
    const radius = paperRadius + 0.055;
    const hook = new THREE.Object3D();
    hook.rotation.order = 'YXZ';
    hook.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    hook.rotation.set(-lean, Math.PI / 2 - angle, 0);
    hook.updateMatrix();

    let bow: THREE.Matrix4 | null = null;
    if (i % 3 === 0) {
      const { x, y: up, z, tilt } = WORN_BOWS[(i / 3) % WORN_BOWS.length];
      bow = new THREE.Matrix4().makeRotationZ(tilt).setPosition(x, up, z);
    }

    return {
      hook: hook.matrix,
      phase: i * 1.7,
      animal: i % HEADS.length,
      copy: Math.floor(i / HEADS.length),
      bow,
    };
  });
}

const HEAD_COUNTS = HEADS.map(
  (_, animal) => HEAD_PLACES.filter((_, i) => i % HEADS.length === animal).length
);
const BOW_COUNT = Math.ceil(HEAD_PLACES.length / 3);

/**
 * Tiny flat plush animal heads, hanging on threads between the charm spots.
 * They ignore clicks, so they never get in the way of opening a charm.
 */
export function PlushHeads({ getSurfaceRadius }: { getSurfaceRadius: SurfaceProbe }) {
  const bodyRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const pileRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const hooksRef = useRef<THREE.InstancedMesh>(null);
  const bowsRef = useRef<THREE.InstancedMesh>(null);

  const animals = useMemo(() => HEADS.map(({ kind, colors }) => createPlushHead(kind, colors)), []);
  const hookGeometry = useMemo(() => createHookGeometry(), []);
  const bowGeometry = useMemo(() => createLaceBowGeometry(WORN_BOW_WIDTH), []);
  const heads = useMemo(() => hangHeads(getSurfaceRadius), [getSurfaceRadius]);

  const scratch = useMemo(
    () => ({
      swing: new THREE.Object3D(),
      hung: new THREE.Matrix4(),
      head: new THREE.Matrix4(),
      worn: new THREE.Matrix4(),
      toHead: new THREE.Matrix4().compose(
        new THREE.Vector3(0, -DROP, 0),
        new THREE.Quaternion(),
        new THREE.Vector3().setScalar(HEAD_SCALE)
      ),
    }),
    []
  );

  // Sway like the charms do, a little less because these are lighter
  useFrame(({ clock }) => {
    const hooks = hooksRef.current;
    const bows = bowsRef.current;
    if (!hooks || !bows) return;
    const t = clock.getElapsedTime();
    const { swing, hung, head, worn, toHead } = scratch;
    let bowIndex = 0;

    heads.forEach(({ hook, phase, animal, copy, bow }, i) => {
      swing.rotation.set(0, Math.sin(t * 0.8 + phase) * 0.12, Math.sin(t * 1.4 + phase) * 0.1);
      swing.updateMatrix();
      hung.multiplyMatrices(hook, swing.matrix);
      head.multiplyMatrices(hung, toHead);
      hooks.setMatrixAt(i, hung);
      bodyRefs.current[animal]?.setMatrixAt(copy, head);
      pileRefs.current[animal]?.setMatrixAt(copy, head);
      if (bow) bows.setMatrixAt(bowIndex++, worn.multiplyMatrices(head, bow));
    });

    for (const mesh of [hooks, bows, ...bodyRefs.current, ...pileRefs.current]) {
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      {animals.map(({ body, pile }, a) => (
        <group key={HEADS[a].kind}>
          <instancedMesh
            ref={(mesh) => {
              bodyRefs.current[a] = mesh;
            }}
            args={[body, undefined, HEAD_COUNTS[a]]}
            frustumCulled={false}
            raycast={() => null}
            castShadow
          >
            <PlushBodyMaterial />
          </instancedMesh>
          <instancedMesh
            ref={(mesh) => {
              pileRefs.current[a] = mesh;
            }}
            args={[pile, undefined, HEAD_COUNTS[a]]}
            frustumCulled={false}
            raycast={() => null}
          >
            <PlushPileMaterial />
          </instancedMesh>
        </group>
      ))}
      <instancedMesh
        ref={hooksRef}
        args={[hookGeometry, undefined, HEAD_PLACES.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <meshStandardMaterial color="#efe4d1" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={bowsRef}
        args={[bowGeometry, undefined, BOW_COUNT]}
        frustumCulled={false}
        raycast={() => null}
      >
        <LaceMaterial />
      </instancedMesh>
    </>
  );
}
