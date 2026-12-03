import { describe, expect, it } from 'vitest';
import { advance, finished, sessionDuration, START, TIMING, type Pos } from './typedSession';

const lines = (n: number) => () => ({ h: n * 24, lines: n });

describe('advance', () => {
  it('types a command one character at a time, after a pause before the first key', () => {
    const first = advance(START, ['ls'], lines(1))!;
    expect(first).toEqual({ next: { ...START, n: 1 }, delay: TIMING.firstKey });
    const second = advance(first.next, ['ls'], lines(1))!;
    expect(second).toEqual({ next: { ...START, n: 2 }, delay: TIMING.type });
  });

  it('starts the output after "enter", measured once, then prints it line by line', () => {
    const typed: Pos = { ...START, n: 2 };
    const start = advance(typed, ['ls'], lines(3))!;
    expect(start).toEqual({ next: { ...typed, k: 1, h: 72, lines: 3 }, delay: TIMING.afterCmd });
    const line2 = advance(start.next, ['ls'], () => { throw new Error('measured twice'); })!;
    expect(line2).toEqual({ next: { ...start.next, k: 2 }, delay: TIMING.outLine });
  });

  it('treats an empty output as one line', () => {
    const r = advance({ ...START, n: 2 }, ['cd'], () => ({ h: 0, lines: 0 }))!;
    expect(r.next.lines).toBe(1);
  });

  it('moves to the next step after the last output line, then finishes', () => {
    const printed: Pos = { i: 0, n: 2, k: 1, h: 24, lines: 1 };
    const next = advance(printed, ['ls', 'pwd'], lines(1))!;
    expect(next).toEqual({ next: { ...START, i: 1 }, delay: TIMING.afterOut });
    expect(advance(finished(2), ['ls', 'pwd'], lines(1))).toBeNull();
  });
});

describe('sessionDuration', () => {
  it('adds up every pause of the session', () => {
    // 'ls': first key + 1 char, enter, 2 extra lines, after output
    const expected = TIMING.firstKey + TIMING.type + TIMING.afterCmd + 2 * TIMING.outLine + TIMING.afterOut;
    expect(sessionDuration(['ls'], [3])).toBe(expected);
  });
});
