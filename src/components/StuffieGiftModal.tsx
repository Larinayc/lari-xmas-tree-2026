import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { StuffieDesign } from '../utils/giftedStuffies';
import { prefersReducedMotion } from '../utils/motion';
import { StuffieWithBow } from './GiftedStuffies';
import { StitchedButton, WashiTape } from './Scrapbook';

interface StuffieGiftModalProps {
  /** The stuffie to give, or null while there is nothing to show */
  design: StuffieDesign | null;
  friendName: string;
  onClose: () => void;
}

function SwayingStuffie({ design }: { design: StuffieDesign }) {
  const groupRef = useRef<THREE.Group>(null);

  // Looks from side to side rather than spinning, so its face stays in view
  useFrame(({ clock }) => {
    if (!groupRef.current || prefersReducedMotion()) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.9) * 0.45;
    groupRef.current.rotation.z = Math.sin(t * 1.8) * 0.03;
  });

  return (
    <group ref={groupRef} position={[0, -0.145, 0]}>
      <StuffieWithBow design={design} />
    </group>
  );
}

/** Thanks a friend for their charm and shows the stuffie they get for it. */
export function StuffieGiftModal({ design, friendName, onClose }: StuffieGiftModalProps) {
  const isOpen = design !== null;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!design) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121a2e]/65 p-4 backdrop-blur-xs transition-opacity duration-500 starting:opacity-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stuffie-gift-title"
      aria-describedby="stuffie-gift-text"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-full w-full max-w-sm flex-col transition-transform duration-500 ease-out motion-safe:starting:translate-y-6 motion-safe:starting:scale-90 short:max-w-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <WashiTape className="-top-3 left-1/2 z-10 w-28 -translate-x-1/2 -rotate-2" />

        <div className="paper-grain flex min-h-0 flex-col items-center gap-5 overflow-x-hidden overflow-y-auto overscroll-contain rounded-sm bg-page px-6 pt-8 pb-7 text-center text-ink shadow-2xl short:flex-row short:gap-7 short:py-6">
          <figure className="photo-print w-full max-w-60 shrink-0 -rotate-1 p-3 pb-0 short:max-w-48">
            <div
              className="aspect-square w-full overflow-hidden"
              style={{ background: 'radial-gradient(circle at 50% 45%, #fff1dc 0%, #e9c9a4 100%)' }}
            >
              <Canvas
                flat
                dpr={[1, 2]}
                camera={{ position: [0, 0.06, 0.78], fov: 30 }}
                gl={{ alpha: true, antialias: true }}
                // Measure without the photo's tilt, as in CharmDetailModal
                resize={{ offsetSize: true }}
                className="h-full w-full"
              >
                <hemisphereLight args={['#fff9eb', '#d2b48c', 2]} />
                <directionalLight position={[2, 3, 3]} intensity={1.5} color="#fff4dc" />
                <SwayingStuffie design={design} />
              </Canvas>
            </div>
            <figcaption className="py-2.5 font-marker text-lg leading-tight">{design.name}</figcaption>
          </figure>

          <div className="flex min-w-0 flex-col items-center gap-4">
            <div className="w-full">
              <h2
                id="stuffie-gift-title"
                className="font-marker text-2xl leading-tight wrap-break-word sm:text-3xl"
              >
                Thank you, {friendName}!
              </h2>
              <p id="stuffie-gift-text" className="mt-2 leading-snug">
                Your charm is on my tree, and this little stuffie is a gift for you.
              </p>
            </div>
            <StitchedButton type="button" autoFocus onClick={onClose}>
              Put it under the tree
            </StitchedButton>
          </div>
        </div>
      </div>
    </div>
  );
}
