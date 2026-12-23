import { ACT_COUNT, actOf, type StoryMoment, tell } from './hero-planet/story/story';

interface PlanetStoryProps {
  moment: StoryMoment;
  isPaused: boolean;
  onSignal: () => void;
  onTogglePause: () => void;
}

const ACTS = Array.from({ length: ACT_COUNT }, (_, index) => index + 1);

export default function PlanetStory({
  moment,
  isPaused,
  onSignal,
  onTogglePause,
}: PlanetStoryProps) {
  const reached = actOf(moment.chapter);
  const isAnswering = moment.chapter === 'answer';
  return (
    <div className="shell planet-story">
      <fieldset aria-label="Story of the planet" className="planet-story__panel">
        <div className="planet-story__acts" aria-hidden="true">
          {ACTS.map((act) => (
            <span key={act} data-reached={act <= reached} />
          ))}
        </div>
        <p key={moment.chapter} className="planet-story__line">
          {tell(moment)}
        </p>
        <div className="planet-story__controls">
          <button
            type="button"
            data-inviting={moment.chapter === 'contact'}
            disabled={isPaused || isAnswering}
            onClick={onSignal}
          >
            Send a signal
          </button>
          <button type="button" onClick={onTogglePause}>
            {isPaused ? 'Play' : 'Pause'}
          </button>
        </div>
      </fieldset>
    </div>
  );
}
