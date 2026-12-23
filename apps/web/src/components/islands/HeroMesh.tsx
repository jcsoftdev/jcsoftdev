import { useEffect, useRef } from 'react';
import { mountPlanet } from './hero-planet/planet-scene';

export default function HeroMesh() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) return mountPlanet(containerRef.current);
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
