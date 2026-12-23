import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createCottonTexture } from '../utils/cottonTexture';
import { createPawPrintTexture } from '../utils/pawPrintTexture';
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
  const lumps = Math.sin(x * 4.3 + z * 1.7) * Math.sin(z * 4.9 - x * 2.1) * 0.012;
  return lip + (drifts + lumps) * smoothstep(fromEdge, 0.05, 0.8);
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
    uv.setXY(i, x * 0.45, z * 0.45);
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
    map: createCottonTexture(),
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

function createLipTufts(): CottonTuft[] {
  const rand = createRandom(88);
  const count = 170;
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + rand() * 0.9) / count) * Math.PI * 2;
    const size = 0.14 + rand() * 0.12;
    const radius = clearingEdge(angle) + 0.02 + rand() * 0.09;
    return {
      position: new THREE.Vector3(Math.cos(angle) * radius, size * 0.2, Math.sin(angle) * radius),
      size,
      warmth: 0.25,
    };
  });
}

const PAW_SIZE = 0.21;
const PAW_STEP = 0.27;
/** How far the left and right paws land from the middle of the track */
const PAW_SPREAD = 0.075;

// Wanders in from the front left and stops at the clearing
const CAT_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2.4, 0, 9.5),
  new THREE.Vector3(-0.95, 0, 6.4),
  new THREE.Vector3(-0.85, 0, 3.8),
  new THREE.Vector3(-0.35, 0, 1.62),
]);

function createPawPrints(): THREE.Matrix4[] {
  const count = Math.floor(CAT_PATH.getLength() / PAW_STEP);
  const print = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  return Array.from({ length: count }, (_, i) => {
    const point = CAT_PATH.getPointAt(i / count);
    const heading = CAT_PATH.getTangentAt(i / count);
    const side = new THREE.Vector3().crossVectors(up, heading);
    point.addScaledVector(side, i % 2 === 0 ? PAW_SPREAD : -PAW_SPREAD);
    print.position.set(point.x, snowHeight(point.x, point.z) + 0.006, point.z);
    print.rotation.set(0, Math.atan2(heading.x, heading.z), 0);
    print.updateMatrix();
    return print.matrix.clone();
  });
}

/** One track of cat paw prints pressed into the snow, heading for the presents. */
function PawPrints() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const texture = useMemo(() => createPawPrintTexture(), []);
  const prints = useMemo(() => createPawPrints(), []);
  const geometry = useMemo(
    // Toes point along +z, the way each print is turned to head
    () => new THREE.PlaneGeometry(PAW_SIZE, PAW_SIZE).rotateX(-Math.PI / 2).rotateY(Math.PI),
    []
  );

  useEffect(() => {
    return () => {
      texture.dispose();
      geometry.dispose();
    };
  }, [texture, geometry]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    prints.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [prints]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, prints.length]}
      renderOrder={-1}
      raycast={() => null}
    >
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
      />
    </instancedMesh>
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
      material.map?.dispose();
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
