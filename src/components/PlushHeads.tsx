import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createPlushHead, type PlushColors, type PlushHeadKind } from '../utils/plushGeometry';
import {
  HEAD_PLACES,
  TRIMMING_WIDTH,
  type SurfaceProbe,
  type TrimmingPlace,
} from '../utils/treeTrimmings';
import { PlushBodyMaterial, PlushPileMaterial } from './PlushMaterials';

const HEADS: { kind: PlushHeadKind; colors: PlushColors }[] = [
  { kind: 'bunny', colors: { fur: '#fff6ea', soft: '#fff0e2' } },
  { kind: 'bear', colors: { fur: '#c98d52', soft: '#f8e3c6' } },
  { kind: 'lamb', colors: { fur: '#fff6ea', soft: '#eccbb0' } },
  { kind: 'panda', colors: { fur: '#fffaf2', soft: '#fff3e8' } },
  { kind: 'kitten', colors: { fur: '#e6b3ab', soft: '#fff0e2' } },
];

/** Width the heads are modelled at */
const MODEL_WIDTH = 0.2;
const HEAD_SCALE = TRIMMING_WIDTH / MODEL_WIDTH;

interface HeadGroupProps {
  kind: PlushHeadKind;
  colors: PlushColors;
  places: TrimmingPlace[];
  getSurfaceRadius: SurfaceProbe;
}

/** Every head of one animal, drawn together. */
function HeadGroup({ kind, colors, places, getSurfaceRadius }: HeadGroupProps) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const pileRef = useRef<THREE.InstancedMesh>(null);
  const { body, pile } = useMemo(() => createPlushHead(kind, colors), [kind, colors]);

  useLayoutEffect(() => {
    const head = new THREE.Object3D();
    head.rotation.order = 'YXZ';
    head.scale.setScalar(HEAD_SCALE);
    for (const mesh of [bodyRef.current, pileRef.current]) {
      if (!mesh) continue;
      places.forEach(({ y, angle }, i) => {
        const radius = getSurfaceRadius(y, angle) + 0.03;
        head.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        head.rotation.set(-0.15, Math.PI / 2 - angle, Math.sin(i * 1.9 + angle) * 0.2);
        head.updateMatrix();
        mesh.setMatrixAt(i, head.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [places, getSurfaceRadius]);

  return (
    <>
      <instancedMesh ref={bodyRef} args={[body, undefined, places.length]} castShadow>
        <PlushBodyMaterial />
      </instancedMesh>
      <instancedMesh ref={pileRef} args={[pile, undefined, places.length]}>
        <PlushPileMaterial />
      </instancedMesh>
    </>
  );
}

/** Tiny fluffy animal heads tucked between the charm spots. */
export function PlushHeads({ getSurfaceRadius }: { getSurfaceRadius: SurfaceProbe }) {
  const placesByHead = useMemo(
    () => HEADS.map((_, h) => HEAD_PLACES.filter((_, i) => i % HEADS.length === h)),
    []
  );

  return HEADS.map(({ kind, colors }, h) => (
    <HeadGroup
      key={kind}
      kind={kind}
      colors={colors}
      places={placesByHead[h]}
      getSurfaceRadius={getSurfaceRadius}
    />
  ));
}
