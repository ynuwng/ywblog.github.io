import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Terminal, type TerminalStep } from './Terminal';
import { sessionDuration } from '../lib/typedSession';
import { useRouter } from '../hooks/useRouter';

// WebGL is not available in jsdom; the background is irrelevant here.
vi.mock('./AuroraBackground', () => ({ AuroraBackground: () => null }));

const steps: TerminalStep[] = [
  { cmd: 'whoami', out: <p className="out-1">Yuan Wang</p> },
  { cmd: 'ls', dir: '~/writing', out: <p className="out-2">a.md</p> },
];

let container: HTMLDivElement;
let root: Root;
const reducedMotion = (on: boolean) => {
  window.matchMedia = ((q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};
const render = (el: ReactElement) => act(() => root.render(el));
// Advance in small slices: each timer's state update must render (and schedule
// the next timer) before time moves on.
const tick = (ms: number) => { for (let t = 0; t < ms; t += 10) act(() => { vi.advanceTimersByTime(10); }); };
const pending = (sel: string) => container.querySelector(sel)!.closest('.is-pending') !== null;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe('Terminal', () => {
  it('shows the whole session at once under prefers-reduced-motion', () => {
    reducedMotion(true);
    render(<Terminal title="t" heading="About" steps={steps} />);
    expect(pending('.out-1')).toBe(false);
    expect(pending('.out-2')).toBe(false);
    expect(container.querySelector('.term-last.is-pending')).toBeNull();
    expect(container.querySelector('.term-body.is-printing')).toBeNull();
  });

  it('marks the page as a terminal view while mounted', () => {
    reducedMotion(true);
    render(<Terminal title="t" heading="About" steps={steps} />);
    expect(document.documentElement.classList.contains('term-view')).toBe(true);
    act(() => root.unmount());
    root = createRoot(container);
    expect(document.documentElement.classList.contains('term-view')).toBe(false);
  });

  it('shows the finished session when reached with back/forward, and replays after a click', () => {
    reducedMotion(false);
    let nav!: ReturnType<typeof useRouter>;
    const Probe = () => { nav = useRouter(); return null; };
    const probe = createRoot(document.createElement('div'));
    act(() => probe.render(<Probe />));

    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    render(<Terminal title="t" heading="About" steps={steps} />);
    expect(pending('.out-2')).toBe(false);
    expect(container.querySelector('.term-body.is-printing')).toBeNull();

    act(() => root.unmount());
    root = createRoot(container);
    act(() => nav.navigate('about'));
    render(<Terminal title="t" heading="About" steps={steps} />);
    expect(pending('.out-2')).toBe(true);
    expect(container.querySelector('.term-body.is-printing')).not.toBeNull();

    act(() => probe.unmount());
    window.history.replaceState(null, '', '/');
  });

  it('types the session over time, then reports done once', () => {
    reducedMotion(false);
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Terminal title="t" heading="About" steps={steps} onDone={onDone} />);
    expect(pending('.out-1')).toBe(true);
    expect(container.querySelector('.term-body.is-printing')).not.toBeNull();

    tick(500 + 38 * 2 + 5);   // first key at 500ms, then one every 38ms: 3 typed
    expect(container.querySelector('.term-cmd')?.textContent).toBe('whoami');   // laid out in full,
    expect(container.querySelector('.term-cmd .is-pending')?.textContent).toBe('ami'); // three typed so far

    // jsdom has no layout, so every output measures as one line.
    tick(sessionDuration(['whoami', 'ls'], [1, 1]));
    expect(pending('.out-2')).toBe(false);
    expect(container.querySelector('.term-body.is-printing')).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('holds at the first prompt until ready', () => {
    reducedMotion(false);
    vi.useFakeTimers();
    render(<Terminal title="t" heading="Writing" steps={steps} ready={false} />);
    tick(5000);
    expect(container.querySelector('.term-cmd .is-pending')?.textContent).toBe('whoami');
    render(<Terminal title="t" heading="Writing" steps={steps} ready />);
    tick(sessionDuration(['whoami', 'ls'], [1, 1]));
    expect(pending('.out-2')).toBe(false);
  });
});
