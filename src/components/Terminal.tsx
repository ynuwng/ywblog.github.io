import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AuroraBackground } from './AuroraBackground';

// Nerd Font glyphs (self-hosted subset in public/fonts/; adding one means
// re-subsetting the font).
export const ICON = {
  terminal: '',
  user: '',
  home: '',
  folder: '',
  github: '',
  mail: '',
  rss: '',
} as const;

export type TerminalStep = {
  cmd: string;
  /** Working directory shown in this step's prompt. Defaults to "~". */
  dir?: string;
  out?: ReactNode;
};

type TerminalProps = {
  /** Window title, e.g. "yuan@blog: ~ — zsh". */
  title: string;
  /** Visually hidden page heading for screen readers. */
  heading: string;
  steps: TerminalStep[];
  /** Directory of the final, idle prompt. */
  finalDir?: string;
  /** Play the typing session. When false the session shows complete. */
  animate?: boolean;
  /** Hold at the first prompt (cursor blinking) until the content is ready. */
  ready?: boolean;
  onDone?: () => void;
};

const TYPE_MS = 38;        // per character
const AFTER_CMD_MS = 260;  // "enter" → first output line
const OUT_LINE_MS = 70;    // output prints one line at a time
const AFTER_OUT_MS = 380;  // output → next prompt
const SCROLL_TICK_MS = 60; // auto-scroll moves one line per tick

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Prompt({ dir = '~' }: { dir?: string }) {
  return (
    <span className="term-prompt" aria-hidden="true">
      <span className="seg seg-user">{ICON.user} yuan@blog</span>
      <span className="seg seg-dir">{ICON.home} {dir}</span>
    </span>
  );
}

// Progress through the session: step index i, characters of its command typed
// n, and output lines printed k (-1 = output not started). h and lines are the
// output's height and line count, measured when it starts printing.
type Pos = { i: number; n: number; k: number; h: number; lines: number };
const START: Pos = { i: 0, n: 0, k: -1, h: 0, lines: 0 };

/**
 * A page that is a terminal window over the moving background: the page is
 * fixed, header and footer float over the background, and the session types
 * itself (commands character by character, output line by line) with no skip.
 * The body auto-scrolls one line at a time while printing and becomes
 * scrollable when done. No scrollbar is shown.
 */
