import { useEffect, useMemo, type Ref } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelsPerUnit;
  uniform float uTwinkle;
  uniform float uLift;
  uniform float uFloor;
  varying float vBrightness;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    // Lift towards the viewer so a glow is not sliced in half by the paper it rests on
    viewPosition.xyz *= 1.0 - uLift / max(length(viewPosition.xyz), 0.001);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize * uPixelsPerUnit / -viewPosition.z;
    vBrightness = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * 1.3 + aPhase));
    vBrightness *= smoothstep(uFloor + 0.1, uFloor + 0.5, position.y);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uCore;
  varying float vBrightness;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float halo = pow(1.0 - d, 2.6);
    float core = uCore * (1.0 - smoothstep(0.14, 0.32, d));
    gl_FragColor = vec4(uColor, min(halo + core, 1.0) * uOpacity * vBrightness);
    #include <colorspace_fragment>
  }
`;

interface GlowPointsProps {
  ref?: Ref<THREE.Points>;
  /** x, y, z per point. May be mutated through the ref to move points. */
  positions: Float32Array;
  /** Width of each point's glow, in scene units */
  sizes: Float32Array;
  phases: Float32Array;
  color: string;
  opacity: number;
  /** How far each point dims as it twinkles, from 0 to 1 */
  twinkle?: number;
  /** Strength of the solid dot in the middle, from 0 (all haze) to 1 */
  core?: number;
  lift?: number;
  /** Height where points melt away, so they never get cut in half by the ground */
  floor?: number;
}

/**
 * Soft glowing dots drawn in a single call. The glow is painted per dot instead
 * of blurring the whole screen, which keeps it smooth on phones.
 */
export function GlowPoints({
  ref,
  positions,
  sizes,
  phases,
  color,
  opacity,
  twinkle = 0,
  core = 0,
  lift = 0,
  floor = -1000,
}: GlowPointsProps) {
  const gl = useThree((state) => state.gl);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPixelsPerUnit: { value: 1 },
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uTwinkle: { value: twinkle },
          uCore: { value: core },
          uLift: { value: lift },
          uFloor: { value: floor },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color, opacity, twinkle, core, lift, floor]
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock, camera }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
    material.uniforms.uPixelsPerUnit.value =
      (gl.domElement.height / 2) * camera.projectionMatrix.elements[5];
  });

  return (
    // Without raycast off, every dot would catch clicks up to a whole scene unit away
    <points ref={ref} material={material} frustumCulled={false} raycast={() => null}>
      <bufferGeometry key={positions.length}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
    </points>
  );
}
