import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLaceBowGeometry } from '../utils/craftGeometry';
import type { GiftedStuffie, StuffieDesign } from '../utils/giftedStuffies';
import { prefersReducedMotion } from '../utils/motion';
import { LaceMaterial } from './LaceBows';
import { PlushToy } from './PlushToy';

const STUFFIE_SCALE = 1.2;

// Seconds: the view turns to the spot first, then the stuffie drops in
const LANDING_DELAY = 0.9;
const FALL_TIME = 0.55;
const SETTLE_TIME = 0.9;
// Starts just under the lowest branches
const FALL_HEIGHT = 0.5;

/** A gifted stuffie standing on the origin, with a lace bow at its neck. */
export function StuffieWithBow({ design }: { design: StuffieDesign }) {
  const bow = useMemo(() => createLaceBowGeometry(0.1), []);
  const toy = useMemo(() => ({ ...design, scale: 1 }), [design]);
  return (
    <>
      <PlushToy toy={toy} position={[0, 0, 0]} rotationY={0} />
      <mesh geometry={bow} position={[0, 0.137, 0.078]} rotation={[-0.15, 0, 0]} raycast={() => null}>
        <LaceMaterial />
      </mesh>
    </>
  );
}

interface StuffieProps {
  stuffie: GiftedStuffie;
  /** Drops in from above instead of already sitting there */
  isLanding: boolean;
}

function Stuffie({ stuffie, isLanding }: StuffieProps) {
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const { position, angle } = stuffie.place;

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || !isLanding || prefersReducedMotion()) return;
    // Capped, so a slow frame while the scene updates doesn't skip the fall
    elapsedRef.current += Math.min(delta, 0.1);
    const time = elapsedRef.current - LANDING_DELAY;
    const fall = THREE.MathUtils.clamp(time / FALL_TIME, 0, 1);
    const settle = THREE.MathUtils.clamp((time - FALL_TIME) / SETTLE_TIME, 0, 1);

    // A soft squash that wobbles out, like something stuffed landing on its bottom
    const squash = fall === 1 ? Math.sin(settle * Math.PI * 4) * 0.2 * (1 - settle) ** 2 : 0;
    group.visible = time > 0;
    group.position.y = FALL_HEIGHT * (1 - fall * fall);
    const grown = THREE.MathUtils.smoothstep(fall, 0, 0.5);
    group.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6).multiplyScalar(Math.max(grown, 0.001));
  });

  return (
    <group position={position} rotation={[0, Math.PI / 2 - angle, 0]} scale={STUFFIE_SCALE}>
      <group ref={groupRef}>
        <StuffieWithBow design={stuffie.design} />
      </group>
    </group>
  );
}

interface GiftedStuffiesProps {
  stuffies: GiftedStuffie[];
  /** Charm whose stuffie is being put under the tree right now */
  landingCharmId?: string | null;
}

/** The stuffies this visitor was given for their charms, sitting among the gifts. */
export function GiftedStuffies({ stuffies, landingCharmId }: GiftedStuffiesProps) {
  return stuffies.map((stuffie) => (
    <Stuffie
      key={stuffie.charmId}
      stuffie={stuffie}
      isLanding={stuffie.charmId === landingCharmId}
    />
  ));
}
