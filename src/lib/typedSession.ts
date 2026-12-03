// Timeline of a typed terminal session, as pure functions (no DOM, no timers)
// so it can be tested on its own. The hook useTypedSession drives it.

/**
 * Progress through a session: step index i, characters of its command typed
 * n, and output lines printed k (-1 = output not started). h and lines are the
 * output's height and line count, measured when it starts printing.
 * A finished session has i === steps.length.
 */
export type Pos = { i: number; n: number; k: number; h: number; lines: number };

export const START: Pos = { i: 0, n: 0, k: -1, h: 0, lines: 0 };

export const TIMING = {
  firstKey: 500,   // pause before the very first character
  type: 38,        // per character
  afterCmd: 260,   // "enter" → first output line
  outLine: 70,     // output prints one line at a time
  afterOut: 380,   // output → next prompt
} as const;

export const finished = (stepCount: number): Pos => ({ ...START, i: stepCount });
export const isDone = (pos: Pos, stepCount: number) => pos.i >= stepCount;

/** Height in px and line count of step i's output, read when it starts printing. */
export type Measure = (i: number) => { h: number; lines: number };

/**
 * The next position and how long to wait before moving to it, or null when the
 * session is finished. `measure` is only called when an output starts printing.
 */
export function advance(pos: Pos, cmds: readonly string[], measure: Measure): { next: Pos; delay: number } | null {
  if (isDone(pos, cmds.length)) return null;
  const cmd = cmds[pos.i];
  if (pos.n < cmd.length) {
    return { next: { ...pos, n: pos.n + 1 }, delay: pos.i === 0 && pos.n === 0 ? TIMING.firstKey : TIMING.type };
  }
  if (pos.k < 0) {
    const { h, lines } = measure(pos.i);
    return { next: { ...pos, k: 1, h, lines: Math.max(1, lines) }, delay: TIMING.afterCmd };
  }
  if (pos.k < pos.lines) {
    return { next: { ...pos, k: pos.k + 1 }, delay: TIMING.outLine };
  }
  return { next: { ...START, i: pos.i + 1 }, delay: TIMING.afterOut };
}

/** Total time a session takes to type, given each output's line count. */
export function sessionDuration(cmds: readonly string[], lines: readonly number[]): number {
  let pos = START;
  let total = 0;
  for (let r = advance(pos, cmds, i => ({ h: 0, lines: lines[i] ?? 1 })); r; r = advance(pos, cmds, i => ({ h: 0, lines: lines[i] ?? 1 }))) {
    total += r.delay;
    pos = r.next;
  }
  return total;
}
