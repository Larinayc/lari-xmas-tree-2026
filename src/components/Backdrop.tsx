import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

// Colours are mixed as plain sRGB, like a CSS gradient, so no colour conversion here
const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uGlow;
  uniform vec3 uMid;
  uniform vec3 uEdge;
  uniform float uAspect;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 fromTree = (vUv - vec2(0.5, 0.52)) * vec2(max(uAspect, 0.8), 1.0);
    float d = length(fromTree);
    vec3 color = mix(uGlow, uMid, smoothstep(0.0, 0.5, d));
    color = mix(color, uEdge, smoothstep(0.38, 1.0, d));

    // A touch of grain hides the steps between such close shades
    color += (hash(gl_FragCoord.xy) - 0.5) / 128.0;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const srgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

/** Soft evening sky with a pool of light behind the tree. Always fills the view. */
export function Backdrop() {
  const size = useThree((state) => state.size);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uGlow: { value: srgb(SCENE_PALETTE.backdrop.glow) },
          uMid: { value: srgb(SCENE_PALETTE.backdrop.mid) },
          uEdge: { value: srgb(SCENE_PALETTE.backdrop.edge) },
          uAspect: { value: 1 },
        },
        depthWrite: false,
      }),
    []
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    material.uniforms.uAspect.value = size.width / Math.max(size.height, 1);
  });

  return (
    // Drawn at the far plane after the solid tree, so hidden pixels cost nothing
    <mesh material={material} renderOrder={1} frustumCulled={false} raycast={() => null}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
