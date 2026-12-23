import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createCardboardTexture, createPaperFiberTexture } from '../utils/paperTextures';
import { getTreeSlot } from '../utils/treeSlots';
import type { SurfaceProbe } from '../utils/treeTrimmings';
import type { CharmData } from '../types/charm';
import { TREE_FLOOR_Y } from '../utils/treeFloor';
import { DoodleCharm } from './DoodleCharm';
import { GiftPile } from './GiftPile';
import { LaceBows } from './LaceBows';
import { PlushHeads } from './PlushHeads';

interface TierSpec {
  y: number;
  radiusBottom: number;
  radiusTop: number;
  height: number;
  color: string;
  tiltX: number;
  tiltZ: number;
  rotY: number;
  seed: number;
}

const TIER_SPECS: TierSpec[] = [
  { y: 0.72, radiusBottom: 1.32, radiusTop: 0.42, height: 0.72, color: '#3b5d43', tiltX: 0.014, tiltZ: -0.012, rotY: 0.1, seed: 11 },
  { y: 1.18, radiusBottom: 1.12, radiusTop: 0.34, height: 0.68, color: '#476d4f', tiltX: -0.012, tiltZ: 0.016, rotY: 0.9, seed: 23 },
  { y: 1.62, radiusBottom: 0.92, radiusTop: 0.27, height: 0.64, color: '#3f6347', tiltX: 0.018, tiltZ: 0.01, rotY: 1.7, seed: 37 },
  { y: 2.04, radiusBottom: 0.72, radiusTop: 0.2, height: 0.58, color: '#4f7657', tiltX: -0.015, tiltZ: -0.014, rotY: 2.4, seed: 53 },
  { y: 2.44, radiusBottom: 0.5, radiusTop: 0.05, height: 0.56, color: '#43694b', tiltX: 0.01, tiltZ: 0.012, rotY: 3.1, seed: 71 },
];

/**
 * Builds a hand-cut, deckle-edged paper cone with subtle scissor-snip scallops
 * and carved-in pockets wherever a hanging charm sits so charms are fully exposed.
 */
function createDeckleConeGeometry(
  tier: TierSpec,
  charmPockets: THREE.Vector3[]
): THREE.BufferGeometry {
  const { radiusTop, radiusBottom, height, seed } = tier;
  const radialSegments = 72;
  const heightSegments = 14;
  const geom = new THREE.CylinderGeometry(
    radiusTop,
    radiusBottom,
    height,
    radialSegments,
    heightSegments,
    false
  );

  const tierEuler = new THREE.Euler(tier.tiltX, tier.rotY, tier.tiltZ);
  const treePt = new THREE.Vector3();
  const pocketRadius = 0.27;
  const maxIndent = 0.26;

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);

    if (r > 0.001) {
      const angle = Math.atan2(z, x);
      const normalizedY = (y + height / 2) / height; // 0 at bottom rim, 1 at top
      const rimWeight = Math.max(0, 1 - normalizedY * 1.15);

      // Scissor-snip scalloped deckle edge + slight organic unevenness
      const snip =
        Math.sin(angle * 12 + seed) * 0.032 +
        Math.cos(angle * 7 - seed * 0.5) * 0.022 +
        Math.sin(angle * 23 + seed * 1.3) * 0.01;

      const scale = 1 + snip * rimWeight;
      const verticalJiggle = Math.sin(angle * 9 + seed) * 0.018 * rimWeight;

      x *= scale;
      y += verticalJiggle;
      z *= scale;

      // Subtract / push paper inward where a charm hangs
      if (charmPockets.length > 0) {
        treePt.set(x, y, z).applyEuler(tierEuler);
        treePt.y += tier.y;

        let strongestIndent = 0;
        for (const pocket of charmPockets) {
          const d = treePt.distanceTo(pocket);
          if (d < pocketRadius) {
            const falloff = 0.5 * (1 + Math.cos((d / pocketRadius) * Math.PI));
            const indent = maxIndent * falloff;
            if (indent > strongestIndent) {
              strongestIndent = indent;
            }
          }
        }

        if (strongestIndent > 0) {
          const currentR = Math.hypot(x, z);
          const targetR = Math.max(0.06, currentR - strongestIndent);
          const ratio = targetR / currentR;
          x *= ratio;
          z *= ratio;
        }
      }

      pos.setXYZ(i, x, y, z);
    }
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a slightly imperfect hand-cut 5-point paper star for the tree topper.
 */
function createPaperStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  const outerR = 0.22;
  const innerR = 0.095;

  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const isOuter = i % 2 === 0;
    // Slight hand-cut asymmetry
    const jitter = 1 + Math.sin(i * 2.7) * 0.045;
    const r = (isOuter ? outerR : innerR) * jitter;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

/** Measures how far the paper reaches from the trunk at a height and angle. */
function createSurfaceProbe(tierGeometries: THREE.BufferGeometry[]): SurfaceProbe {
  const tierMeshes = TIER_SPECS.map((tier, idx) => {
    const mesh = new THREE.Mesh(tierGeometries[idx]);
    mesh.position.set(0, tier.y, 0);
    mesh.rotation.set(tier.tiltX, tier.rotY, tier.tiltZ);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const raycaster = new THREE.Raycaster();

  return (y, angle) => {
    const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    raycaster.set(outward.clone().multiplyScalar(2).setY(y), outward.clone().negate());
    const hit = raycaster.intersectObjects(tierMeshes, false)[0];
    return hit ? Math.hypot(hit.point.x, hit.point.z) : 0;
  };
}

interface FairyLightSpec {
  position: [number, number, number];
  phase: number;
}

const FAIRY_LIGHT_COUNT = 18;

/**
 * Winds fairy lights up the tree, resting each one on the paper it passes over.
 * Casts a ray inward at each light's height so lights follow scallops and charm pockets.
 */
function createFairyLights(tierGeometries: THREE.BufferGeometry[]): FairyLightSpec[] {
  const tierMeshes = TIER_SPECS.map((tier, idx) => {
    const mesh = new THREE.Mesh(tierGeometries[idx]);
    mesh.position.set(0, tier.y, 0);
    mesh.rotation.set(tier.tiltX, tier.rotY, tier.tiltZ);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const raycaster = new THREE.Raycaster();

  return Array.from({ length: FAIRY_LIGHT_COUNT }, (_, i) => {
    const t = i / (FAIRY_LIGHT_COUNT - 1);
    const y = 0.52 + t * 2.02;
    const angle = t * Math.PI * 5.5 + 0.2;
    const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));

    raycaster.set(outward.clone().multiplyScalar(2).setY(y), outward.clone().negate());
    const hit = raycaster.intersectObjects(tierMeshes, false)[0];
    const surfaceRadius = hit ? Math.hypot(hit.point.x, hit.point.z) : 0;
    const radius = surfaceRadius + 0.012;

    return {
      position: [outward.x * radius, y, outward.z * radius],
      phase: i * 0.65,
    };
  });
}

const TRUNK_HEIGHT = 0.56 - TREE_FLOOR_Y;

interface PaperTreeProps {
  charms?: CharmData[];
  onSelectCharm?: (charm: CharmData) => void;
}

export function PaperTree({ charms = [], onSelectCharm }: PaperTreeProps) {
  const paperBump = useMemo(() => createPaperFiberTexture(256), []);
  const cardboardBump = useMemo(() => createCardboardTexture(256), []);
  const starGeometry = useMemo(() => createPaperStarGeometry(), []);

  const totalSlots = Math.max(8, charms.length);

  const charmPockets = useMemo(() => {
    return charms.map((charm) => {
      const slot = getTreeSlot(charm.slot_index, totalSlots);
      return new THREE.Vector3(
        slot.position[0],
        slot.position[1] - 0.145,
        slot.position[2]
      );
    });
  }, [charms, totalSlots]);

  const tierGeometries = useMemo(
    () => TIER_SPECS.map((tier) => createDeckleConeGeometry(tier, charmPockets)),
    [charmPockets]
  );

  useEffect(() => {
    return () => {
      tierGeometries.forEach((geom) => geom.dispose());
    };
  }, [tierGeometries]);

  const getSurfaceRadius = useMemo(() => createSurfaceProbe(tierGeometries), [tierGeometries]);
  const fairyLights = useMemo(() => createFairyLights(tierGeometries), [tierGeometries]);

  return (
    <group position={[0, -0.05, 0]}>
      {/* Corrugated cardboard coaster stand */}
      <mesh position={[0, TREE_FLOOR_Y + 0.04, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.08, 36]} />
        <meshStandardMaterial
          color="#b8895e"
          roughness={0.95}
          metalness={0}
          bumpMap={cardboardBump}
          bumpScale={0.015}
        />
      </mesh>

      {/* Corrugated cardboard trunk */}
      <mesh position={[0, 0.62 - TRUNK_HEIGHT / 2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.21, 0.27, TRUNK_HEIGHT, 24]} />
        <meshStandardMaterial
          color="#a3734a"
          roughness={0.94}
          metalness={0}
          bumpMap={cardboardBump}
          bumpScale={0.02}
        />
      </mesh>

      {/* Layered hand-cut cardstock tiers + subtle glue-layer shadow discs */}
      {TIER_SPECS.map((tier, idx) => (
        <group
          key={tier.seed}
          position={[0, tier.y, 0]}
          rotation={[tier.tiltX, tier.rotY, tier.tiltZ]}
        >
          {/* Subtle glue-layer shadow under each cardstock tier */}
          <mesh position={[0, -tier.height / 2 + 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[tier.radiusBottom * 0.8, 32]} />
            <meshBasicMaterial color="#253b2b" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>

          <mesh geometry={tierGeometries[idx]} castShadow receiveShadow>
            <meshStandardMaterial
              color={tier.color}
              roughness={0.92}
              metalness={0}
              bumpMap={paperBump}
              bumpScale={0.012}
            />
          </mesh>
        </group>
      ))}

      {/* Paper star topper + tiny kraft dowel */}
      <mesh position={[0, 2.75, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.14, 10]} />
        <meshStandardMaterial color="#9c6b43" roughness={0.95} />
      </mesh>
      <mesh geometry={starGeometry} position={[0, 2.9, 0]} castShadow>
        <meshStandardMaterial
          color="#e5aa4c"
          roughness={0.88}
          metalness={0}
          bumpMap={paperBump}
          bumpScale={0.01}
        />
      </mesh>

      {/* Warm fairy lights */}
      {fairyLights.map((light, idx) => (
        <mesh key={idx} position={light.position}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial
            color="#fff3cc"
            emissive="#ffca66"
            emissiveIntensity={1.5}
            roughness={0.4}
          />
        </mesh>
      ))}
      <pointLight position={[0.9, 1.4, 0.9]} color="#ffd584" intensity={0.9} distance={3.5} />
      <pointLight position={[-0.8, 2.0, -0.7]} color="#ffd584" intensity={0.7} distance={3.2} />

      <LaceBows getSurfaceRadius={getSurfaceRadius} />
      <PlushHeads getSurfaceRadius={getSurfaceRadius} />
      <GiftPile />

      {/* Render each charm together with its branch hook */}
      {charms.map((charm) => {
        const slot = getTreeSlot(charm.slot_index, totalSlots);
        return (
          <DoodleCharm
            key={charm.id}
            charm={charm}
            position={slot.position}
            angle={slot.angle}
            onSelect={onSelectCharm}
          />
        );
      })}
    </group>
  );
}
