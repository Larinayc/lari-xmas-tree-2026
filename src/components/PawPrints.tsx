import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '../theme/scenePalette';
import { createPawPrintTexture, PAW_PRINT_SIZE, PAW_PRINT_VARIANTS } from '../utils/pawPrintTexture';
import { createRandom } from '../utils/random';
import { shadeSnow, snowHeight } from '../utils/snowField';

/** Width of the patch of snow each print disturbs. The paw itself is about 60% of it. */
const PATCH_SIZE = 0.15;
const PAW_STEP = 0.11;
/** How far the left and right paws land from the middle of the track */
const PAW_SPREAD = 0.03;
const PRINT_DEPTH = 0.039;

// Crosses the snow from the left of the screen, then turns in to the clearing.
// Tall screens show more ground in front of the tree, so the cat swings out wider.
const createCatPath = (isTall: boolean) =>
  new THREE.CatmullRomCurve3(
    (isTall
      ? [[-9, 3.4], [-4.5, 4.6], [-2, 4.7], [-0.75, 3.7], [-0.25, 1.75]]
      : [[-9, 1.6], [-5, 2.6], [-2.6, 2.55], [-1.1, 2.5], [-0.35, 1.75]]
    ).map(([x, z]) => new THREE.Vector3(x, 0, z))
  );

// Mostly readable paws, broken up by half prints and blobs
const PRINT_ORDER = [0, 1, 6, 3, 0, 2, 1, 7, 0, 6, 5, 1, 0, 4, 6, 3, 1];

