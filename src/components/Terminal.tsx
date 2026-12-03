import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTypedSession } from '../hooks/useTypedSession';
import { isHistoryNavigation } from '../hooks/useRouter';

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
  /** Play the typing session. When false the session shows complete. It also
   *  shows complete when the page is reached with the browser's back/forward
   *  buttons; clicks and page loads (including refresh) replay it. */
  animate?: boolean;
  /** Hold at the first prompt (cursor blinking) until the content is ready. */
  ready?: boolean;
  onDone?: () => void;
};

const SCROLL_TICK_MS = 60; // auto-scroll moves one line per tick

// The WebGL background is its own chunk, loaded after the terminal has
// rendered; until it arrives the CSS gradient on html.term-view shows.
const AuroraBackground = lazy(() => import('./AuroraBackground').then(m => ({ default: m.AuroraBackground })));

/** Powerline prompt: user segment, then the working directory. */
export function Prompt({ dir = '~' }: { dir?: string }) {
  return (
    <span className="term-prompt" aria-hidden="true">
      <span className="seg seg-user">{ICON.user} yuan@blog</span>
      <span className="seg seg-dir">{ICON.home} {dir}</span>
    </span>
  );
}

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

  const bodyRef = useRef<HTMLDivElement>(null);
  const outRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineHeight = () => {
    const body = bodyRef.current;
    return body ? parseFloat(getComputedStyle(body).lineHeight) || 24 : 24;
  };

  // The timeline itself lives in lib/typedSession (pure) and useTypedSession.
  const cmds = useMemo(() => steps.map(s => s.cmd), [steps]);
  const measure = useCallback((i: number) => {
    const h = outRefs.current[i]?.offsetHeight ?? 0;
    return { h, lines: Math.round(h / lineHeight()) };
  }, []);
  // Read once at mount: returning through history shows the finished session.
  const [restored] = useState(isHistoryNavigation);
  const { pos, done, animated } = useTypedSession({ cmds, animate: animate && !restored, ready, measure, onDone });

  // What scrolls: the terminal body on desktop, the page itself on touch
  // devices (terminal.css), so mobile browsers can collapse their toolbars.
  const scroller = () => {
    const body = bodyRef.current!;
    if (getComputedStyle(body).overflowY !== 'visible') {
      return { el: body as Element, offset: 0, view: body.clientHeight };
    }
    const page = document.scrollingElement ?? document.documentElement;
    return { el: page, offset: body.getBoundingClientRect().top + page.scrollTop, view: window.innerHeight };
  };

  // Touch devices: lock the page while printing (desktop locks the body).
  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    root.classList.add('term-printing');
    return () => root.classList.remove('term-printing');
  }, [done]);

  // A session restored from history opens where a finished one ends: at the
  // final prompt (once the content is ready).
  useEffect(() => {
    if (!restored || !ready || !bodyRef.current) return;
    const { el } = scroller();
    el.scrollTop = el.scrollHeight;
  }, [restored, ready]);

  // Auto-scroll like a real terminal: one line per tick toward the newest
  // printed line, and on to the final prompt once the session ends.
  const scrollTarget = useRef(0);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !animated) return;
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
    const { offset, view } = scroller();
    scrollTarget.current = Math.max(scrollTarget.current, offset + bottom - view);
  }, [pos, done, animated]);

  useEffect(() => {
    if (!animated) return;
    const id = window.setInterval(() => {
      if (!bodyRef.current) return;
      const { el } = scroller();
      const max = el.scrollHeight - el.clientHeight;
      const target = Math.min(scrollTarget.current, max);
      if (el.scrollTop < target - 0.5) {
        el.scrollTop = Math.min(target, el.scrollTop + lineHeight());
      } else if (done) {
        window.clearInterval(id);
      }
    }, SCROLL_TICK_MS);
    return () => window.clearInterval(id);
  }, [done, animated]);

  return (
    <div className="term-page">
      <Suspense fallback={null}><AuroraBackground /></Suspense>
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
