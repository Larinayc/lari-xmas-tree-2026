import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { CLEARING_RADIUS, clearingEdge, shadeSnow, snowHeight } from '../utils/snowField';
import { CottonTufts, type CottonTuft } from './Cotton';
import { PawPrints } from './PawPrints';

/** Reaches past the camera, so the snow has no visible near edge */
const FIELD_RADIUS = 24;

function createFieldGeometry(): THREE.BufferGeometry {
  const rings = 70;
  const segments = 128;
  const geometry = new THREE.PlaneGeometry(1, 1, segments, rings);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2;
    // Fine rings near the clearing, coarse ones far away
    const outward = (1 - uv.getY(i)) ** 2.6;
    const edge = clearingEdge(angle);
    const radius = edge + outward * (FIELD_RADIUS - edge);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    pos.setXYZ(i, x, snowHeight(x, z), z);
    shadeSnow(x, z).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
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
      <PawPrints treeDistance={treeDistance} />
    </group>
  );
}