function createTrackGeometry(isTall: boolean): THREE.BufferGeometry {
  const rand = createRandom(41);
  const path = createCatPath(isTall);
  const count = Math.floor(path.getLength() / PAW_STEP);
  const positions: number[] = [];
  const uvs: number[] = [];
  const headings: number[] = [];
  const depths: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < count; i++) {
    const along = THREE.MathUtils.clamp((i + 0.5 + (rand() - 0.5) * 0.7) / count, 0, 1);
    const spot = path.getPointAt(along);
    const ahead = path.getTangentAt(along);
    const heading = Math.atan2(ahead.x, ahead.z) + (rand() - 0.5) * 0.7;
    const spread = (i % 2 === 0 ? 1 : -1) * PAW_SPREAD * (1 + (rand() - 0.5) * 0.9);
    spot.x += ahead.z * spread;
    spot.z -= ahead.x * spread;
    const half = (PATCH_SIZE / 2) * (0.85 + rand() * 0.3);
    const depth = PRINT_DEPTH * (0.75 + rand() * 0.45);
    const variant = PRINT_ORDER[i % PRINT_ORDER.length];
    const y = snowHeight(spot.x, spot.z);

    // Toes (the top of the picture) point the way the cat is heading
    for (const [side, front] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const x = spot.x + (Math.sin(heading) * front - Math.cos(heading) * side) * half;
      const z = spot.z + (Math.cos(heading) * front + Math.sin(heading) * side) * half;
      positions.push(x, y + 0.006, z);
      uvs.push(variant + (side + 1) / 2, (front + 1) / 2);
      headings.push(Math.sin(heading), Math.cos(heading));
      depths.push(depth, half * 2);
      colors.push(...shadeSnow(x, z).toArray());
    }
    const first = i * 4;
    indices.push(first, first + 2, first + 1, first + 2, first + 3, first + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('aHeading', new THREE.Float32BufferAttribute(headings, 2));
  geometry.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 2));
  geometry.setAttribute('aSnow', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aHeading;
  attribute vec2 aDepth;
  attribute vec3 aSnow;
  varying vec2 vUv;
  varying vec2 vHeading;
  varying vec2 vDepth;
  varying vec3 vSnow;
  varying vec3 vToCamera;
  varying float vViewDepth;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    vUv = uv;
    vHeading = aHeading;
    vDepth = aDepth;
    vSnow = aSnow;
    vToCamera = cameraPosition - world.xyz;
    vViewDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPress;
  uniform vec3 uShade;
  uniform float uTreeDistance;
  varying vec2 vUv;
  varying vec2 vHeading;
  varying vec2 vDepth;
  varying vec3 vSnow;
  varying vec3 vToCamera;
  varying float vViewDepth;

  float level;

  /** From -1 (pressed right down) to a little above 0 (snow pushed up around the print) */
  float heightAt(vec2 uv, float variant) {
    vec2 inside = clamp(uv, 0.02, 0.98);
    vec2 press = textureLod(uPress, vec2((inside.x + variant) / VARIANTS, inside.y), level).rg;
    float hollow = smoothstep(0.12, 0.75, press.r);
    return 0.5 * smoothstep(0.05, 0.6, press.g) * (1.0 - smoothstep(0.0, 0.35, press.r)) - hollow;
  }

  /** Turns a direction across the ground into the print's own left-right and front-back */
  vec2 toPrint(vec2 ground) {
    return vec2(-ground.x * vHeading.y + ground.y * vHeading.x, dot(ground, vHeading));
  }

  void main() {
    float variant = min(floor(vUv.x), VARIANTS - 1.0);
    vec2 uv = vec2(vUv.x - variant, vUv.y);

    // Use a smaller copy of the picture for far-off prints, so they don't flicker as the tree turns
    vec2 across = fwidth(vUv) * PRESS_SIZE;
    level = clamp(log2(max(mix(across.x, across.y, 0.5), 1.0)) - 0.5, 0.0, 3.0);

    // Follow the line of sight down into the snow until it meets the hollow's wall
    vec3 toCamera = normalize(vToCamera);
    // (held back at low angles, where the near edge would hide the whole print)
    vec2 slide = -toPrint(toCamera.xz) / max(toCamera.y, 0.42) * vDepth.x / vDepth.y;
    float above = 0.0;
    float below = 1.0;
    for (int i = 1; i <= 10; i++) {
      below = float(i) / 10.0;
      if (below >= -heightAt(uv + slide * below, variant)) break;
      above = below;
    }
    // Home in on the wall between the last two steps, so no ridges show
    for (int i = 0; i < 6; i++) {
      float middle = 0.5 * (above + below);
      if (middle >= -heightAt(uv + slide * middle, variant)) below = middle;
      else above = middle;
    }
    vec2 hit = uv + slide * below;

    float height = heightAt(hit, variant);
    float gap = 0.03;
    vec2 slope = vec2(
      heightAt(hit + vec2(gap, 0.0), variant) - heightAt(hit - vec2(gap, 0.0), variant),
      heightAt(hit + vec2(0.0, gap), variant) - heightAt(hit - vec2(0.0, gap), variant)
    ) / (2.0 * gap) * vDepth.x / vDepth.y;

    // Light comes from the tree's side, so the far wall is in shadow and the print reads as sunken
    float light = dot(normalize(vec3(-slope, 1.0)), normalize(vec3(toPrint(vec2(0.3, -0.65)), 0.7))) - 0.7;
    float hollow = clamp(-height, 0.0, 1.0);
    float shadow = clamp(smoothstep(0.0, 0.7, hollow) * 0.52 - light * 0.6, 0.0, 1.0);
    vec3 color = mix(vSnow, vSnow * uShade, shadow) * (1.0 + max(light, 0.0) * 0.4);

    vec2 rim = smoothstep(vec2(0.0), vec2(0.12), uv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - uv);
    float disturbed = clamp(abs(height) * 5.0 + length(slope) * 2.0, 0.0, 1.0);
    float distance = 1.0 - smoothstep(1.5, 7.0, vViewDepth - uTreeDistance);
    gl_FragColor = vec4(color, disturbed * rim.x * rim.y * distance);
    #include <colorspace_fragment>
  }
`;

/**
 * One track of cat paw prints leading to the presents. Each print is a real
 * hollow: its walls shift with the viewing angle and are lit like the snow.
 */
export function PawPrints({ treeDistance }: { treeDistance: { value: number } }) {
  const isTall = useThree(({ size }) => size.width < size.height * 0.9);
  const geometry = useMemo(() => createTrackGeometry(isTall), [isTall]);
  const { material, texture } = useMemo(() => {
    const texture = createPawPrintTexture();
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      defines: { VARIANTS: PAW_PRINT_VARIANTS.toFixed(1), PRESS_SIZE: PAW_PRINT_SIZE.toFixed(1) },
      uniforms: {
        uPress: { value: texture },
        uShade: { value: new THREE.Color(SCENE_PALETTE.pawShade) },
        uTreeDistance: treeDistance,
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    return { material, texture };
  }, [treeDistance]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    return () => {
      material.dispose();
      texture.dispose();
    };
  }, [material, texture]);

  return <mesh geometry={geometry} material={material} renderOrder={-1} raycast={() => null} />;
}
