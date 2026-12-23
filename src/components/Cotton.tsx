import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createCottonTuftTexture } from '../utils/cottonTexture';

export interface CottonTuft {
  position: THREE.Vector3;
  /** Width of the tuft, in scene units */
  size: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  uniform float uPixelsPerUnit;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    // Sit on top of the paper instead of being sliced by it
    viewPosition.xyz *= 1.0 - aSize * 0.12 / max(length(viewPosition.xyz), 0.001);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize * uPixelsPerUnit / -viewPosition.z;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;

  void main() {
    vec4 cotton = texture2D(uMap, vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y));
    gl_FragColor = cotton;
    #include <colorspace_fragment>
  }
`;

/**
 * Soft dabs of cotton that melt into each other, drawn in a single call. Each one
 * always faces the viewer, so a row of them reads as one fluffy roll.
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
      </bufferGeometry>
    </points>
  );
}
