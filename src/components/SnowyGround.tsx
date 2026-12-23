import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createPawPrintTexture, PAW_PRINT_VARIANTS } from '../utils/pawPrintTexture';
import { createRandom } from '../utils/random';
import { CottonTufts, type CottonTuft } from './Cotton';

/** Bare circle under the tree where the presents sit */
const CLEARING_RADIUS = 1.4;
/** Reaches past the camera, so the snow has no visible near edge */
const FIELD_RADIUS = 24;

const { smoothstep } = THREE.MathUtils;

/** Uneven outline of the clearing at an angle around the trunk. */
const clearingEdge = (angle: number) =>
  CLEARING_RADIUS + 0.03 + Math.sin(angle * 5 + 1) * 0.025 + Math.sin(angle * 9) * 0.015;

/** Snow depth: a plump lip around the clearing, then gentle drifts. */
function snowHeight(x: number, z: number): number {
  const fromEdge = Math.hypot(x, z) - clearingEdge(Math.atan2(z, x));
  const lip = smoothstep(fromEdge, 0, 0.16) * 0.05;
  const drifts =
    (0.5 + 0.5 * Math.sin(x * 1.1 + z * 0.5 + 1) * Math.sin(z * 0.9 - x * 0.3)) * 0.07;
  return lip + drifts * smoothstep(fromEdge, 0.05, 0.8);
}

function createFieldGeometry(): THREE.BufferGeometry {
  const rings = 70;
  const segments = 128;
  const geometry = new THREE.PlaneGeometry(1, 1, segments, rings);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2;
    // Fine rings near the clearing, coarse ones far away
    const outward = (1 - uv.getY(i)) ** 2.6;
    const edge = clearingEdge(angle);
    const radius = edge + outward * (FIELD_RADIUS - edge);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    pos.setXYZ(i, x, snowHeight(x, z), z);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(createFieldShading(geometry), 3));
  return geometry;
}

/**
 * Lighting for the snow, worked out once. The snow fills half the screen, so
 * leaving it out of the live lights keeps the scene smooth on phones.
 */
function createFieldShading(geometry: THREE.BufferGeometry): Float32Array {
  const pos = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const lit = new THREE.Color(SCENE_PALETTE.snowField.lit);
  const shaded = new THREE.Color(SCENE_PALETTE.snowField.shaded);
  const far = new THREE.Color(SCENE_PALETTE.snowField.far);
  const warm = new THREE.Color(SCENE_PALETTE.cottonWarm);
  const color = new THREE.Color();
  const shading = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const fromTree = Math.hypot(pos.getX(i), pos.getZ(i));
    // Drifts are shallow, so exaggerate their slopes to make them show
    const slope = (normal.getX(i) * 0.6 + normal.getZ(i) * 0.5) * 3;
    color.lerpColors(shaded, lit, THREE.MathUtils.clamp(0.62 + slope, 0, 1));
    color.lerp(warm, 0.3 * (1 - smoothstep(fromTree, CLEARING_RADIUS, 2.6)));
    color.lerp(far, smoothstep(fromTree, 1.8, 7)).toArray(shading, i * 3);
  }
  return shading;
}

/** Cotton snow that melts into the evening behind the tree. */
function createFieldMaterial() {
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    transparent: true,
  });
  const treeDistance = { value: 7 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTreeDistance = treeDistance;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vDepth;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDepth = -mvPosition.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uTreeDistance;\nvarying float vDepth;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
          diffuseColor.a *= 1.0 - smoothstep(1.5, 7.0, vDepth - uTreeDistance);
          #include <opaque_fragment>
        `
      );
  };
  return { material, treeDistance };
}

/** A soft cotton edge where the snow meets the clearing. */
function createLipTufts(): CottonTuft[] {
  const count = 150;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const radius = clearingEdge(angle) + 0.05;
    return {
      position: new THREE.Vector3(Math.cos(angle) * radius, 0.03, Math.sin(angle) * radius),
      size: 0.25 + Math.sin(angle * 7) * 0.03,
    };
  });
}

const PAW_SIZE = 0.29;
const PAW_STEP = 0.31;
/** How far the left and right paws land from the middle of the track */
const PAW_SPREAD = 0.08;

// Crosses the snow from the left of the screen, then turns in to the clearing.
// Tall screens show more ground in front of the tree, so the cat swings out wider.
const createCatPath = (isTall: boolean) =>
  new THREE.CatmullRomCurve3(
    (isTall
      ? [[-9, 3.4], [-4.5, 4.6], [-2, 4.7], [-0.75, 3.7], [-0.25, 1.62]]
      : [[-9, 1.6], [-5, 2.6], [-2.6, 2.55], [-1.1, 2.5], [-0.35, 1.6]]
    ).map(([x, z]) => new THREE.Vector3(x, 0, z))
  );

// Mostly rough prints with the odd clean one, never the same twice in a row
const PRINT_ORDER = [1, 4, 3, 0, 5, 2, 4, 1, 3, 5, 0, 4, 2, 3];

function createTrackGeometry(isTall: boolean): THREE.BufferGeometry {
  const rand = createRandom(41);
  const path = createCatPath(isTall);
  const count = Math.floor(path.getLength() / PAW_STEP);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < count; i++) {
    const along = Math.min(1, (i + (rand() - 0.5) * 0.35 + 0.2) / count);
    const spot = path.getPointAt(along);
    const ahead = path.getTangentAt(along);
    const heading = Math.atan2(ahead.x, ahead.z) + (rand() - 0.5) * 0.35;
    const spread = (i % 2 === 0 ? 1 : -1) * (PAW_SPREAD + (rand() - 0.5) * 0.04);
    spot.x += ahead.z * spread;
    spot.z -= ahead.x * spread;
    const half = (PAW_SIZE / 2) * (0.88 + rand() * 0.24);
    const variant = PRINT_ORDER[i % PRINT_ORDER.length];

    // Toes (the top of the picture) point the way the cat is heading
    for (const [side, front] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const x = spot.x + (Math.sin(heading) * front - Math.cos(heading) * side) * half;
      const z = spot.z + (Math.cos(heading) * front + Math.sin(heading) * side) * half;
      positions.push(x, snowHeight(x, z) + 0.006, z);
      uvs.push((variant + (side + 1) / 2) / PAW_PRINT_VARIANTS, (front + 1) / 2);
    }
    const first = i * 4;
    indices.push(first, first + 2, first + 1, first + 2, first + 3, first + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/** One track of cat paw prints pressed into the snow, heading for the presents. */
function PawPrints() {
  const texture = useMemo(() => createPawPrintTexture(), []);
  const isTall = useThree(({ size }) => size.width < size.height * 0.9);
  const geometry = useMemo(() => createTrackGeometry(isTall), [isTall]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh geometry={geometry} renderOrder={-1} raycast={() => null}>
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
      />
    </mesh>
  );
}

/** Cotton snow all around, with a bare circle under the tree and a cat's tracks leading to it. */
export function SnowyGround({ y }: { y: number }) {
  const geometry = useMemo(() => createFieldGeometry(), []);
  const { material, treeDistance } = useMemo(() => createFieldMaterial(), []);
  const lipTufts = useMemo(() => createLipTufts(), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ camera }) => {
    treeDistance.value = Math.hypot(camera.position.x, camera.position.z);
  });

  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[CLEARING_RADIUS + 0.12, 64]} />
        <meshLambertMaterial color={SCENE_PALETTE.clearing} />
      </mesh>
      <mesh geometry={geometry} material={material} renderOrder={-2} raycast={() => null} />
      <CottonTufts tufts={lipTufts} />
      <PawPrints />
    </group>
  );
}
