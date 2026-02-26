'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import { useRef } from 'react';
import type { Mesh } from 'three';

function Orb({ color, position }: { color: string; position: [number, number, number] }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime) * 0.15;
    ref.current.rotation.y += 0.003;
  });

  return (
    <Sphere ref={ref} args={[0.85, 32, 32]} position={position}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.3} />
    </Sphere>
  );
}

export function DepthBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden opacity-70 md:block">
      <Canvas camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={0.7} />
        <pointLight position={[3, 3, 3]} intensity={1.5} />
        <Orb color="#00f5d4" position={[-1.8, 0.4, -0.8]} />
        <Orb color="#7c3aed" position={[1.6, -0.5, -1.2]} />
      </Canvas>
    </div>
  );
}
