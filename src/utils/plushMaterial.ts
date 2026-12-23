import * as THREE from 'three';

/**
 * Matte plush: brighter where the surface turns away, the way light catches the
 * fuzz on felt or cotton. Colours come from the geometry.
 */
export function createPlushMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
        float fuzz = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.15 + 0.06, 0.25 + fuzz * 0.45);
        #include <opaque_fragment>
      `
    );
  };
  return material;
}
