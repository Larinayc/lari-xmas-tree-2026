import { Canvas } from '@react-three/fiber';
import { PaperTree } from './PaperTree';

export function TreeScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.55, 5.1], fov: 38 }}
      gl={{ alpha: true, antialias: true }}
      className="h-full w-full"
    >
      {/* Soft natural craft lighting */}
      <hemisphereLight args={['#fff9eb', '#d2b48c', 0.85]} />
      <directionalLight
        position={[3.5, 5.5, 4]}
        intensity={1.25}
        color="#fff4dc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={15}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#f5d5a7" />

      {/* Ground shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.055, 0]} receiveShadow>
        <circleGeometry args={[2.6, 36]} />
        <shadowMaterial transparent opacity={0.14} />
      </mesh>

      <PaperTree />
    </Canvas>
  );
}
