import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createBowGeometry } from '../utils/craftGeometry';
import { createLaceRibbonTexture } from '../utils/laceTexture';
import { getTreeSlot, TREE_SLOT_CAPACITY } from '../utils/treeSlots';

const BOW_COLORS = ['#fff1dc', '#e3aaa3', '#fff1dc'];

/** Bows lean back to rest on the sloping paper. */
const LEAN = 0.66;

// Which gaps between charm spots get a bow, per rim from the bottom up. The top
// two rims have no room for a bow between the rows of charms.
const BOW_ROWS = [
  { gaps: [1, 4, 8, 11, 14], scale: 1 },
  { gaps: [0, 3, 6, 9, 12], scale: 0.86 },
  { gaps: [1, 4, 7, 10], scale: 0.76 },
];

interface BowPlace {
  y: number;
  angle: number;
  scale: number;
}

/** Bows sit just above a rim, midway between two neighbouring charm spots. */
function getBowPlaces(): BowPlace[] {
  const rims = new Map<number, number[]>();
  for (let i = 0; i < TREE_SLOT_CAPACITY; i++) {
    const { position, angle } = getTreeSlot(i);
    const turned = THREE.MathUtils.euclideanModulo(angle, Math.PI * 2);
    rims.set(position[1], [...(rims.get(position[1]) ?? []), turned]);
  }

  const rows = [...rims.entries()].sort(([a], [b]) => a - b);
  return BOW_ROWS.flatMap(({ gaps, scale }, row) => {
    const [rimY, angles] = rows[row];
    angles.sort((a, b) => a - b);
    return gaps.map((gap) => ({
      y: rimY + 0.085 * scale,
      angle: angles[gap] + Math.PI / angles.length,
      scale,
    }));
  });
}

const BOW_PLACES = getBowPlaces();

interface LaceBowsProps {
  /** Distance from the trunk to the paper's surface at a height and angle */
  getSurfaceRadius: (y: number, angle: number) => number;
}

/** Lace-edged ribbon bows tied between the charm spots. */
export function LaceBows({ getSurfaceRadius }: LaceBowsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    () =>
      createBowGeometry({
        width: 0.3,
        height: 0.14,
        tailLength: 0.13,
        tailWidth: 0.05,
      }),
    []
  );
  const lace = useMemo(() => createLaceRibbonTexture(), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const bow = new THREE.Object3D();
    bow.rotation.order = 'YXZ';
    BOW_PLACES.forEach(({ y, angle, scale }, i) => {
      const radius = getSurfaceRadius(y, angle) + 0.03;
      bow.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      bow.rotation.set(-LEAN, Math.PI / 2 - angle, Math.sin(i * 2.4) * 0.08);
      bow.scale.setScalar(scale);
      bow.updateMatrix();
      mesh.setMatrixAt(i, bow.matrix);
      mesh.setColorAt(i, new THREE.Color(BOW_COLORS[i % BOW_COLORS.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [getSurfaceRadius]);

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, BOW_PLACES.length]} castShadow>
      <meshStandardMaterial map={lace} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.75} />
    </instancedMesh>
  );
}
