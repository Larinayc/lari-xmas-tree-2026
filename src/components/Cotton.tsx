import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { COTTON_TUFT_VARIANTS, createCottonTexture, createCottonTuftTexture } from '../utils/cottonTexture';

/** Sheet of cotton. It lets light through, so a cool glow keeps its shaded side soft. */
export function createCottonMaterial(): THREE.MeshLambertMaterial {
  const texture = createCottonTexture();
  return new THREE.MeshLambertMaterial({
    color: SCENE_PALETTE.cotton,
    map: texture,
    emissive: SCENE_PALETTE.cottonShade,
    emissiveMap: texture,
    emissiveIntensity: 0.4,
  });
}

export interface CottonTuft {
  position: THREE.Vector3;
  /** Width of the tuft, in scene units */
  size: number;
  /** How much nearby fairy lights warm it, from 0 to 1 */
  warmth: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aWarmth;
  attribute float aVariant;
  uniform float uPixelsPerUnit;
  varying float vWarmth;
  varying float vVariant;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    // Sit on top of the paper instead of being sliced by it
    viewPosition.xyz *= 1.0 - aSize * 0.55 / max(length(viewPosition.xyz), 0.001);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize * uPixelsPerUnit / -viewPosition.z;
    vWarmth = aWarmth;
    vVariant = aVariant;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uVariants;
  uniform vec3 uWarm;
  varying float vWarmth;
  varying float vVariant;

  void main() {
    vec2 uv = vec2((gl_PointCoord.x * 0.98 + 0.01 + vVariant) / uVariants, 1.0 - gl_PointCoord.y);
    vec4 cotton = texture2D(uMap, uv);
    if (cotton.a < 0.02) discard;
    gl_FragColor = vec4(cotton.rgb * mix(vec3(0.94), uWarm, vWarmth), cotton.a);
    #include <colorspace_fragment>
  }
`;

/**
 * Fluffy tufts of cotton wool, drawn in a single call. Each one is a soft picture
 * that always faces the viewer, which looks fluffier than a solid lump would.
 */
export function CottonTufts({ tufts }: { tufts: CottonTuft[] }) {
  const gl = useThree((state) => state.gl);

  const { material, texture } = useMemo(() => {
    const texture = createCottonTuftTexture();
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: texture },
        uVariants: { value: COTTON_TUFT_VARIANTS },
        uWarm: { value: new THREE.Color(SCENE_PALETTE.cottonWarm) },
        uPixelsPerUnit: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
    });
    return { material, texture };
  }, []);

  useEffect(() => {
    return () => {
      material.dispose();
      texture.dispose();
    };
  }, [material, texture]);

  const attributes = useMemo(
    () => ({
      positions: new Float32Array(tufts.flatMap(({ position }) => position.toArray())),
      sizes: Float32Array.from(tufts, ({ size }) => size),
      warmth: Float32Array.from(tufts, (tuft) => tuft.warmth),
      variants: Float32Array.from(tufts, (_, i) => (i * 7) % COTTON_TUFT_VARIANTS),
    }),
    [tufts]
  );

  useFrame(({ camera }) => {
    material.uniforms.uPixelsPerUnit.value =
      (gl.domElement.height / 2) * camera.projectionMatrix.elements[5];
  });

  return (
    <points material={material} frustumCulled={false} renderOrder={-1} raycast={() => null}>
      <bufferGeometry key={tufts.length}>
        <bufferAttribute attach="attributes-position" args={[attributes.positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[attributes.sizes, 1]} />
        <bufferAttribute attach="attributes-aWarmth" args={[attributes.warmth, 1]} />
        <bufferAttribute attach="attributes-aVariant" args={[attributes.variants, 1]} />
      </bufferGeometry>
    </points>
  );
}
