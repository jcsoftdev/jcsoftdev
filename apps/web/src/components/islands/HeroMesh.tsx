import { useEffect, useRef, useState } from 'react';
import { mountPlanet, type PlanetStage } from './hero-planet/planet-scene';
import type { StoryMoment } from './hero-planet/story/story';
import PlanetStory from './PlanetStory';

export default function HeroMesh() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PlanetStage | null>(null);
  const [moment, setMoment] = useState<StoryMoment | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const stage = mountPlanet(containerRef.current, setMoment);
    stageRef.current = stage;
    return () => stage.dispose();
  }, []);

  const togglePause = () => {
    stageRef.current?.setPaused(!isPaused);
    setIsPaused(!isPaused);
  };

  return (
    <>
      <div ref={containerRef} aria-hidden="true" className="hero-planet" />
      {moment && (
        <PlanetStory
          moment={moment}
          isPaused={isPaused}
          onSignal={() => stageRef.current?.sendSignal()}
          onTogglePause={togglePause}
        />
      )}
    </>
  );
}
