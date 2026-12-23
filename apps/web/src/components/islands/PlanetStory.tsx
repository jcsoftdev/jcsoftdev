import { isClosing, type StoryMoment, tell } from './hero-planet/story/story';

interface PlanetStoryProps {
  moment: StoryMoment;
  isPaused: boolean;
  onSignal: () => void;
  onTogglePause: () => void;
}

const PAUSE_ICON = 'M4 2h3v12H4zM9 2h3v12H9z';
const PLAY_ICON = 'M4 2l10 6-10 6z';

export default function PlanetStory({
  moment,
  isPaused,
  onSignal,
  onTogglePause,
}: PlanetStoryProps) {
  return (
    <div className="shell planet-story" data-closing={isClosing(moment.chapter)}>
      <p key={moment.chapter} className="planet-story__line">
        {tell(moment)}
      </p>
      <button type="button" className="planet-story__signal" disabled={isPaused} onClick={onSignal}>
        Send a signal
      </button>
      <button
        type="button"
        className="planet-story__pause"
        aria-label={isPaused ? 'Play the planet animation' : 'Pause the planet animation'}
        onClick={onTogglePause}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d={isPaused ? PLAY_ICON : PAUSE_ICON} />
        </svg>
      </button>
    </div>
  );
}