export function Terminal({ title, heading, steps, finalDir = '~', animate = true, ready = true, onDone }: TerminalProps) {
  // The moving background fills the whole window, the page is fixed and only
  // the terminal scrolls; header and footer turn transparent (.term-view).
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('term-view');
    return () => root.classList.remove('term-view');
  }, []);

  const finished: Pos = { ...START, i: steps.length };
  const animated = useRef(animate && !reducedMotion());   // no animation: no auto-scroll either
  const [pos, setPos] = useState<Pos>(() => (animated.current ? START : finished));
  const done = pos.i >= steps.length;

  const bodyRef = useRef<HTMLDivElement>(null);
  const outRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineHeight = () => {
    const body = bodyRef.current;
    return body ? parseFloat(getComputedStyle(body).lineHeight) || 24 : 24;
  };

  useEffect(() => {
    if (done || !ready) return;
    const step = steps[pos.i];
    let ms: number;
    let next: () => Pos;
    if (pos.n < step.cmd.length) {
      ms = pos.i === 0 && pos.n === 0 ? 500 : TYPE_MS;
      next = () => ({ ...pos, n: pos.n + 1 });
    } else if (pos.k < 0) {
      ms = AFTER_CMD_MS;
      next = () => {
        const h = outRefs.current[pos.i]?.offsetHeight ?? 0;
        return { ...pos, k: 1, h, lines: Math.max(1, Math.round(h / lineHeight())) };
      };
    } else if (pos.k < pos.lines) {
      ms = OUT_LINE_MS;
      next = () => ({ ...pos, k: pos.k + 1 });
    } else {
      ms = AFTER_OUT_MS;
      next = () => ({ ...START, i: pos.i + 1 });
    }
    const id = window.setTimeout(() => setPos(next()), ms);
    return () => window.clearTimeout(id);
  }, [pos, done, ready, steps]);

  const doneReported = useRef(false);
  useEffect(() => {
    if (done && animated.current && !doneReported.current) {
      doneReported.current = true;
      onDone?.();
    }
  }, [done, onDone]);

  // Auto-scroll like a real terminal: one line per tick toward the newest
  // printed line, and on to the final prompt once the session ends.
  const scrollTarget = useRef(0);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !animated.current) return;
    let bottom: number;
    if (done) {
      bottom = body.scrollHeight;
    } else {
      const step = body.querySelectorAll<HTMLElement>('.term-step')[pos.i];
      const out = outRefs.current[pos.i];
      if (!step) return;
      if (pos.k > 0 && out) {
        bottom = out.offsetTop + Math.min(out.offsetHeight, (pos.k / pos.lines) * out.offsetHeight);
      } else {
        const line = step.querySelector<HTMLElement>('.term-line');
        bottom = step.offsetTop + (line?.offsetHeight ?? 0);
      }
      bottom += 26;   // keep the body's bottom padding below the newest line
    }
    scrollTarget.current = Math.max(scrollTarget.current, bottom - body.clientHeight);
  }, [pos, done]);

  useEffect(() => {
    if (!animated.current) return;
    const id = window.setInterval(() => {
      const body = bodyRef.current;
      if (!body) return;
      const max = body.scrollHeight - body.clientHeight;
      const target = Math.min(scrollTarget.current, max);
      if (body.scrollTop < target - 0.5) {
        body.scrollTop = Math.min(target, body.scrollTop + lineHeight());
      } else if (done) {
        window.clearInterval(id);
      }
    }, SCROLL_TICK_MS);
    return () => window.clearInterval(id);
  }, [done]);

  return (
    <div className="term-page">
      <AuroraBackground />
      <main className="term fade-in" aria-label={heading}>
        <div className="term-bar">
          <span className="term-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="term-title" aria-hidden="true">
            <span className="term-icon">{ICON.terminal}</span> {title}
          </span>
        </div>

        <h1 className="sr-only">{heading}</h1>

        {/* Every line is laid out from the start and revealed in place, so the
            layout never jumps while the session types itself. Prompts and
            commands are decorative; outputs (and their links) are read and
            focusable once revealed. Not user-scrollable while printing (only
            the auto-scroll moves it); scrollable once done. */}
        <div className={`term-body${done ? '' : ' is-printing'}`} ref={bodyRef} tabIndex={done ? 0 : -1}>
          {steps.map((s, i) => {
            const reached = done || i <= pos.i;
            const typing = !done && i === pos.i;
            const typed = done || i < pos.i ? s.cmd.length : typing ? pos.n : 0;
            const shown = done || i < pos.i || (typing && pos.k > 0);
            // While printing, clip the output below the last printed line.
            const printing = typing && pos.k > 0 && pos.k < pos.lines;
            const clip = printing ? { clipPath: `inset(0 0 ${Math.max(0, pos.h - (pos.k / pos.lines) * pos.h)}px 0)` } : undefined;
            return (
              <section className={`term-step${reached ? '' : ' is-pending'}`} key={i}>
                <div className="term-line" aria-hidden="true">
                  <Prompt dir={s.dir} />
                  <span className="term-cmd">
                    {s.cmd.slice(0, typed)}
                    {typing && pos.k < 0 && <span className={`term-cursor${ready ? '' : ' is-blinking'}`} />}
                    <span className="is-pending">{s.cmd.slice(typed)}</span>
                  </span>
                </div>
                {s.out != null && (
                  <div
                    className={`term-out${shown ? '' : ' is-pending'}`}
                    ref={el => { outRefs.current[i] = el; }}
                    style={clip}
                  >
                    {s.out}
                  </div>
                )}
              </section>
            );
          })}
          <div className={`term-line term-last${done ? '' : ' is-pending'}`} aria-hidden="true">
            <Prompt dir={finalDir} />
            <span className="term-cursor is-blinking" />
          </div>
        </div>
      </main>
    </div>
  );
}
