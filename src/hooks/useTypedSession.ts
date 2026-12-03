import { useEffect, useRef, useState } from 'react';
import { advance, finished, isDone, START, type Measure, type Pos } from '../lib/typedSession';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

type Options = {
  cmds: readonly string[];
  /** Play the session; when false (or under reduced motion) it starts finished. */
  animate: boolean;
  /** Hold at the first prompt until true. */
  ready: boolean;
  measure: Measure;
  onDone?: () => void;
};

/** Drives a typed session over time. Returns the current position. */
export function useTypedSession({ cmds, animate, ready, measure, onDone }: Options) {
  const animated = useRef(animate && !prefersReducedMotion());
  const [pos, setPos] = useState<Pos>(() => (animated.current ? START : finished(cmds.length)));
  const done = isDone(pos, cmds.length);

  // Latest measure without restarting the timer when it changes identity.
  const measureRef = useRef(measure);
  measureRef.current = measure;

  useEffect(() => {
    if (!ready) return;
    const r = advance(pos, cmds, i => measureRef.current(i));
    if (!r) return;
    const id = window.setTimeout(() => setPos(r.next), r.delay);
    return () => window.clearTimeout(id);
    // measure is read through a ref; pos and cmds drive the timeline.
  }, [pos, cmds, ready]);

  const reported = useRef(false);
  useEffect(() => {
    if (done && animated.current && !reported.current) {
      reported.current = true;
      onDone?.();
    }
  }, [done, onDone]);

  return { pos, done, animated: animated.current };
}
