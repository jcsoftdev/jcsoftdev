import { lazy, Suspense, useEffect, useState } from 'react';
import { readWebglSignals, shouldMountWebgl } from '../lib/webgl-gate';
import { whenPageIdle } from '../lib/when-page-idle';

const HeroMesh = lazy(() => import('./islands/HeroMesh'));

export default function HeroIsland() {
  const [canMountPlanet, setCanMountPlanet] = useState(false);

  useEffect(() => {
    if (!shouldMountWebgl(readWebglSignals())) return;
    return whenPageIdle(() => setCanMountPlanet(true));
  }, []);

  if (!canMountPlanet) return null;

  return (
    <Suspense fallback={null}>
      <div className="hero-planet" aria-hidden="true">
        <HeroMesh />
      </div>
    </Suspense>
  );
}
