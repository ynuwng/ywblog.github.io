import { Terminal, ICON, type TerminalStep } from './Terminal';
import { XIcon } from './XIcon';

const STEPS: TerminalStep[] = [
  {
    cmd: 'whoami',
    out: <p className="term-name">Yuan Wang</p>,
  },
  {
    cmd: 'cat role.txt',
    out: (
      <p>
        Software engineer working at the intersection of AI, quantitative
        research, and signal processing.
      </p>
    ),
  },
  {
    cmd: 'cat about.md',
    out: (
      <>
        <p>
          I write here to think out loud. Most posts start as something I had to
          figure out — a derivation that didn't click on the first read, an
          experiment that produced a result I couldn't yet explain. Writing it
          down is how I make sure I actually understood it.
        </p>
        <p>
          The topics lean toward machine learning theory, time-series and
          signal processing, and quantitative methods. The bias is toward depth
          over breadth — when in doubt, I'd rather post one careful 3000-word
          note than five shallow ones.
        </p>
      </>
    ),
  },
  {
    cmd: 'ls interests/',
    out: (
      <ul className="term-ls">
        {['machine-learning-theory/', 'time-series/', 'signal-processing/', 'quant-methods/'].map(d => (
          <li key={d}><span className="term-icon" aria-hidden="true">{ICON.folder}</span> {d}</li>
        ))}
      </ul>
    ),
  },
  {
    cmd: 'echo $CONTACT',
    out: (
      <>
        <p>
          If anything here resonates — disagreement included — I'd love to hear
          from you.
        </p>
        <ul className="term-links">
          <li>
            <span className="term-icon" aria-hidden="true">{ICON.github}</span>
            <span className="term-key">github</span>
            <a href="https://github.com/ynuwng">github.com/ynuwng</a>
          </li>
          <li>
            <span className="term-icon term-svg" aria-hidden="true"><XIcon size={12} /></span>
            <span className="term-key">x</span>
            <a href="https://x.com/ynuwng">x.com/ynuwng</a>
          </li>
          <li>
            <span className="term-icon" aria-hidden="true">{ICON.mail}</span>
            <span className="term-key">email</span>
            <a href="mailto:ynuwng@gmail.com">ynuwng@gmail.com</a>
          </li>
          <li>
            <span className="term-icon" aria-hidden="true">{ICON.rss}</span>
            <span className="term-key">rss</span>
            <a href="/rss.xml">/rss.xml</a>
          </li>
        </ul>
      </>
    ),
  },
];

export function About() {
  return <Terminal title="yuan@blog: ~ — zsh" heading="About Yuan Wang" steps={STEPS} />;
}
