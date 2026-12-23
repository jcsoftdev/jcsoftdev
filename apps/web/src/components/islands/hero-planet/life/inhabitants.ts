import type { Chip } from '../board/types';
import {
  advance,
  type Civilization,
  callOut,
  foundCivilization,
  lightBeacon,
} from './civilization';
import { formRings } from './formation';
import { planRoute } from './route';
import type { Vec3 } from './sphere';
import { nearestOpenGround, surveyTerrain } from './terrain';
import { CALLED_REACH, type Call, hears } from './walkers';

const LONGEST_STEP_SECONDS = 0.1;
const CALL_SECONDS = 11;
const DETOUR_ALLOWANCE = 0.35;

interface InhabitantsOptions {
  faces: readonly (readonly Chip[])[];
  beacons: readonly Vec3[];
  settledFor: number;
}

export interface Inhabitants {
  readonly civilization: Civilization;
  readonly isAnswering: boolean;
  callTo(position: Vec3): number;
  liveUntil(seconds: number, visitorAt: Vec3 | null): void;
}

export function createInhabitants({ faces, beacons, settledFor }: InhabitantsOptions): Inhabitants {
  const civilization = foundCivilization(surveyTerrain(faces), { beacons, settledFor });
  let call: (Call & { endsAt: number }) | null = null;

  const finishCall = () => {
    if (!call || call.endsAt > civilization.seconds) return;
    call = null;
  };

  return {
    civilization,
    get isAnswering() {
      return call !== null;
    },
    callTo(position) {
      const { walkers, seconds, terrain } = civilization;
      const listeners = walkers.filter(
        (walker) => walker.bornAt < seconds && hears(walker, position)
      );
      if (listeners.length === 0) return 0;
      const gatherAt = nearestOpenGround(terrain, position);
      const route = planRoute(terrain, gatherAt, CALLED_REACH + DETOUR_ALLOWANCE);
      const formation = formRings(terrain, gatherAt, listeners);
      call = { gatherAt, route, formation, endsAt: seconds + CALL_SECONDS };
      lightBeacon(civilization, position);
      callOut(civilization, position);
      return listeners.length;
    },
    liveUntil(seconds, visitorAt) {
      while (civilization.seconds < seconds) {
        const step = Math.min(LONGEST_STEP_SECONDS, seconds - civilization.seconds);
        const position = call?.gatherAt ?? visitorAt;
        advance(civilization, step, position && { position, call });
        finishCall();
      }
    },
  };
}
