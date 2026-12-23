import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WebglGateSignals } from '../lib/webgl-gate.js';
import HeroIsland from './HeroIsland.js';

const signals = vi.hoisted(() => ({ current: {} as WebglGateSignals }));

vi.mock('./islands/HeroMesh', () => ({ default: () => <canvas data-testid="planet" /> }));

vi.mock('../lib/webgl-gate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/webgl-gate.js')>()),
  readWebglSignals: () => signals.current,
}));

function setReadyState(state: DocumentReadyState) {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => state });
}

describe('HeroIsland', () => {
  beforeEach(() => {
    signals.current = {};
    setReadyState('complete');
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'readyState');
  });

  it('mounts the planet on a capable device', async () => {
    render(<HeroIsland />);
    expect(await screen.findByTestId('planet')).toBeInTheDocument();
  });

  it('waits for the page to load before mounting the planet', async () => {
    setReadyState('interactive');
    render(<HeroIsland />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByTestId('planet')).toBeNull();

    window.dispatchEvent(new Event('load'));
    await waitFor(() => expect(screen.getByTestId('planet')).toBeInTheDocument());
  });

  it('never mounts the planet when the visitor saves data', async () => {
    signals.current = { saveData: true };
    render(<HeroIsland />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByTestId('planet')).toBeNull();
  });
});
